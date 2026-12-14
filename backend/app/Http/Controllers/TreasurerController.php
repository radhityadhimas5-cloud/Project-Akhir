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

class TreasurerController extends Controller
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
     * GET /api/treasurer/dashboard
     */
    public function dashboard(?Request $request = null): JsonResponse
    {
        $sales = $this->getStoreData('sales_transactions');
        $expenses = $this->getStoreData('operational_expenses');
        $stock = $this->getStoreData('warehouse_stock');
        $transactions = $this->transactionRepository->all();
        $customers = $this->customerRepository->all();
        $withdrawals = $this->getStoreData('withdrawals');

        // Total Sales Income
        $totalSalesIncome = array_reduce($sales, fn($c, $s) => $c + intval($s['total_sale_amount'] ?? 0), 0);
        // Total Waste Purchase Cost (from customer deposits)
        $totalWastePurchaseCost = array_reduce($transactions, fn($c, $t) => $c + intval($t['total_amount'] ?? 0), 0);
        // Total COGS of sold waste
        $totalCogsSold = array_reduce($sales, fn($c, $s) => $c + intval($s['total_cogs'] ?? 0), 0);
        // Total Operational Expenses
        $totalExpenses = array_reduce($expenses, fn($c, $e) => $c + intval($e['amount'] ?? 0), 0);

        // Gross Profit from sales
        $grossProfit = $totalSalesIncome - $totalCogsSold;
        // Net Profit = Gross Profit - Operational Expenses
        $netProfit = $grossProfit - $totalExpenses;

        // Total Stock in kg
        $totalStockKg = array_reduce($stock, fn($c, $s) => $c + floatval($s['current_stock_kg'] ?? 0), 0);

        // Total Customer Savings Balance
        $totalCustomerBalance = 0;
        $totalCustomerPoints = 0;
        foreach ($customers as $cust) {
            $totalCustomerBalance += intval($cust['balance'] ?? 0);
            $totalCustomerPoints += intval($cust['points'] ?? 0);
        }

        // Pending Withdrawals Count
        $pendingWithdrawals = count(array_filter($withdrawals, fn($w) => ($w['status'] ?? '') === 'Menunggu Persetujuan'));

        usort($sales, fn($a, $b) => strtotime($b['created_at'] ?? $b['sale_date'] ?? '') <=> strtotime($a['created_at'] ?? $a['sale_date'] ?? ''));
        usort($expenses, fn($a, $b) => strtotime($b['created_at'] ?? '') <=> strtotime($a['created_at'] ?? ''));
        usort($withdrawals, fn($a, $b) => strtotime($b['requested_at'] ?? $b['created_at'] ?? '') <=> strtotime($a['requested_at'] ?? $a['created_at'] ?? ''));
        usort($transactions, fn($a, $b) => strtotime($b['created_at'] ?? $b['date'] ?? '') <=> strtotime($a['created_at'] ?? $a['date'] ?? ''));

        $cashBalance = $totalSalesIncome + $totalCustomerBalance;

        return response()->json([
            'success' => true,
            'message' => 'Treasurer dashboard data loaded successfully.',
            'data' => [
                'summary' => [
                    'cash_balance' => $cashBalance,
                    'total_sales_income' => $totalSalesIncome,
                    'total_waste_purchase_cost' => $totalWastePurchaseCost,
                    'total_cogs_sold' => $totalCogsSold,
                    'total_operational_expenses' => $totalExpenses,
                    'gross_profit' => $grossProfit,
                    'net_profit' => $netProfit,
                    'total_stock_kg' => round($totalStockKg, 2),
                    'total_customer_balance' => $totalCustomerBalance,
                    'total_customer_points' => $totalCustomerPoints,
                    'pending_withdrawals_count' => $pendingWithdrawals,
                ],
                'recent_sales' => array_slice($sales, 0, 5),
                'recent_withdrawals' => array_slice($withdrawals, 0, 5),
                'recent_customer_transactions' => array_slice($transactions, 0, 5),
                'recent_expenses' => array_slice($expenses, 0, 5),
                'stock_summary' => $stock,
            ],
        ]);
    }

    /**
     * GET /api/treasurer/warehouse-stock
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

    /**
     * Pengepul Management (CRUD)
     */
    public function getPengepul(Request $request): JsonResponse
    {
        $pengepul = $this->getStoreData('pengepul');
        return response()->json([
            'success' => true,
            'message' => 'Daftar pengepul berhasil dimuat.',
            'data' => $pengepul,
        ]);
    }

    public function createPengepul(Request $request): JsonResponse
    {
        $name = $request->input('name');
        if (empty($name)) {
            return response()->json(['success' => false, 'message' => 'Nama pengepul wajib diisi.'], 422);
        }

        $pengepulList = $this->getStoreData('pengepul');
        $newId = 'PGL-' . str_pad(count($pengepulList) + 1, 3, '0', STR_PAD_LEFT);

        $newItem = [
            'id' => $newId,
            'name' => $name,
            'contact_person' => $request->input('contact_person', '-'),
            'phone' => $request->input('phone', '-'),
            'email' => $request->input('email', '-'),
            'address' => $request->input('address', '-'),
            'accepted_materials' => $request->input('accepted_materials', 'Semua Kategori'),
            'notes' => $request->input('notes', ''),
            'status' => 'active',
            'created_at' => now()->toIso8601String(),
        ];

        $pengepulList[] = $newItem;
        $this->saveStoreData('pengepul', $pengepulList);

        return response()->json([
            'success' => true,
            'message' => "Pengepul {$name} berhasil ditambahkan.",
            'data' => $newItem,
        ]);
    }

    public function updatePengepul(Request $request, string $id): JsonResponse
    {
        $pengepulList = $this->getStoreData('pengepul');
        $updated = null;

        foreach ($pengepulList as &$p) {
            if (($p['id'] ?? '') === $id) {
                if ($request->has('name')) $p['name'] = $request->input('name');
                if ($request->has('contact_person')) $p['contact_person'] = $request->input('contact_person');
                if ($request->has('phone')) $p['phone'] = $request->input('phone');
                if ($request->has('email')) $p['email'] = $request->input('email');
                if ($request->has('address')) $p['address'] = $request->input('address');
                if ($request->has('accepted_materials')) $p['accepted_materials'] = $request->input('accepted_materials');
                if ($request->has('notes')) $p['notes'] = $request->input('notes');
                if ($request->has('status')) $p['status'] = $request->input('status');
                $p['updated_at'] = now()->toIso8601String();
                $updated = $p;
                break;
            }
        }

        if (!$updated) {
            return response()->json(['success' => false, 'message' => 'Pengepul tidak ditemukan.'], 404);
        }

        $this->saveStoreData('pengepul', $pengepulList);

        return response()->json([
            'success' => true,
            'message' => 'Data pengepul berhasil diperbarui.',
            'data' => $updated,
        ]);
    }

    public function deletePengepul(string $id): JsonResponse
    {
        $pengepulList = $this->getStoreData('pengepul');
        $filtered = array_values(array_filter($pengepulList, fn($p) => ($p['id'] ?? '') !== $id));
        $this->saveStoreData('pengepul', $filtered);

        return response()->json([
            'success' => true,
            'message' => "Pengepul {$id} berhasil dihapus.",
        ]);
    }

    /**
     * Sales Transactions (Penjualan Sampah ke Pengepul)
     */
    public function getSales(Request $request): JsonResponse
    {
        $sales = $this->getStoreData('sales_transactions');
        usort($sales, fn($a, $b) => strtotime($b['created_at']) <=> strtotime($a['created_at']));
        return response()->json([
            'success' => true,
            'message' => 'Daftar transaksi penjualan sampah ke pengepul berhasil dimuat.',
            'data' => $sales,
        ]);
    }

    public function createSale(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $creatorName = $user['name'] ?? 'Rebyo Bintara Valensa (Bendahara)';

        $pengepulId = $request->input('pengepul_id');
        $wasteId = $request->input('waste_id');
        $weightKg = floatval($request->input('weight_kg', 0));
        $sellPricePerKg = intval($request->input('sell_price_per_kg', 0));
        $saleDate = $request->input('sale_date', now()->toDateString());
        $notes = $request->input('notes', '');

        if (empty($pengepulId) || empty($wasteId) || $weightKg <= 0 || $sellPricePerKg <= 0) {
            return response()->json([
                'success' => false,
                'message' => 'Pengepul, jenis sampah, berat (kg), dan harga jual per kg wajib diisi dengan benar.',
            ], 422);
        }

        // Validate stock
        $warehouseStock = $this->getStoreData('warehouse_stock');
        $targetStockIndex = -1;

        foreach ($warehouseStock as $idx => $stk) {
            if (($stk['waste_id'] ?? '') === $wasteId) {
                $targetStockIndex = $idx;
                break;
            }
        }

        if ($targetStockIndex === -1) {
            return response()->json(['success' => false, 'message' => 'Data stok jenis sampah ini tidak ditemukan di gudang.'], 404);
        }

        $currentStock = floatval($warehouseStock[$targetStockIndex]['current_stock_kg'] ?? 0);
        if ($weightKg > $currentStock) {
            return response()->json([
                'success' => false,
                'message' => "Stok gudang tidak mencukupi. Stok tersedia: {$currentStock} kg, permohonan jual: {$weightKg} kg.",
            ], 422);
        }

        // Get Pengepul Info
        $pengepulList = $this->getStoreData('pengepul');
        $pengepulObj = null;
        foreach ($pengepulList as $p) {
            if (($p['id'] ?? '') === $pengepulId) {
                $pengepulObj = $p;
                break;
            }
        }

        $stockItem = $warehouseStock[$targetStockIndex];
        $buyPricePerKg = intval($stockItem['buy_price_per_kg'] ?? 3000);

        $totalSaleAmount = intval(round($weightKg * $sellPricePerKg));
        $totalCogs = intval(round($weightKg * $buyPricePerKg));
        $grossProfit = $totalSaleAmount - $totalCogs;

        // Deduct Warehouse Stock
        $warehouseStock[$targetStockIndex]['current_stock_kg'] = round($currentStock - $weightKg, 2);
        $warehouseStock[$targetStockIndex]['total_out_kg'] = round(floatval($warehouseStock[$targetStockIndex]['total_out_kg'] ?? 0) + $weightKg, 2);
        $warehouseStock[$targetStockIndex]['last_updated'] = now()->toIso8601String();
        $this->saveStoreData('warehouse_stock', $warehouseStock);

        // Record Sales Transaction
        $sales = $this->getStoreData('sales_transactions');
        $newId = 'SLS-' . str_pad(count($sales) + 1, 3, '0', STR_PAD_LEFT);
        $invoiceNumber = 'INV-SLS-' . date('Ym') . '-' . str_pad(count($sales) + 1, 3, '0', STR_PAD_LEFT);

        $newSale = [
            'id' => $newId,
            'invoice_number' => $invoiceNumber,
            'pengepul_id' => $pengepulId,
            'pengepul_name' => $pengepulObj['name'] ?? 'Mitra Pengepul',
            'waste_id' => $wasteId,
            'waste_name' => $stockItem['waste_name'],
            'category_name' => $stockItem['category_name'],
            'weight_kg' => $weightKg,
            'buy_price_per_kg' => $buyPricePerKg,
            'sell_price_per_kg' => $sellPricePerKg,
            'total_sale_amount' => $totalSaleAmount,
            'total_cogs' => $totalCogs,
            'gross_profit' => $grossProfit,
            'sale_date' => $saleDate,
            'status' => 'Selesai',
            'notes' => $notes ?: 'Penjualan stok gudang resmi kepada mitra pengepul.',
            'created_by' => $creatorName,
            'created_at' => now()->toIso8601String(),
        ];

        $sales[] = $newSale;
        $this->saveStoreData('sales_transactions', $sales);

        return response()->json([
            'success' => true,
            'message' => "Penjualan berhasil dicatat! Total penerimaan: Rp " . number_format($totalSaleAmount, 0, ',', '.') . " (Laba kotor: Rp " . number_format($grossProfit, 0, ',', '.') . "). Stok gudang telah dipotong {$weightKg} kg.",
            'data' => $newSale,
        ]);
    }

    /**
     * Operational Expenses (Biaya Operasional)
     */
    public function getExpenses(Request $request): JsonResponse
    {
        $expenses = $this->getStoreData('operational_expenses');
        usort($expenses, fn($a, $b) => strtotime($b['created_at']) <=> strtotime($a['created_at']));
        return response()->json([
            'success' => true,
            'message' => 'Daftar biaya operasional berhasil dimuat.',
            'data' => $expenses,
        ]);
    }

    public function createExpense(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $creatorName = $user['name'] ?? 'Rebyo Bintara Valensa (Bendahara)';

        $category = $request->input('category', 'Lainnya');
        $amount = intval($request->input('amount', 0));
        $expenseDate = $request->input('expense_date', now()->toDateString());
        $description = $request->input('description', '');
        $paymentMethod = $request->input('payment_method', 'Kas Tunai');
        $receiptRef = $request->input('receipt_ref', 'KWT-' . time());

        if ($amount <= 0 || empty($description)) {
            return response()->json(['success' => false, 'message' => 'Nominal biaya dan keterangan pengeluaran wajib diisi.'], 422);
        }

        $expenses = $this->getStoreData('operational_expenses');
        $newId = 'EXP-' . str_pad(count($expenses) + 1, 3, '0', STR_PAD_LEFT);

        $newExp = [
            'id' => $newId,
            'category' => $category,
            'amount' => $amount,
            'expense_date' => $expenseDate,
            'description' => $description,
            'payment_method' => $paymentMethod,
            'receipt_ref' => $receiptRef,
            'recorded_by' => $creatorName,
            'created_at' => now()->toIso8601String(),
        ];

        $expenses[] = $newExp;
        $this->saveStoreData('operational_expenses', $expenses);

        return response()->json([
            'success' => true,
            'message' => "Biaya operasional sebesar Rp " . number_format($amount, 0, ',', '.') . " berhasil dicatat.",
            'data' => $newExp,
        ]);
    }

    public function deleteExpense(string $id): JsonResponse
    {
        $expenses = $this->getStoreData('operational_expenses');
        $filtered = array_values(array_filter($expenses, fn($e) => ($e['id'] ?? '') !== $id));
        $this->saveStoreData('operational_expenses', $filtered);

        return response()->json([
            'success' => true,
            'message' => "Biaya operasional {$id} berhasil dihapus.",
        ]);
    }

    /**
     * Profit Sharing (Pembagian Keuntungan / SHU)
     */
    public function getProfitDistributions(Request $request): JsonResponse
    {
        $distributions = $this->getStoreData('profit_distributions');
        return response()->json([
            'success' => true,
            'message' => 'Daftar pembagian keuntungan berhasil dimuat.',
            'data' => $distributions,
        ]);
    }

    public function distributeProfit(Request $request): JsonResponse
    {
        $period = $request->input('period', 'Periode ' . date('F Y'));
        $custPercent = intval($request->input('customer_percentage', 30));
        $opsPercent = intval($request->input('operational_percentage', 40));
        $bankPercent = intval($request->input('bank_percentage', 30));

        if (($custPercent + $opsPercent + $bankPercent) !== 100) {
            return response()->json(['success' => false, 'message' => 'Total alokasi persentase harus berjumlah 100%.'], 422);
        }

        // Calculate Net Profit
        $sales = $this->getStoreData('sales_transactions');
        $expenses = $this->getStoreData('operational_expenses');
        $totalSalesIncome = array_reduce($sales, fn($c, $s) => $c + intval($s['total_sale_amount'] ?? 0), 0);
        $totalCogsSold = array_reduce($sales, fn($c, $s) => $c + intval($s['total_cogs'] ?? 0), 0);
        $totalExpenses = array_reduce($expenses, fn($c, $e) => $c + intval($e['amount'] ?? 0), 0);
        $netProfit = max(0, ($totalSalesIncome - $totalCogsSold) - $totalExpenses);

        if ($netProfit <= 0) {
            return response()->json(['success' => false, 'message' => 'Laba bersih saat ini belum mencukupi untuk dialokasikan bagi hasil.'], 422);
        }

        $totalDistributedAmount = intval(round($netProfit * ($custPercent / 100)));
        $operationalReserve = intval(round($netProfit * ($opsPercent / 100)));
        $bankReserve = intval(round($netProfit * ($bankPercent / 100)));

        // Distribute to active customers
        $customers = $this->customerRepository->all();
        $transactions = $this->transactionRepository->all();

        // Calculate customer weight contributions
        $custWeightMap = [];
        $totalAllCustWeight = 0;
        foreach ($transactions as $t) {
            $cid = $t['customer_id'] ?? '';
            $w = floatval($t['total_weight'] ?? 0);
            if (!isset($custWeightMap[$cid])) $custWeightMap[$cid] = 0;
            $custWeightMap[$cid] += $w;
            $totalAllCustWeight += $w;
        }

        $activeRecipientsCount = 0;
        foreach ($customers as $c) {
            $cid = $c['id'];
            $custWeight = $custWeightMap[$cid] ?? 0;
            if ($custWeight > 0 && $totalAllCustWeight > 0) {
                $custShare = intval(round($totalDistributedAmount * ($custWeight / $totalAllCustWeight)));
                $currentBalance = intval($c['balance'] ?? 0) + $custShare;
                $this->customerRepository->update($cid, ['balance' => $currentBalance]);
                $activeRecipientsCount++;
            }
        }

        // Record SHU
        $distributions = $this->getStoreData('profit_distributions');
        $newId = 'SHU-' . str_pad(count($distributions) + 1, 3, '0', STR_PAD_LEFT);

        $newDist = [
            'id' => $newId,
            'period' => $period,
            'total_net_profit' => $netProfit,
            'distribution_percentage' => $custPercent,
            'total_distributed_amount' => $totalDistributedAmount,
            'operational_reserve_amount' => $operationalReserve,
            'bank_reserve_amount' => $bankReserve,
            'recipients_count' => $activeRecipientsCount,
            'status' => 'Selesai',
            'notes' => "Bagi hasil {$custPercent}% dialokasikan secara transparan ke {$activeRecipientsCount} nasabah aktif.",
            'created_at' => now()->toIso8601String(),
        ];

        $distributions[] = $newDist;
        $this->saveStoreData('profit_distributions', $distributions);

        return response()->json([
            'success' => true,
            'message' => "Pembagian keuntungan berhasil! Total Rp " . number_format($totalDistributedAmount, 0, ',', '.') . " telah dikreditkan ke {$activeRecipientsCount} nasabah aktif.",
            'data' => $newDist,
        ]);
    }

    /**
     * Customer Withdrawals (Pencairan Saldo Nasabah)
     */
    public function getWithdrawals(Request $request): JsonResponse
    {
        $withdrawals = $this->getStoreData('withdrawals');
        usort($withdrawals, fn($a, $b) => strtotime($b['requested_at']) <=> strtotime($a['requested_at']));
        return response()->json([
            'success' => true,
            'message' => 'Daftar permohonan pencairan saldo berhasil dimuat.',
            'data' => $withdrawals,
        ]);
    }

    public function processWithdrawal(Request $request, string $id): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $processorName = $user['name'] ?? 'Rebyo Bintara Valensa (Bendahara)';

        $action = $request->input('action');
        if (empty($action)) {
            $statusInput = strtolower($request->input('status', ''));
            $action = in_array($statusInput, ['disetujui', 'approve', 'approved']) ? 'approve' : 'reject';
        }
        $adminNotes = $request->input('admin_notes', '');

        $withdrawals = $this->getStoreData('withdrawals');
        $targetIndex = -1;

        foreach ($withdrawals as $idx => $w) {
            if (($w['id'] ?? '') === $id) {
                $targetIndex = $idx;
                break;
            }
        }

        if ($targetIndex === -1) {
            return response()->json(['success' => false, 'message' => 'Permohonan pencairan saldo tidak ditemukan.'], 404);
        }

        $wdr = $withdrawals[$targetIndex];
        $customerId = $wdr['customer_id'];
        $amount = intval($wdr['amount']);
        $customer = $this->customerRepository->find($customerId);

        if ($action === 'approve') {
            $withdrawals[$targetIndex]['status'] = 'Disetujui & Dicairkan';
            $withdrawals[$targetIndex]['processed_at'] = now()->toIso8601String();
            $withdrawals[$targetIndex]['processed_by'] = $processorName;
            if (!empty($adminNotes)) $withdrawals[$targetIndex]['notes'] .= " (Catatan Bendahara: {$adminNotes})";

            $this->saveStoreData('withdrawals', $withdrawals);

            return response()->json([
                'success' => true,
                'message' => "Pencairan saldo Rp " . number_format($amount, 0, ',', '.') . " untuk nasabah {$customer['name']} berhasil disetujui dan dicairkan.",
                'data' => $withdrawals[$targetIndex],
            ]);
        } else {
            // Refund the deducted amount back to the customer since request was rejected
            if ($customer) {
                $refundBalance = intval($customer['balance'] ?? 0) + $amount;
                $this->customerRepository->update($customerId, ['balance' => $refundBalance]);
            }

            $withdrawals[$targetIndex]['status'] = 'Ditolak';
            $withdrawals[$targetIndex]['processed_at'] = now()->toIso8601String();
            $withdrawals[$targetIndex]['processed_by'] = $processorName;
            if (!empty($adminNotes)) $withdrawals[$targetIndex]['notes'] .= " (Ditolak: {$adminNotes})";

            $this->saveStoreData('withdrawals', $withdrawals);

            return response()->json([
                'success' => true,
                'message' => "Permohonan pencairan saldo {$id} ditolak. Saldo sebesar Rp " . number_format($amount, 0, ',', '.') . " telah dikembalikan ke nasabah.",
                'data' => $withdrawals[$targetIndex],
            ]);
        }
    }
}
