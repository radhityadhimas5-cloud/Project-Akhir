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

class StaffPortalController extends Controller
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
     * GET /api/staff/dashboard
     */
    public function dashboard(Request $request): JsonResponse
    {
        $requests = $this->getStoreData('deposit_requests');
        $transactions = $this->transactionRepository->all();
        $warehouseStock = $this->getStoreData('warehouse_stock');
        $customers = $this->customerRepository->all();

        $pendingCount = count(array_filter($requests, fn($r) => in_array($r['status'] ?? '', ['Menunggu Konfirmasi', 'Menunggu'])));
        $scheduledCount = count(array_filter($requests, fn($r) => in_array($r['status'] ?? '', ['Disetujui', 'Dalam Proses'])));
        $completedRequests = count(array_filter($requests, fn($r) => in_array($r['status'] ?? '', ['Selesai', 'Completed'])));

        $totalWasteReceived = array_reduce($transactions, fn($carry, $t) => $carry + floatval($t['total_weight'] ?? 0), 0);
        $totalStockKg = array_reduce($warehouseStock, fn($carry, $s) => $carry + floatval($s['current_stock_kg'] ?? 0), 0);

        usort($transactions, fn($a, $b) => strtotime($b['date'] ?? $b['created_at']) <=> strtotime($a['date'] ?? $a['created_at']));
        usort($requests, fn($a, $b) => strtotime($b['created_at']) <=> strtotime($a['created_at']));

        return response()->json([
            'success' => true,
            'message' => 'Staff dashboard data loaded.',
            'data' => [
                'summary' => [
                    'total_requests' => count($requests),
                    'pending_requests' => $pendingCount,
                    'scheduled_pickups' => $scheduledCount,
                    'completed_requests' => $completedRequests,
                    'total_waste_received_kg' => round($totalWasteReceived, 2),
                    'current_warehouse_stock_kg' => round($totalStockKg, 2),
                    'total_customers' => count($customers),
                    'total_transactions' => count($transactions),
                ],
                'recent_requests' => array_slice($requests, 0, 6),
                'recent_transactions' => array_slice($transactions, 0, 5),
            ],
        ]);
    }

    /**
     * GET /api/staff/deposit-requests
     */
    public function getDepositRequests(Request $request): JsonResponse
    {
        $requests = $this->getStoreData('deposit_requests');
        $status = $request->query('status');
        $type = $request->query('type');
        $search = strtolower($request->query('search', ''));

        if (!empty($status) && $status !== 'all') {
            $requests = array_filter($requests, function ($r) use ($status) {
                return strtolower($r['status'] ?? '') === strtolower($status);
            });
        }

        if (!empty($type) && $type !== 'all') {
            $requests = array_filter($requests, function ($r) use ($type) {
                return str_contains(strtolower($r['type'] ?? ''), strtolower($type));
            });
        }

        if (!empty($search)) {
            $requests = array_filter($requests, function ($r) use ($search) {
                return str_contains(strtolower($r['id'] ?? ''), $search)
                    || str_contains(strtolower($r['customer_name'] ?? ''), $search)
                    || str_contains(strtolower($r['address'] ?? ''), $search)
                    || str_contains(strtolower($r['category_name'] ?? ''), $search);
            });
        }

        $requests = array_values($requests);
        usort($requests, fn($a, $b) => strtotime($b['created_at']) <=> strtotime($a['created_at']));

        return response()->json([
            'success' => true,
            'message' => 'Daftar pengajuan setoran sampah berhasil dimuat.',
            'data' => $requests,
        ]);
    }

    /**
     * PUT /api/staff/deposit-requests/{id}/status
     */
    public function updateRequestStatus(Request $request, string $id): JsonResponse
    {
        $status = $request->input('status');
        $pickupDate = $request->input('pickup_date');
        $pickupTime = $request->input('pickup_time');
        $adminNotes = $request->input('admin_notes');

        $requests = $this->getStoreData('deposit_requests');
        $found = false;
        $updatedReq = null;

        foreach ($requests as &$req) {
            if (($req['id'] ?? '') === $id) {
                if (!empty($status)) $req['status'] = $status;
                if (!empty($pickupDate)) $req['pickup_date'] = $pickupDate;
                if (!empty($pickupTime)) $req['pickup_time'] = $pickupTime;
                if ($adminNotes !== null) $req['admin_notes'] = $adminNotes;
                $req['updated_at'] = now()->toIso8601String();
                $found = true;
                $updatedReq = $req;
                break;
            }
        }

        if (!$found) {
            return response()->json(['success' => false, 'message' => 'Pengajuan setoran tidak ditemukan.'], 404);
        }

        $this->saveStoreData('deposit_requests', $requests);

        return response()->json([
            'success' => true,
            'message' => "Status pengajuan {$id} berhasil diperbarui menjadi {$status}.",
            'data' => $updatedReq,
        ]);
    }

    /**
     * POST /api/staff/deposit-requests/{id}/weigh-and-verify
     * Mencatat hasil penimbangan aktual, memverifikasi transaksi,
     * menambahkan stok ke gudang, dan menambahkan saldo tabungan serta poin nasabah.
     */
    public function weighAndVerify(Request $request, string $id): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $operatorName = $user['name'] ?? 'Petugas SampahPay';

        $items = $request->input('items', []);
        $notes = $request->input('notes', '');

        if (empty($items) || !is_array($items)) {
            return response()->json(['success' => false, 'message' => 'Rincian item penimbangan sampah wajib diisi.'], 422);
        }

        $requests = $this->getStoreData('deposit_requests');
        $targetReqIndex = -1;

        foreach ($requests as $idx => $req) {
            if (($req['id'] ?? '') === $id) {
                $targetReqIndex = $idx;
                break;
            }
        }

        if ($targetReqIndex === -1) {
            return response()->json(['success' => false, 'message' => 'Pengajuan setoran tidak ditemukan.'], 404);
        }

        $depositReq = $requests[$targetReqIndex];
        $customerId = $depositReq['customer_id'];
        $customer = $this->customerRepository->find($customerId);

        // Process itemized weighing
        $totalWeight = 0;
        $totalAmount = 0;
        $processedItems = [];
        $wasteCatalog = $this->wasteRepository->all();
        $categories = $this->categoryRepository->all();

        $catMap = [];
        foreach ($categories as $c) {
            $catMap[$c['id']] = $c['name'];
        }

        $wasteMap = [];
        foreach ($wasteCatalog as $w) {
            $wasteMap[$w['id']] = $w;
        }

        // Warehouse Stock
        $warehouseStock = $this->getStoreData('warehouse_stock');

        foreach ($items as $it) {
            $wasteId = $it['waste_id'] ?? '';
            $weight = floatval($it['weight'] ?? $it['actual_weight'] ?? 0);
            $wasteObj = $wasteMap[$wasteId] ?? null;

            if (!$wasteObj || $weight <= 0) continue;

            $pricePerKg = intval($it['price_per_kg'] ?? $it['price'] ?? $wasteObj['price_per_kg'] ?? 3000);
            $subtotal = intval(round($weight * $pricePerKg));

            $totalWeight += $weight;
            $totalAmount += $subtotal;

            $catName = $catMap[$wasteObj['category_id'] ?? ''] ?? 'Lainnya';

            $processedItems[] = [
                'waste_id' => $wasteId,
                'waste_name' => $wasteObj['name'],
                'category_name' => $catName,
                'weight' => $weight,
                'price_per_kg' => $pricePerKg,
                'subtotal' => $subtotal,
            ];

            // Update Warehouse Stock (+weight)
            $stockFound = false;
            foreach ($warehouseStock as &$stk) {
                if (($stk['waste_id'] ?? '') === $wasteId) {
                    $stk['current_stock_kg'] = round(floatval($stk['current_stock_kg'] ?? 0) + $weight, 2);
                    $stk['total_in_kg'] = round(floatval($stk['total_in_kg'] ?? 0) + $weight, 2);
                    $stk['buy_price_per_kg'] = $pricePerKg;
                    $stk['last_updated'] = now()->toIso8601String();
                    $stockFound = true;
                    break;
                }
            }

            if (!$stockFound) {
                $warehouseStock[] = [
                    'id' => 'STK-' . str_pad(count($warehouseStock) + 1, 3, '0', STR_PAD_LEFT),
                    'waste_id' => $wasteId,
                    'waste_name' => $wasteObj['name'],
                    'category_id' => $wasteObj['category_id'] ?? 'CAT-001',
                    'category_name' => $catName,
                    'current_stock_kg' => $weight,
                    'total_in_kg' => $weight,
                    'total_out_kg' => 0,
                    'buy_price_per_kg' => $pricePerKg,
                    'est_sell_price_per_kg' => intval($pricePerKg * 1.35),
                    'unit' => 'kg',
                    'last_updated' => now()->toIso8601String(),
                ];
            }
        }

        if (empty($processedItems)) {
            return response()->json(['success' => false, 'message' => 'Minimal satu jenis sampah dengan berat valid harus dimasukkan.'], 422);
        }

        // Save updated warehouse stock
        $this->saveStoreData('warehouse_stock', $warehouseStock);

        // Create Transaction Record
        $newTrx = $this->transactionRepository->create([
            'customer_id' => $customerId,
            'customer_name' => $customer['name'] ?? $depositReq['customer_name'],
            'date' => now()->toDateString(),
            'total_weight' => round($totalWeight, 2),
            'total_amount' => $totalAmount,
            'status' => 'Completed',
            'payment_status' => 'Disimpan ke Tabungan',
            'notes' => $notes ?: "Penimbangan tervalidasi dari permohonan setoran {$id}.",
            'items' => $processedItems,
            'operator_name' => $operatorName,
            'created_at' => now()->toIso8601String(),
        ]);

        // Points earned: 1 point per Rp 100 tabungan
        $earnedPoints = intval($totalAmount / 100);

        // Update Customer Balance & Points
        if ($customer) {
            $currentBalance = intval($customer['balance'] ?? 0) + $totalAmount;
            $currentPoints = intval($customer['points'] ?? 0) + $earnedPoints;
            $this->customerRepository->update($customerId, [
                'balance' => $currentBalance,
                'points' => $currentPoints,
                'last_transaction_date' => now()->toIso8601String(),
            ]);
        }

        // Update Deposit Request status to Selesai
        $requests[$targetReqIndex]['status'] = 'Selesai';
        $requests[$targetReqIndex]['actual_weight'] = round($totalWeight, 2);
        $requests[$targetReqIndex]['total_amount'] = $totalAmount;
        $requests[$targetReqIndex]['transaction_id'] = $newTrx['id'];
        $requests[$targetReqIndex]['verified_by'] = $operatorName;
        $requests[$targetReqIndex]['updated_at'] = now()->toIso8601String();
        $this->saveStoreData('deposit_requests', $requests);

        return response()->json([
            'success' => true,
            'message' => "Penimbangan berhasil diverifikasi! Transaksi {$newTrx['id']} telah dicatat, stok gudang bertambah {$totalWeight} kg, dan saldo nasabah bertambah Rp " . number_format($totalAmount, 0, ',', '.') . '.',
            'data' => [
                'transaction' => $newTrx,
                'deposit_request' => $requests[$targetReqIndex],
                'earned_points' => $earnedPoints,
            ],
        ]);
    }

    /**
     * GET /api/staff/warehouse-stock
     */
    public function getWarehouseStock(Request $request): JsonResponse
    {
        $stock = $this->getStoreData('warehouse_stock');
        return response()->json([
            'success' => true,
            'message' => 'Data stok gudang berhasil dimuat.',
            'data' => $stock,
        ]);
    }
}
