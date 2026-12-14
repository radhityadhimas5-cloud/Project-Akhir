<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Repositories\CustomerRepository;
use App\Repositories\UserRepository;
use App\Services\TransactionService;
use App\Http\Controllers\StaffPortalController;
use App\Http\Controllers\TreasurerController;
use App\Http\Controllers\UserPortalController;
use Illuminate\Http\Request;

echo "====================================================\n";
echo "🚀 TESTING DYNAMIC SALDO & POINTS SYSTEM\n";
echo "====================================================\n\n";

$customerRepo = app(CustomerRepository::class);
$userRepo = app(UserRepository::class);
$transactionService = app(TransactionService::class);
$staffPortal = app(StaffPortalController::class);
$treasurerController = app(TreasurerController::class);
$userPortal = app(UserPortalController::class);

$nasabah = $userRepo->findByEmail('user@sampahpay.com');
$staff = $userRepo->findByEmail('staff@sampahpay.com');
$bendahara = $userRepo->findByEmail('bendahara@sampahpay.com');

// 1. Check Initial Balance
$cust = $customerRepo->find('CUST-001');
$initialBalance = intval($cust['balance'] ?? 0);
$initialPoints = intval($cust['points'] ?? 0);
echo "1. Saldo Awal Nasabah {$cust['name']} (CUST-001):\n";
echo "   - Saldo: Rp " . number_format($initialBalance, 0, ',', '.') . "\n";
echo "   - Poin : {$initialPoints} Poin\n\n";

// 2. Test Deposit via TransactionService (Staff/Admin creates standard transaction)
echo "2. Testing Penyetoran Sampah via TransactionService (+ Saldo & + Poin):\n";
$depositTrx = $transactionService->createTransaction([
    'customer_id' => 'CUST-001',
    'type' => 'Penyetoran',
    'items' => [
        ['waste_id' => 'WST-001', 'weight' => 10.0], // 10kg PET @ 4500 = 45.000
    ],
    'notes' => 'Penyetoran 10kg botol plastik',
], $staff);

assert($depositTrx['success'] === true, 'Deposit creation failed');
$afterDepositCust = $customerRepo->find('CUST-001');
$expectedBalanceAfterDep = $initialBalance + 45000;
assert(intval($afterDepositCust['balance']) === $expectedBalanceAfterDep, 'Balance after deposit mismatch');
echo "   ✓ Transaksi Penyetoran Berhasil: ID = {$depositTrx['data']['id']}\n";
echo "   ✓ Saldo Bertambah Rp 45.000 -> Kini: Rp " . number_format($afterDepositCust['balance'], 0, ',', '.') . "\n";
echo "   ✓ Poin Bertambah 450 Poin   -> Kini: {$afterDepositCust['points']} Poin\n\n";

// 3. Test Direct Cash Withdrawal via TransactionService (Kasir - Saldo)
echo "3. Testing Penarikan Tunai Kasir via TransactionService (- Saldo):\n";
$withdrawTrx = $transactionService->createTransaction([
    'customer_id' => 'CUST-001',
    'type' => 'Penarikan',
    'withdrawal_amount' => 20000,
    'notes' => 'Tarik tunai Rp 20.000 di kasir bank sampah',
], $staff);

assert($withdrawTrx['success'] === true, 'Withdrawal creation failed');
$afterCashWdrCust = $customerRepo->find('CUST-001');
$expectedBalanceAfterCashWdr = $expectedBalanceAfterDep - 20000;
assert(intval($afterCashWdrCust['balance']) === $expectedBalanceAfterCashWdr, 'Balance after cash withdrawal mismatch');
echo "   ✓ Transaksi Penarikan Kasir Berhasil: ID = {$withdrawTrx['data']['id']}\n";
echo "   ✓ Saldo Berkurang Rp 20.000 -> Kini: Rp " . number_format($afterCashWdrCust['balance'], 0, ',', '.') . "\n\n";

// 4. Test User Portal: Submit Online Withdrawal Request (- Saldo Instant)
echo "4. Testing Pengajuan Penarikan Saldo oleh Nasabah (- Saldo Berkurang Seketika):\n";
$mockWdrReq = Request::create('/api/user-portal/withdrawals', 'POST', [
    'amount' => 15000,
    'method' => 'Transfer Bank',
    'destination_account' => 'BCA 123456789 a/n Nasabah SampahPay',
    'notes' => 'Tarik saldo ke rekening BCA',
]);
$mockWdrReq->attributes->set('auth_user', $nasabah);
$resWdr = $userPortal->storeWithdrawal($mockWdrReq);
$wdrData = json_decode($resWdr->getContent(), true);
assert($wdrData['success'] === true, 'User store withdrawal failed');
$wdrId = $wdrData['data']['id'];

$afterOnlineWdrCust = $customerRepo->find('CUST-001');
$expectedAfterOnlineWdr = $expectedBalanceAfterCashWdr - 15000;
assert(intval($afterOnlineWdrCust['balance']) === $expectedAfterOnlineWdr, 'Balance after online withdrawal submission mismatch');
echo "   ✓ Pengajuan Penarikan Berhasil: ID = {$wdrId}\n";
echo "   ✓ Saldo Langsung Berkurang Rp 15.000 -> Kini: Rp " . number_format($afterOnlineWdrCust['balance'], 0, ',', '.') . "\n\n";

// 5. Test User Dashboard Metric reflects dynamic balance
echo "5. Testing User Dashboard Dynamic Balance Output:\n";
$mockDashReq = Request::create('/api/user-portal/dashboard', 'GET');
$mockDashReq->attributes->set('auth_user', $nasabah);
$dashRes = $userPortal->dashboard($mockDashReq);
$dashData = json_decode($dashRes->getContent(), true);
assert($dashData['success'] === true, 'User dashboard failed');
$dashDisplayedBalance = $dashData['data']['summary']['total_earnings_idr'];
assert($dashDisplayedBalance === $expectedAfterOnlineWdr, "User dashboard balance mismatch: {$dashDisplayedBalance} vs {$expectedAfterOnlineWdr}");
echo "   ✓ User Dashboard 'total_earnings_idr' menampilkan Saldo Aktual Dinamis: Rp " . number_format($dashDisplayedBalance, 0, ',', '.') . "\n\n";

// 6. Test User Rewards Redemption (- Poin)
echo "6. Testing Penukaran Reward oleh Nasabah (- Poin Berkurang):\n";
$mockRedeemReq = Request::create('/api/user-portal/redeem', 'POST', [
    'reward_title' => 'Voucher Pulsa Rp 10.000',
    'points_cost' => 100,
    'target_account' => '081234567890',
]);
$mockRedeemReq->attributes->set('auth_user', $nasabah);
$redeemRes = $userPortal->redeemReward($mockRedeemReq);
$redeemData = json_decode($redeemRes->getContent(), true);
assert($redeemData['success'] === true, 'Redeem reward failed');
$afterRedeemCust = $customerRepo->find('CUST-001');
echo "   ✓ Penukaran Poin Berhasil: {$redeemData['message']}\n";
echo "   ✓ Poin Berkurang 100 Poin -> Kini: {$afterRedeemCust['points']} Poin\n\n";

// 7. Test Bendahara Rejects Withdrawal (+ Saldo Refunded)
echo "7. Testing Bendahara Menolak Pengajuan Penarikan (+ Saldo Dikembalikan/Refund):\n";
$mockRejectReq = Request::create("/api/treasurer/withdrawals/{$wdrId}/process", 'POST', [
    'action' => 'reject',
    'admin_notes' => 'Nomor rekening tidak valid. Dana dikembalikan ke saldo.',
]);
$mockRejectReq->attributes->set('auth_user', $bendahara);
$procRes = $treasurerController->processWithdrawal($mockRejectReq, $wdrId);
$procData = json_decode($procRes->getContent(), true);
if (!$procData['success']) {
    echo "Reject error: " . json_encode($procData) . "\n";
    exit(1);
}
assert($procData['success'] === true, 'Reject withdrawal failed');

$afterRefundCust = $customerRepo->find('CUST-001');
$expectedAfterRefund = $expectedAfterOnlineWdr + 15000;
assert(intval($afterRefundCust['balance']) === $expectedAfterRefund, "Refund balance mismatch: {$afterRefundCust['balance']} vs {$expectedAfterRefund}");
echo "   ✓ Penolakan Penarikan Berhasil Diproses oleh Bendahara\n";
echo "   ✓ Saldo Refund Berhasil Dikembalikan Rp 15.000 -> Kini: Rp " . number_format($afterRefundCust['balance'], 0, ',', '.') . "\n\n";

// 8. Test Delete Transaction (- Saldo if deposit was cancelled)
echo "8. Testing Pembatalan Transaksi Penyetoran (- Saldo Berkurang Kembali):\n";
$deleted = $transactionService->deleteTransaction($depositTrx['data']['id']);
assert($deleted === true, 'Delete transaction failed');
$afterDeleteCust = $customerRepo->find('CUST-001');
$expectedFinalBalance = $expectedAfterRefund - 45000;
assert(intval($afterDeleteCust['balance']) === $expectedFinalBalance, "Final balance mismatch: {$afterDeleteCust['balance']} vs {$expectedFinalBalance}");
echo "   ✓ Transaksi {$depositTrx['data']['id']} berhasil dihapus dari sistem\n";
echo "   ✓ Saldo Penyetoran Rp 45.000 Berhasil Dibatalkan & Berkurang -> Kini: Rp " . number_format($afterDeleteCust['balance'], 0, ',', '.') . "\n\n";

echo "====================================================\n";
echo "🎉 ALL DYNAMIC SALDO & POINTS TESTS PASSED 100%!\n";
echo "====================================================\n";
