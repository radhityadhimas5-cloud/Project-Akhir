<?php

namespace App\Services;

use App\Repositories\CategoryRepository;
use App\Repositories\CustomerRepository;
use App\Repositories\TransactionRepository;
use App\Repositories\WasteRepository;

class TransactionService
{
    protected TransactionRepository $transactionRepo;
    protected CustomerRepository $customerRepo;
    protected WasteRepository $wasteRepo;
    protected CategoryRepository $categoryRepo;

    public function __construct(
        TransactionRepository $transactionRepo,
        CustomerRepository $customerRepo,
        WasteRepository $wasteRepo,
        CategoryRepository $categoryRepo
    ) {
        $this->transactionRepo = $transactionRepo;
        $this->customerRepo = $customerRepo;
        $this->wasteRepo = $wasteRepo;
        $this->categoryRepo = $categoryRepo;
    }

    public function getAllTransactions(?string $search = null, ?string $customerId = null, ?string $startDate = null, ?string $endDate = null): array
    {
        $transactions = $this->transactionRepo->all();

        // Customer filter
        if ($customerId && $customerId !== 'all') {
            $transactions = array_values(array_filter($transactions, function ($trx) use ($customerId) {
                return ($trx['customer_id'] ?? '') === $customerId;
            }));
        }

        // Date range filter
        if ($startDate) {
            $startTs = strtotime($startDate . ' 00:00:00');
            $transactions = array_values(array_filter($transactions, function ($trx) use ($startTs) {
                $trxTs = strtotime($trx['date'] ?? $trx['created_at']);
                return $trxTs >= $startTs;
            }));
        }
        if ($endDate) {
            $endTs = strtotime($endDate . ' 23:59:59');
            $transactions = array_values(array_filter($transactions, function ($trx) use ($endTs) {
                $trxTs = strtotime($trx['date'] ?? $trx['created_at']);
                return $trxTs <= $endTs;
            }));
        }

        // Search filter
        if ($search) {
            $search = strtolower(trim($search));
            $transactions = array_values(array_filter($transactions, function ($trx) use ($search) {
                return str_contains(strtolower($trx['id']), $search) ||
                       str_contains(strtolower($trx['customer_name'] ?? ''), $search) ||
                       str_contains(strtolower($trx['staff_name'] ?? ''), $search) ||
                       str_contains(strtolower($trx['notes'] ?? ''), $search);
            }));
        }

        // Sort descending by date
        usort($transactions, function ($a, $b) {
            return strtotime($b['date'] ?? $b['created_at']) <=> strtotime($a['date'] ?? $a['created_at']);
        });

        return $transactions;
    }

    public function getTransactionById(string $id): ?array
    {
        $trx = $this->transactionRepo->find($id);
        if (!$trx) {
            return null;
        }

        // Enrich with customer details
        $customer = $this->customerRepo->find($trx['customer_id'] ?? '');
        $trx['customer'] = $customer;

        return $trx;
    }

    public function createTransaction(array $data, ?array $user = null): array
    {
        // 1. Validate Customer
        $customerId = $data['customer_id'] ?? null;
        if (!$customerId) {
            return [
                'success' => false,
                'message' => 'Nasabah/Customer wajib dipilih.',
                'status' => 422,
            ];
        }

        $customer = $this->customerRepo->find($customerId);
        if (!$customer) {
            return [
                'success' => false,
                'message' => 'Nasabah tidak valid atau tidak ditemukan.',
                'status' => 422,
            ];
        }

        $staffId = $user['id'] ?? ($data['staff_id'] ?? 'USR-001');
        $staffName = $user['name'] ?? ($data['staff_name'] ?? 'Petugas SampahPay');
        $trxType = $data['type'] ?? 'Penyetoran';

        // Check if transaction is a direct Cash Withdrawal / Penarikan Saldo
        if ($trxType === 'Penarikan' || !empty($data['is_withdrawal'])) {
            $amount = intval($data['amount'] ?? $data['withdrawal_amount'] ?? $data['total_amount'] ?? 0);
            if ($amount <= 0) {
                return [
                    'success' => false,
                    'message' => 'Nominal penarikan saldo harus lebih besar dari Rp 0.',
                    'status' => 422,
                ];
            }

            $currentBalance = intval($customer['balance'] ?? 0);
            if ($currentBalance < $amount) {
                return [
                    'success' => false,
                    'message' => 'Saldo nasabah tidak mencukupi. Saldo saat ini: Rp ' . number_format($currentBalance, 0, ',', '.') . ', diminta: Rp ' . number_format($amount, 0, ',', '.'),
                    'status' => 422,
                ];
            }

            // Deduct customer balance
            $newBalance = $currentBalance - $amount;
            $this->customerRepo->update($customer['id'], [
                'balance' => $newBalance,
                'last_transaction_date' => now()->toIso8601String(),
            ]);

            $transactionRecord = [
                'customer_id' => $customer['id'],
                'customer_name' => $customer['name'],
                'staff_id' => $staffId,
                'staff_name' => $staffName,
                'type' => 'Penarikan',
                'date' => $data['date'] ?? now()->toIso8601String(),
                'items' => [],
                'total_weight' => 0,
                'total_amount' => $amount,
                'status' => 'completed',
                'payment_status' => 'Penarikan Tunai Kasir',
                'notes' => trim($data['notes'] ?? 'Penarikan saldo tabungan tunai nasabah di kasir bank sampah.'),
                'created_at' => now()->toIso8601String(),
            ];

            $created = $this->transactionRepo->create($transactionRecord);

            return [
                'success' => true,
                'message' => 'Penarikan saldo nasabah sebesar Rp ' . number_format($amount, 0, ',', '.') . ' berhasil diproses! Saldo nasabah kini Rp ' . number_format($newBalance, 0, ',', '.') . '.',
                'data' => $created,
                'status' => 201,
            ];
        }

        // 2. Validate Items for Penyetoran Sampah
        $rawItems = $data['items'] ?? [];
        if (!is_array($rawItems) || count($rawItems) === 0) {
            return [
                'success' => false,
                'message' => 'Transaksi harus memiliki minimal satu jenis sampah.',
                'status' => 422,
            ];
        }

        $processedItems = [];
        $totalWeight = 0;
        $totalAmount = 0;

        $categories = $this->categoryRepo->all();
        $catMap = [];
        foreach ($categories as $c) {
            $catMap[$c['id']] = $c;
        }

        foreach ($rawItems as $index => $item) {
            $wasteId = $item['waste_id'] ?? null;
            $weight = (float) ($item['weight'] ?? 0);

            if (!$wasteId) {
                return [
                    'success' => false,
                    'message' => "Jenis sampah pada baris ke-" . ($index + 1) . " wajib dipilih.",
                    'status' => 422,
                ];
            }

            if ($weight <= 0) {
                return [
                    'success' => false,
                    'message' => "Berat sampah pada baris ke-" . ($index + 1) . " harus lebih besar dari 0 kg.",
                    'status' => 422,
                ];
            }

            $waste = $this->wasteRepo->find($wasteId);
            if (!$waste) {
                return [
                    'success' => false,
                    'message' => "Data jenis sampah ID '$wasteId' tidak ditemukan di sistem.",
                    'status' => 422,
                ];
            }

            // Official price snapshot
            $pricePerKg = (float) $waste['price_per_kg'];
            $subtotal = round($weight * $pricePerKg, 2);

            $catId = $waste['category_id'] ?? '';
            $catName = isset($catMap[$catId]) ? $catMap[$catId]['name'] : 'Umum';

            $processedItems[] = [
                'waste_id' => $waste['id'],
                'waste_name' => $waste['name'],
                'category_id' => $catId,
                'category_name' => $catName,
                'weight' => $weight,
                'price_per_kg' => $pricePerKg,
                'subtotal' => $subtotal,
            ];

            $totalWeight += $weight;
            $totalAmount += $subtotal;
        }

        // Dynamically increment customer balance and points
        $currentBalance = intval($customer['balance'] ?? 0) + intval($totalAmount);
        $earnedPoints = intval($totalAmount / 100);
        $currentPoints = intval($customer['points'] ?? 0) + $earnedPoints;

        $this->customerRepo->update($customer['id'], [
            'balance' => $currentBalance,
            'points' => $currentPoints,
            'last_transaction_date' => now()->toIso8601String(),
        ]);

        // Increment warehouse stock
        $storePath = storage_path('app/temporary_store.json');
        if (\Illuminate\Support\Facades\File::exists($storePath)) {
            $store = json_decode(\Illuminate\Support\Facades\File::get($storePath), true) ?? [];
            $warehouseStock = $store['warehouse_stock'] ?? [];

            foreach ($processedItems as $it) {
                $wId = $it['waste_id'];
                $wt = floatval($it['weight']);
                $found = false;
                foreach ($warehouseStock as &$stk) {
                    if (($stk['waste_id'] ?? '') === $wId) {
                        $stk['current_stock_kg'] = round(floatval($stk['current_stock_kg'] ?? 0) + $wt, 2);
                        $stk['total_in_kg'] = round(floatval($stk['total_in_kg'] ?? 0) + $wt, 2);
                        $stk['last_updated'] = now()->toIso8601String();
                        $found = true;
                        break;
                    }
                }
                if (!$found) {
                    $warehouseStock[] = [
                        'waste_id' => $wId,
                        'waste_name' => $it['waste_name'],
                        'category_id' => $it['category_id'] ?? 'CAT-001',
                        'category_name' => $it['category_name'] ?? 'Umum',
                        'current_stock_kg' => $wt,
                        'total_in_kg' => $wt,
                        'total_out_kg' => 0,
                        'buy_price_per_kg' => intval($it['price_per_kg']),
                        'est_sell_price_per_kg' => intval($it['price_per_kg'] * 1.35),
                        'unit' => 'kg',
                        'last_updated' => now()->toIso8601String(),
                    ];
                }
            }
            $store['warehouse_stock'] = $warehouseStock;
            \Illuminate\Support\Facades\File::put($storePath, json_encode($store, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
        }

        $transactionRecord = [
            'customer_id' => $customer['id'],
            'customer_name' => $customer['name'],
            'staff_id' => $staffId,
            'staff_name' => $staffName,
            'type' => 'Penyetoran',
            'date' => $data['date'] ?? now()->toIso8601String(),
            'items' => $processedItems,
            'total_weight' => round($totalWeight, 2),
            'total_amount' => round($totalAmount, 2),
            'status' => $data['status'] ?? 'completed',
            'payment_status' => 'Disimpan ke Tabungan',
            'notes' => trim($data['notes'] ?? ''),
            'created_at' => now()->toIso8601String(),
        ];

        $created = $this->transactionRepo->create($transactionRecord);

        return [
            'success' => true,
            'message' => 'Transaksi penyetoran sampah berhasil dicatat! Saldo nasabah bertambah Rp ' . number_format($totalAmount, 0, ',', '.') . ' (Total saldo: Rp ' . number_format($currentBalance, 0, ',', '.') . ').',
            'data' => $created,
            'status' => 201,
        ];
    }

    public function deleteTransaction(string $id): bool
    {
        $trx = $this->transactionRepo->find($id);
        if (!$trx) {
            return false;
        }

        $customerId = $trx['customer_id'] ?? null;
        if ($customerId) {
            $customer = $this->customerRepo->find($customerId);
            if ($customer) {
                $isWithdrawal = ($trx['type'] ?? '') === 'Penarikan' || ($trx['payment_status'] ?? '') === 'Penarikan Tunai Kasir';
                $trxAmount = intval($trx['total_amount'] ?? 0);

                if ($isWithdrawal) {
                    // Refill balance since withdrawal was cancelled
                    $newBalance = intval($customer['balance'] ?? 0) + $trxAmount;
                    $this->customerRepo->update($customerId, [
                        'balance' => $newBalance,
                    ]);
                } else {
                    // Deduct balance and points since deposit was cancelled
                    $deductPoints = intval($trxAmount / 100);
                    $newBalance = max(0, intval($customer['balance'] ?? 0) - $trxAmount);
                    $newPoints = max(0, intval($customer['points'] ?? 0) - $deductPoints);

                    $this->customerRepo->update($customerId, [
                        'balance' => $newBalance,
                        'points' => $newPoints,
                    ]);

                    // Deduct warehouse stock
                    if (!empty($trx['items']) && is_array($trx['items'])) {
                        $storePath = storage_path('app/temporary_store.json');
                        if (\Illuminate\Support\Facades\File::exists($storePath)) {
                            $store = json_decode(\Illuminate\Support\Facades\File::get($storePath), true) ?? [];
                            $warehouseStock = $store['warehouse_stock'] ?? [];

                            foreach ($trx['items'] as $it) {
                                $wId = $it['waste_id'] ?? '';
                                $wt = floatval($it['weight'] ?? 0);
                                foreach ($warehouseStock as &$stk) {
                                    if (($stk['waste_id'] ?? '') === $wId) {
                                        $stk['current_stock_kg'] = max(0, round(floatval($stk['current_stock_kg'] ?? 0) - $wt, 2));
                                        $stk['total_in_kg'] = max(0, round(floatval($stk['total_in_kg'] ?? 0) - $wt, 2));
                                        $stk['last_updated'] = now()->toIso8601String();
                                        break;
                                    }
                                }
                            }
                            $store['warehouse_stock'] = $warehouseStock;
                            \Illuminate\Support\Facades\File::put($storePath, json_encode($store, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
                        }
                    }
                }
            }
        }

        return $this->transactionRepo->delete($id);
    }
}

