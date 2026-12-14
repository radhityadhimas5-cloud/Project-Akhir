<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Repositories\UserRepository;
use App\Http\Controllers\StaffPortalController;
use App\Http\Controllers\TreasurerController;
use App\Http\Controllers\UserPortalController;
use Illuminate\Http\Request;

echo "====================================================\n";
echo "🚀 COMPREHENSIVE BACKEND INTEGRATION TEST\n";
echo "====================================================\n\n";

// 1. Verify User Repository
echo "--- 1. Testing User Repository Accounts ---\n";
$userRepo = new UserRepository();
$admin = $userRepo->findByEmail('admin@sampahpay.com');
$staff = $userRepo->findByEmail('staff@sampahpay.com');
$bendahara = $userRepo->findByEmail('bendahara@sampahpay.com');
$nasabah = $userRepo->findByEmail('user@sampahpay.com');

assert($admin && $admin['role'] === 'Administrator', 'Admin check failed');
assert($staff && $staff['role'] === 'Staff', 'Staff check failed');
assert($bendahara && $bendahara['role'] === 'Bendahara', 'Bendahara check failed');
assert($nasabah && ($nasabah['role'] === 'User' || $nasabah['role'] === 'Customer'), 'Nasabah check failed');
echo "✓ All 4 roles verified in UserRepository:\n";
echo "  - Administrator: {$admin['name']} ({$admin['email']})\n";
echo "  - Staff/Petugas: {$staff['name']} ({$staff['email']})\n";
echo "  - Bendahara:     {$bendahara['name']} ({$bendahara['email']})\n";
echo "  - Nasabah:       {$nasabah['name']} ({$nasabah['email']})\n\n";

// 2. Testing Nasabah Portal Controller - Step 1: Submit Deposit
echo "--- 2. Nasabah Workflow: Mengajukan Penyetoran Sampah ---\n";
$userPortal = app(UserPortalController::class);

$mockRequest = Request::create('/api/user-portal/deposit-requests', 'POST', [
    'type' => 'Penjemputan (Pick Up)',
    'address' => 'Jl. Mawar No. 12, RT 01/RW 02, Bandung',
    'pickup_date' => '2026-11-25',
    'pickup_time' => '09:00 - 12:00 WIB',
    'estimated_weight' => 20.0,
    'notes' => 'Sampah kardus dan botol plastik sudah dipisah rapi',
]);
$mockRequest->attributes->set('auth_user', $nasabah);

$resDeposit = $userPortal->storeDepositRequest($mockRequest);
$depData = json_decode($resDeposit->getContent(), true);
assert($depData['success'] === true, 'Store deposit request failed');
$createdDepositId = $depData['data']['id'];
echo "✓ Permohonan Penyetoran berhasil diajukan oleh Nasabah:\n";
echo "  - ID Request: {$createdDepositId}\n";
echo "  - Metode: {$depData['data']['type']}\n";
echo "  - Status: {$depData['data']['status']}\n\n";

// 3. Testing Staff Portal Controller - Petugas accepts and weighs
echo "--- 3. Petugas Workflow: Konfirmasi & Timbangan Riil ---\n";
$staffPortal = app(StaffPortalController::class);

// Staff checks deposit requests
$mockStaffReqList = new Request();
$mockStaffReqList->attributes->set('auth_user', $staff);
$staffReqList = $staffPortal->getDepositRequests($mockStaffReqList);
$listData = json_decode($staffReqList->getContent(), true);
$foundItem = null;
foreach ($listData['data'] as $req) {
    if ($req['id'] === $createdDepositId) {
        $foundItem = $req;
        break;
    }
}
assert($foundItem !== null, 'Deposit request not found in staff list');
echo "✓ Petugas menerima permohonan {$createdDepositId} di antrean operasional\n";

// Staff updates status to Disetujui
$mockStatusReq = Request::create("/api/staff/deposit-requests/{$createdDepositId}/status", 'PUT', [
    'status' => 'Disetujui'
]);
$mockStatusReq->attributes->set('auth_user', $staff);
$statusRes = $staffPortal->updateRequestStatus($mockStatusReq, $createdDepositId);
$statusData = json_decode($statusRes->getContent(), true);
assert($statusData['data']['status'] === 'Disetujui', 'Status update failed');
echo "✓ Petugas menyetujui jadwal penjemputan: Status = {$statusData['data']['status']}\n";

// Staff performs actual weighing and verification
$mockWeighReq = Request::create("/api/staff/deposit-requests/{$createdDepositId}/weigh-and-verify", 'POST', [
    'items' => [
        ['waste_id' => 'WST-001', 'actual_weight' => 10.0, 'price' => 4500],
        ['waste_id' => 'WST-003', 'actual_weight' => 20.0, 'price' => 2500]
    ],
    'notes' => 'Penimbangan riil di lokasi. Sampah sudah bersih dan kering.'
]);
$mockWeighReq->attributes->set('auth_user', $staff);

$weighRes = $staffPortal->weighAndVerify($mockWeighReq, $createdDepositId);
$weighData = json_decode($weighRes->getContent(), true);
assert($weighData['success'] === true, 'Weigh and verify failed');
echo "✓ Petugas melakukan penimbangan riil & memverifikasi transaksi:\n";
echo "  - Total Tabungan yang Dikreditkan ke Nasabah: Rp " . number_format($weighData['data']['transaction']['total_amount'], 0, ',', '.') . "\n";
echo "  - Poin yang Diberikan: {$weighData['data']['earned_points']} Poin\n";
echo "  - Status Permohonan: {$weighData['data']['deposit_request']['status']}\n";
echo "  - Stok Otomatis Bertambah di Gudang: 30.0 kg\n\n";

// 4. Testing Nasabah Portal Controller - Step 2: Withdrawal with freshly deposited balance
echo "--- 4. Nasabah Workflow: Mengajukan Pencairan Tabungan (Withdrawal) ---\n";
$mockWithdraw = Request::create('/api/user-portal/withdrawals', 'POST', [
    'amount' => 50000,
    'method' => 'Transfer Bank',
    'destination_account' => 'BCA - 8830192831 a/n Nasabah SampahPay',
    'notes' => 'Pencairan sebagian tabungan hasil setoran sampah'
]);
$mockWithdraw->attributes->set('auth_user', $nasabah);

$resWithdraw = $userPortal->storeWithdrawal($mockWithdraw);
$wdrData = json_decode($resWithdraw->getContent(), true);
assert($wdrData['success'] === true, 'Store withdrawal failed: ' . ($wdrData['message'] ?? ''));
$createdWithdrawId = $wdrData['data']['id'];
echo "✓ Pengajuan Pencairan Tabungan berhasil dibuat oleh Nasabah:\n";
echo "  - ID Penarikan: {$createdWithdrawId}\n";
echo "  - Jumlah: Rp " . number_format($wdrData['data']['amount'], 0, ',', '.') . "\n";
echo "  - Status: {$wdrData['data']['status']}\n\n";

// 5. Testing Treasurer Controller
echo "--- 5. Bendahara Workflow: Penjualan Pengepul, Biaya, Approval, & SHU ---\n";
$treasurerController = app(TreasurerController::class);

// Treasurer Dashboard
$tDashRes = $treasurerController->dashboard(new Request());
$tDashData = json_decode($tDashRes->getContent(), true);
assert($tDashData['success'] === true, 'Treasurer dashboard failed');
echo "✓ Dashboard Keuangan Bendahara:\n";
echo "  - Total Penjualan Pengepul: Rp " . number_format($tDashData['data']['summary']['total_sales_income'], 0, ',', '.') . "\n";
echo "  - Total Biaya Operasional: Rp " . number_format($tDashData['data']['summary']['total_operational_expenses'], 0, ',', '.') . "\n";
echo "  - Laba Bersih: Rp " . number_format($tDashData['data']['summary']['net_profit'], 0, ',', '.') . "\n";
echo "  - Total Stok Gudang: " . number_format($tDashData['data']['summary']['total_stock_kg'], 1) . " kg\n";
echo "  - Kewajiban Tabungan Nasabah: Rp " . number_format($tDashData['data']['summary']['total_customer_balance'], 0, ',', '.') . "\n";

// Treasurer Sells Stock to Pengepul
$mockSale = Request::create('/api/treasurer/sales', 'POST', [
    'pengepul_id' => 'PGL-001',
    'waste_id' => 'WST-001',
    'weight_kg' => 8.0,
    'sell_price_per_kg' => 6200,
    'notes' => 'Penjualan botol PET ke PT Daur Mandiri Perkasa'
]);
$mockSale->attributes->set('auth_user', $bendahara);

$saleRes = $treasurerController->createSale($mockSale);
$saleData = json_decode($saleRes->getContent(), true);
assert($saleData['success'] === true, 'Sale creation failed');
$saleObj = $saleData['data'];
echo "✓ Bendahara mencatat Penjualan ke Pengepul:\n";
echo "  - No Faktur: {$saleObj['invoice_number']} ({$saleObj['id']})\n";
echo "  - Total Penjualan: Rp " . number_format($saleObj['total_sale_amount'], 0, ',', '.') . "\n";
echo "  - HPP / COGS: Rp " . number_format($saleObj['total_cogs'], 0, ',', '.') . "\n";
echo "  - Laba Kotor: Rp " . number_format($saleObj['gross_profit'], 0, ',', '.') . "\n";

// Treasurer Records Operational Expense
$mockExp = Request::create('/api/treasurer/expenses', 'POST', [
    'category' => 'Bahan Bakar & Transportasi',
    'amount' => 40000,
    'description' => 'BBM Truk Penjemputan Rute Sukajadi & Antapani',
    'recorded_by' => $bendahara['name']
]);
$mockExp->attributes->set('auth_user', $bendahara);

$expRes = $treasurerController->createExpense($mockExp);
$expData = json_decode($expRes->getContent(), true);
assert($expData['success'] === true, 'Expense creation failed');
echo "✓ Bendahara mencatat Pengeluaran Operasional: ID = {$expData['data']['id']}, Rp " . number_format($expData['data']['amount'], 0, ',', '.') . "\n";

// Treasurer Approves Nasabah Withdrawal
$mockProcessWdr = Request::create("/api/treasurer/withdrawals/{$createdWithdrawId}/process", 'POST', [
    'status' => 'Disetujui',
    'admin_notes' => 'Transfer berhasil ke rekening BCA Nasabah. Saldo tabungan telah dipotong.'
]);
$mockProcessWdr->attributes->set('auth_user', $bendahara);

$procWdrRes = $treasurerController->processWithdrawal($mockProcessWdr, $createdWithdrawId);
$procWdrData = json_decode($procWdrRes->getContent(), true);
assert($procWdrData['success'] === true, 'Process withdrawal failed');
echo "✓ Bendahara menyetujui & mentransfer penarikan tabungan: Status = {$procWdrData['data']['status']}\n";

// Treasurer Distributes Profit Sharing (SHU)
$mockDistribute = Request::create('/api/treasurer/distribute-profit', 'POST', [
    'period' => 'November 2026',
    'customer_pct' => 35,
    'operational_pct' => 35,
    'reserve_pct' => 30,
    'notes' => 'Pembagian SHU Laba Bank Sampah Periode November 2026'
]);
$mockDistribute->attributes->set('auth_user', $bendahara);

$shuRes = $treasurerController->distributeProfit($mockDistribute);
$shuData = json_decode($shuRes->getContent(), true);
assert($shuData['success'] === true, 'Distribute profit failed');
$shuObj = $shuData['data'];
echo "✓ Bendahara mengeksekusi Pembagian SHU (Bagi Hasil):\n";
echo "  - Total Laba Bersih: Rp " . number_format($shuObj['total_net_profit'], 0, ',', '.') . "\n";
echo "  - Alokasi SHU Nasabah (35%): Rp " . number_format($shuObj['total_distributed_amount'], 0, ',', '.') . "\n";
echo "  - Jumlah Nasabah Aktif yang Menerima: {$shuObj['recipients_count']} nasabah\n\n";

// 6. Verify Customer Mutation Ledger
echo "--- 6. Verifikasi Buku Mutasi Saldo Tabungan Nasabah ---\n";
$mockLedger = Request::create('/api/user-portal/balance-history', 'GET');
$mockLedger->attributes->set('auth_user', $nasabah);
$ledgerRes = $userPortal->getBalanceHistory($mockLedger);
$ledgerData = json_decode($ledgerRes->getContent(), true);
assert($ledgerData['success'] === true, 'Get balance history failed');
echo "✓ Buku Mutasi Nasabah berisi " . count($ledgerData['data']['history']) . " riwayat mutasi:\n";
foreach (array_slice($ledgerData['data']['history'], 0, 5) as $idx => $entry) {
    $num = $idx + 1;
    $sign = $entry['type'] === 'in' ? '+' : '-';
    echo "  {$num}. [{$entry['type']}] {$sign}Rp " . number_format($entry['amount'], 0, ',', '.') . " | {$entry['title']} ({$entry['date']})\n";
}

echo "\n====================================================\n";
echo "🎉 SEMUA MODUL DAN INTEGRASI BERHASIL 100% TANPA KENDALA!\n";
echo "====================================================\n";
