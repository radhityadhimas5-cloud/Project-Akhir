<?php

namespace App\Http\Controllers;

use App\Repositories\CategoryRepository;
use App\Repositories\CustomerRepository;
use App\Repositories\TransactionRepository;
use App\Repositories\UserRepository;
use App\Repositories\WasteRepository;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class UserPortalController extends Controller
{
    protected TransactionRepository $transactionRepository;
    protected CustomerRepository $customerRepository;
    protected WasteRepository $wasteRepository;
    protected CategoryRepository $categoryRepository;
    protected UserRepository $userRepository;

    public function __construct(
        TransactionRepository $transactionRepository,
        CustomerRepository $customerRepository,
        WasteRepository $wasteRepository,
        CategoryRepository $categoryRepository,
        UserRepository $userRepository
    ) {
        $this->transactionRepository = $transactionRepository;
        $this->customerRepository = $customerRepository;
        $this->wasteRepository = $wasteRepository;
        $this->categoryRepository = $categoryRepository;
        $this->userRepository = $userRepository;
    }

    /**
     * Resolve the Customer entity corresponding to the authenticated user.
     */
    protected function resolveCustomer($user = null): array
    {
        if (is_object($user)) {
            $user = (array) $user;
        }
        if (!is_array($user)) {
            $user = $this->userRepository->findByEmail('user@sampahpay.com') ?? [
                'id' => 'USR-004',
                'name' => 'Nasabah SampahPay',
                'email' => 'nasabah@sampahpay.com',
                'phone' => '0812-3456-7890',
                'role' => 'User',
            ];
        }

        $customerId = $user['customer_id'] ?? null;
        $customer = null;

        if ($customerId) {
            $customer = $this->customerRepository->find($customerId);
        }

        if (!$customer && !empty($user['email'])) {
            $customers = $this->customerRepository->all();
            foreach ($customers as $c) {
                if (isset($c['email']) && strtolower($c['email']) === strtolower($user['email'])) {
                    $customer = $c;
                    break;
                }
            }
        }

        if (!$customer) {
            // Auto-create customer profile linked to this user if not present
            $customer = $this->customerRepository->create([
                'name' => $user['name'] ?? 'Nasabah SampahPay',
                'email' => $user['email'] ?? 'nasabah@sampahpay.com',
                'phone' => $user['phone'] ?? '0812-3456-7890',
                'address' => $user['address'] ?? 'Alamat Belum Diatur',
                'type' => 'Individual',
                'status' => 'active',
                'registration_date' => now()->toDateString(),
            ]);

            // Update user record with customer_id
            $this->userRepository->update($user['id'], [
                'customer_id' => $customer['id'],
            ]);
        }

        return $customer;
    }

    /**
     * Helper to load/save deposit requests and notifications from temporary_store.json
     */
    protected function getStoreData(string $key): array
    {
        $path = storage_path('app/temporary_store.json');
        if (File::exists($path)) {
            $decoded = json_decode(File::get($path), true);
            if (is_array($decoded) && isset($decoded[$key])) {
                return $decoded[$key];
            }
        }
        return [];
    }

    protected function saveStoreData(string $key, array $data): void
    {
        $path = storage_path('app/temporary_store.json');
        $store = [];
        if (File::exists($path)) {
            $decoded = json_decode(File::get($path), true);
            if (is_array($decoded)) {
                $store = $decoded;
            }
        }
        $store[$key] = $data;
        File::put($path, json_encode($store, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    /**
     * GET /api/user/dashboard
     * Comprehensive dashboard overview for regular customers.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);
        $transactions = $this->transactionRepository->findByCustomerId($customer['id']);

        // Sort latest transactions first
        usort($transactions, function ($a, $b) {
            return strtotime($b['date'] ?? $b['created_at']) <=> strtotime($a['date'] ?? $a['created_at']);
        });

        $totalWeight = 0;
        $totalEarnings = 0;
        $categoryBreakdown = [];

        foreach ($transactions as $trx) {
            $totalWeight += floatval($trx['total_weight'] ?? 0);
            $totalEarnings += intval($trx['total_amount'] ?? 0);

            if (!empty($trx['items']) && is_array($trx['items'])) {
                foreach ($trx['items'] as $it) {
                    $cat = $it['category_name'] ?? 'Lainnya';
                    if (!isset($categoryBreakdown[$cat])) {
                        $categoryBreakdown[$cat] = [
                            'name' => $cat,
                            'weight' => 0,
                            'total' => 0,
                        ];
                    }
                    $categoryBreakdown[$cat]['weight'] += floatval($it['weight'] ?? 0);
                    $categoryBreakdown[$cat]['total'] += intval($it['subtotal'] ?? 0);
                }
            }
        }

        // Calculate reward points & environmental impact
        // 1 point per Rp 1.000 earned
        $totalPoints = intval($totalEarnings / 100);
        $co2Avoided = round($totalWeight * 1.5, 1); // 1.5 kg CO2 avoided per kg recycled
        $treesSaved = round($totalWeight * 0.08, 1);

        // Fetch user deposit requests
        $allRequests = $this->getStoreData('deposit_requests');
        $userRequests = array_values(array_filter($allRequests, function ($req) use ($customer) {
            return ($req['customer_id'] ?? '') === $customer['id'];
        }));

        // Fetch user notifications
        $notifications = $this->getNotificationsForCustomer($customer);

        return response()->json([
            'success' => true,
            'message' => 'User dashboard data loaded successfully.',
            'data' => [
                'user' => [
                    'id' => $user['id'],
                    'name' => $customer['name'] ?? $user['name'],
                    'email' => $user['email'],
                    'phone' => $customer['phone'] ?? $user['phone'] ?? '',
                    'address' => $customer['address'] ?? '',
                    'type' => $customer['type'] ?? 'Individual',
                    'avatar' => $user['avatar'] ?? null,
                    'balance' => intval($customer['balance'] ?? 0),
                    'points' => intval($customer['points'] ?? $totalPoints),
                ],
                'summary' => [
                    'total_weight_kg' => round($totalWeight, 2),
                    'total_earnings_idr' => intval($customer['balance'] ?? 0),
                    'total_accumulated_earnings_idr' => $totalEarnings,
                    'total_transactions' => count($transactions),
                    'available_points' => intval($customer['points'] ?? $totalPoints),
                    'co2_avoided_kg' => $co2Avoided,
                    'trees_equivalent' => $treesSaved,
                    'pending_requests_count' => count(array_filter($userRequests, fn($r) => in_array($r['status'] ?? '', ['Menunggu', 'Diproses']))),
                ],
                'category_breakdown' => array_values($categoryBreakdown),
                'recent_transactions' => array_slice($transactions, 0, 5),
                'recent_requests' => array_slice($userRequests, 0, 3),
                'notifications' => array_slice($notifications, 0, 4),
            ],
        ]);
    }

    /**
     * GET /api/user/transactions
     * Transaction history for the authenticated customer.
     */
    public function transactions(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);
        $transactions = $this->transactionRepository->findByCustomerId($customer['id']);

        usort($transactions, function ($a, $b) {
            return strtotime($b['date'] ?? $b['created_at']) <=> strtotime($a['date'] ?? $a['created_at']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Riwayat transaksi nasabah berhasil dimuat.',
            'data' => $transactions,
        ]);
    }

    /**
     * GET /api/user/deposit-requests
     */
    public function getDepositRequests(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $allRequests = $this->getStoreData('deposit_requests');
        $userRequests = array_values(array_filter($allRequests, function ($req) use ($customer) {
            return ($req['customer_id'] ?? '') === $customer['id'];
        }));

        usort($userRequests, function ($a, $b) {
            return strtotime($b['created_at']) <=> strtotime($a['created_at']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Daftar permohonan setoran sampah berhasil dimuat.',
            'data' => $userRequests,
        ]);
    }

    /**
     * POST /api/user/deposit-request
     * Submit a new waste deposit / pickup request.
     */
    public function storeDepositRequest(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $type = $request->input('type', 'Penjemputan (Pick Up)');
        $estimatedWeight = floatval($request->input('estimated_weight', 5));
        $pickupDate = $request->input('pickup_date', now()->addDays(1)->toDateString());
        $pickupTime = $request->input('pickup_time', '09:00 - 12:00 WIB');
        $address = $request->input('address', $customer['address'] ?? '');
        $wasteCategoryId = $request->input('category_id');
        $notes = $request->input('notes', '');

        if (empty($address)) {
            return response()->json([
                'success' => false,
                'message' => 'Alamat penjemputan wajib diisi.',
            ], 422);
        }

        $allRequests = $this->getStoreData('deposit_requests');
        $newId = 'REQ-' . str_pad(count($allRequests) + 1, 4, '0', STR_PAD_LEFT);

        $category = null;
        if ($wasteCategoryId) {
            $category = $this->categoryRepository->find($wasteCategoryId);
        }

        $newRequest = [
            'id' => $newId,
            'customer_id' => $customer['id'],
            'customer_name' => $customer['name'],
            'customer_phone' => $customer['phone'],
            'type' => $type,
            'category_name' => $category['name'] ?? 'Campuran Anorganik',
            'estimated_weight' => $estimatedWeight,
            'pickup_date' => $pickupDate,
            'pickup_time' => $pickupTime,
            'address' => $address,
            'notes' => $notes,
            'status' => 'Menunggu Konfirmasi',
            'created_at' => now()->toIso8601String(),
        ];

        $allRequests[] = $newRequest;
        $this->saveStoreData('deposit_requests', $allRequests);

        return response()->json([
            'success' => true,
            'message' => 'Permohonan penjemputan sampah berhasil diajukan! Tim SampahPay akan segera memverifikasi.',
            'data' => $newRequest,
        ]);
    }

    /**
     * GET /api/user/rewards
     */
    public function getRewards(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);
        $transactions = $this->transactionRepository->findByCustomerId($customer['id']);

        $totalEarnings = 0;
        foreach ($transactions as $t) {
            $totalEarnings += intval($t['total_amount'] ?? 0);
        }
        $availablePoints = intval($totalEarnings / 100);

        $catalog = [
            [
                'id' => 'RWD-001',
                'title' => 'Saldo E-Wallet DANA / GoPay Rp 25.000',
                'points_required' => 250,
                'category' => 'E-Wallet',
                'description' => 'Transfer langsung ke akun nomor DANA / GoPay terdaftar Anda.',
                'icon' => 'wallet',
            ],
            [
                'id' => 'RWD-002',
                'title' => 'Saldo E-Wallet OVO / ShopeePay Rp 50.000',
                'points_required' => 500,
                'category' => 'E-Wallet',
                'description' => 'Penukaran saldo belanja digital tanpa potongan admin.',
                'icon' => 'wallet',
            ],
            [
                'id' => 'RWD-003',
                'title' => 'Pulsa / Paket Data Seluler Rp 20.000',
                'points_required' => 200,
                'category' => 'Pulsa',
                'description' => 'Isi ulang pulsa instan ke semua operator Indonesia (Telkomsel, Indosat, XL).',
                'icon' => 'phone',
            ],
            [
                'id' => 'RWD-004',
                'title' => 'Voucher Belanja Sembako Minyak & Beras Rp 100.000',
                'points_required' => 1000,
                'category' => 'Sembako',
                'description' => 'Kupon sembako murah dapat ditukar di unit bank sampah SampahPay.',
                'icon' => 'shopping-bag',
            ],
            [
                'id' => 'RWD-005',
                'title' => 'Donasi Penghijauan & Tanam 1 Bibit Pohon',
                'points_required' => 150,
                'category' => 'Eco Impact',
                'description' => 'Dedikasikan poin Anda untuk penanaman mangrove dan bibit pohon lestari.',
                'icon' => 'leaf',
            ],
        ];

        $redemptions = $this->getStoreData('user_redemptions');
        $userRedemptions = array_values(array_filter($redemptions, function ($r) use ($customer) {
            return ($r['customer_id'] ?? '') === $customer['id'];
        }));

        $currentBalance = intval($customer['balance'] ?? 0);
        $currentPoints = intval($customer['points'] ?? $availablePoints);

        return response()->json([
            'success' => true,
            'message' => 'Data poin dan reward berhasil dimuat.',
            'data' => [
                'available_points' => $currentPoints,
                'total_balance_idr' => $currentBalance,
                'accumulated_earnings_idr' => $totalEarnings,
                'catalog' => $catalog,
                'redemption_history' => $userRedemptions,
            ],
        ]);
    }

    /**
     * POST /api/user/redeem
     */
    public function redeemReward(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $rewardTitle = $request->input('reward_title', 'Tukar Saldo');
        $pointsCost = intval($request->input('points_cost', 100));
        $targetAccount = $request->input('target_account', $customer['phone']);

        $currentPoints = intval($customer['points'] ?? 0);
        if ($currentPoints < $pointsCost) {
            return response()->json([
                'success' => false,
                'message' => 'Poin reward Anda tidak mencukupi untuk melakukan penukaran reward ini.',
            ], 422);
        }

        // Deduct customer points dynamically
        $newPoints = max(0, $currentPoints - $pointsCost);
        $this->customerRepository->update($customer['id'], ['points' => $newPoints]);

        $redemptions = $this->getStoreData('user_redemptions');
        $newRedemption = [
            'id' => 'RDM-' . str_pad(count($redemptions) + 1, 4, '0', STR_PAD_LEFT),
            'customer_id' => $customer['id'],
            'reward_title' => $rewardTitle,
            'points_cost' => $pointsCost,
            'target_account' => $targetAccount,
            'status' => 'Berhasil Diproses',
            'created_at' => now()->toIso8601String(),
        ];

        $redemptions[] = $newRedemption;
        $this->saveStoreData('user_redemptions', $redemptions);

        return response()->json([
            'success' => true,
            'message' => "Penukaran reward '{$rewardTitle}' berhasil diproses! Poin berkurang {$pointsCost} poin (Sisa: {$newPoints} poin). Reward dikirim ke {$targetAccount}.",
            'data' => $newRedemption,
        ]);
    }

    /**
     * GET /api/user/notifications
     */
    public function getNotifications(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);
        $notifications = $this->getNotificationsForCustomer($customer);

        return response()->json([
            'success' => true,
            'message' => 'Notifikasi nasabah berhasil dimuat.',
            'data' => $notifications,
        ]);
    }

    /**
     * PUT /api/user/profile
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $name = $request->input('name', $customer['name']);
        $phone = $request->input('phone', $customer['phone']);
        $address = $request->input('address', $customer['address']);
        $password = $request->input('password');

        // Update customer entity
        $updatedCustomer = $this->customerRepository->update($customer['id'], [
            'name' => $name,
            'phone' => $phone,
            'address' => $address,
        ]);

        // Update user entity
        $userUpdate = [
            'name' => $name,
            'phone' => $phone,
        ];
        if (!empty($password)) {
            $userUpdate['password'] = $password;
        }
        $updatedUser = $this->userRepository->update($user['id'], $userUpdate);

        return response()->json([
            'success' => true,
            'message' => 'Profil akun nasabah Anda berhasil diperbarui!',
            'data' => [
                'user' => $updatedUser,
                'customer' => $updatedCustomer,
            ],
        ]);
    }

    /**
     * GET /api/user/withdrawals
     */
    public function getWithdrawals(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $allWithdrawals = $this->getStoreData('withdrawals');
        $userWithdrawals = array_values(array_filter($allWithdrawals, fn($w) => ($w['customer_id'] ?? '') === $customer['id']));
        usort($userWithdrawals, fn($a, $b) => strtotime($b['requested_at']) <=> strtotime($a['requested_at']));

        return response()->json([
            'success' => true,
            'message' => 'Daftar permohonan penarikan saldo berhasil dimuat.',
            'data' => $userWithdrawals,
        ]);
    }

    /**
     * POST /api/user/withdrawals
     */
    public function storeWithdrawal(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $amount = intval($request->input('amount', 0));
        $method = $request->input('method', 'Transfer Bank / E-Wallet');
        $destinationAccount = $request->input('destination_account', $request->input('destination', ''));
        $notes = $request->input('notes', '');

        if ($amount < 10000) {
            return response()->json([
                'success' => false,
                'message' => 'Batas minimum penarikan saldo tabungan adalah Rp 10.000.',
            ], 422);
        }

        if (empty($destinationAccount)) {
            return response()->json([
                'success' => false,
                'message' => 'Nomor rekening atau akun dompet digital tujuan pencairan wajib diisi.',
            ], 422);
        }

        // Calculate available balance
        $currentBalance = intval($customer['balance'] ?? 0);
        if ($currentBalance < $amount) {
            return response()->json([
                'success' => false,
                'message' => 'Saldo tabungan Anda tidak mencukupi untuk melakukan pencairan sebesar Rp ' . number_format($amount, 0, ',', '.') . '.',
            ], 422);
        }

        // Immediately deduct customer balance so balance dynamically decreases
        $newBalance = $currentBalance - $amount;
        $this->customerRepository->update($customer['id'], [
            'balance' => $newBalance,
        ]);

        $allWithdrawals = $this->getStoreData('withdrawals');
        $newId = 'WDR-' . str_pad(count($allWithdrawals) + 1, 3, '0', STR_PAD_LEFT);

        $newWithdrawal = [
            'id' => $newId,
            'customer_id' => $customer['id'],
            'customer_name' => $customer['name'],
            'amount' => $amount,
            'method' => $method,
            'destination_account' => $destinationAccount,
            'status' => 'Menunggu Persetujuan',
            'notes' => $notes ?: 'Permohonan pencairan saldo tabungan nasabah.',
            'requested_at' => now()->toIso8601String(),
            'processed_at' => null,
            'processed_by' => null,
        ];

        $allWithdrawals[] = $newWithdrawal;
        $this->saveStoreData('withdrawals', $allWithdrawals);

        return response()->json([
            'success' => true,
            'message' => 'Permohonan penarikan saldo sebesar Rp ' . number_format($amount, 0, ',', '.') . ' berhasil diajukan! Bendahara akan memverifikasi dan mentransfer dana Anda.',
            'data' => $newWithdrawal,
        ]);
    }

    /**
     * GET /api/user/balance-history
     */
    public function getBalanceHistory(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $customer = $this->resolveCustomer($user);

        $transactions = $this->transactionRepository->findByCustomerId($customer['id']);
        $allWithdrawals = $this->getStoreData('withdrawals');
        $userWithdrawals = array_values(array_filter($allWithdrawals, fn($w) => ($w['customer_id'] ?? '') === $customer['id']));

        $history = [];

        // Deposits (+balance)
        foreach ($transactions as $t) {
            $history[] = [
                'id' => $t['id'],
                'type' => 'in',
                'title' => 'Setoran Sampah Daur Ulang (' . floatval($t['total_weight'] ?? 0) . ' kg)',
                'amount' => intval($t['total_amount'] ?? 0),
                'date' => $t['date'] ?? $t['created_at'],
                'status' => 'Selesai',
                'category' => 'Setor Sampah',
            ];
        }

        // Withdrawals (-balance)
        foreach ($userWithdrawals as $w) {
            $history[] = [
                'id' => $w['id'],
                'type' => 'out',
                'title' => 'Penarikan Saldo (' . $w['method'] . ')',
                'amount' => intval($w['amount']),
                'date' => $w['requested_at'],
                'status' => $w['status'],
                'category' => 'Pencairan Tabungan',
            ];
        }

        usort($history, fn($a, $b) => strtotime($b['date']) <=> strtotime($a['date']));

        return response()->json([
            'success' => true,
            'message' => 'Riwayat mutasi saldo tabungan berhasil dimuat.',
            'data' => [
                'current_balance' => intval($customer['balance'] ?? 0),
                'history' => $history,
            ],
        ]);
    }

    /**
     * Helper to assemble notifications for customer
     */
    protected function getNotificationsForCustomer(array $customer): array
    {
        return [
            [
                'id' => 'NOTIF-001',
                'title' => 'Pembaruan Harga Acuan Sampah Plastik PET',
                'message' => 'Harga acuan botol plastik PET bersih naik menjadi Rp 4.500/kg. Segera setorkan tabungan sampah Anda!',
                'type' => 'info',
                'time' => '1 jam yang lalu',
                'read' => false,
            ],
            [
                'id' => 'NOTIF-002',
                'title' => 'Struk Penyetoran Terverifikasi',
                'message' => 'Transaksi setoran sampah Anda telah diverifikasi oleh petugas kasir. Saldo telah ditambahkan ke akun Anda.',
                'type' => 'success',
                'time' => '1 hari yang lalu',
                'read' => true,
            ],
            [
                'id' => 'NOTIF-003',
                'title' => 'Tips Daur Ulang: Pilah Minyak Jelantah',
                'message' => 'Minyak jelantah saring bersih kini bernilai hingga Rp 7.500/kg untuk bahan baku energi biodiesel.',
                'type' => 'tip',
                'time' => '3 hari yang lalu',
                'read' => true,
            ],
        ];
    }
}
