<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ChatbotController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\StaffPortalController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\TreasurerController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\UserPortalController;
use App\Http\Controllers\WasteController;
use App\Http\Controllers\WasteScannerController;
use App\Http\Controllers\ReviewController;
use App\Http\Middleware\DevelopmentAuthMiddleware;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Support\Facades\Route;


/*
|--------------------------------------------------------------------------
| Public API Routes
|--------------------------------------------------------------------------
*/

Route::get('/status', function () {
    return response()->json([
        'status' => 'success',
        'connected' => true,
        'app_name' => 'SampahPay',
        'message' => 'Laravel REST API backend connected successfully.',
        'mode' => 'In-Memory Temporary Repository (Database-Free)',
        'timestamp' => now()->toIso8601String(),
    ]);
});

// Authentication
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);
    Route::get('/supabase-status', [AuthController::class, 'supabaseStatus']);
    Route::post('/logout', [AuthController::class, 'logout']);
});

// Public Settings & Info
Route::get('/settings/public', [SettingController::class, 'index']);

// AI Chatbot Virtual Assistant (Public)
Route::prefix('chatbot')->group(function () {
    Route::post('/message', [ChatbotController::class, 'chat']);
    Route::get('/suggestions', [ChatbotController::class, 'suggestions']);
});

// AI Smart Waste Inspection Scanner (Public & Instant)
Route::prefix('waste/scan')->group(function () {
    Route::get('/samples', [WasteScannerController::class, 'getSamples']);
    Route::post('/', [WasteScannerController::class, 'scan']);
});

// Dynamic Reviews / Ulasan (Public)
Route::prefix('reviews')->group(function () {
    Route::get('/', [ReviewController::class, 'index']);
    Route::post('/', [ReviewController::class, 'store']);
});

/*
|--------------------------------------------------------------------------
| Protected API Routes (Requires Token)
|--------------------------------------------------------------------------
*/
Route::middleware([DevelopmentAuthMiddleware::class])->group(function () {
    // Current Authenticated User Profile
    Route::get('/auth/me', [AuthController::class, 'me']);

    // Regular User Portal (Dedicated for Customers / Regular Users)
    Route::prefix('user')->group(function () {
        Route::get('/dashboard', [UserPortalController::class, 'dashboard']);
        Route::get('/transactions', [UserPortalController::class, 'transactions']);
        Route::get('/deposit-requests', [UserPortalController::class, 'getDepositRequests']);
        Route::post('/deposit-request', [UserPortalController::class, 'storeDepositRequest']);
        Route::get('/withdrawals', [UserPortalController::class, 'getWithdrawals']);
        Route::post('/withdrawals', [UserPortalController::class, 'storeWithdrawal']);
        Route::get('/balance-history', [UserPortalController::class, 'getBalanceHistory']);
        Route::get('/rewards', [UserPortalController::class, 'getRewards']);
        Route::post('/redeem', [UserPortalController::class, 'redeemReward']);
        Route::get('/notifications', [UserPortalController::class, 'getNotifications']);
        Route::put('/profile', [UserPortalController::class, 'updateProfile']);
    });

    // Public / Shared Catalog (accessible to all authenticated roles)
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/categories/{id}', [CategoryController::class, 'show']);
    Route::get('/waste', [WasteController::class, 'index']);
    Route::get('/waste/{id}', [WasteController::class, 'show']);

    // Staff / Petugas Operasional Bank Sampah (Monitoring dashboard oleh Administrator)
    Route::middleware([RoleMiddleware::class . ':Administrator,Staff'])->prefix('staff')->group(function () {
        Route::get('/dashboard', [StaffPortalController::class, 'dashboard']);
    });

    Route::middleware([RoleMiddleware::class . ':Staff'])->prefix('staff')->group(function () {
        Route::get('/deposit-requests', [StaffPortalController::class, 'getDepositRequests']);
        Route::put('/deposit-requests/{id}/status', [StaffPortalController::class, 'updateRequestStatus']);
        Route::post('/deposit-requests/{id}/weigh-and-verify', [StaffPortalController::class, 'weighAndVerify']);
        Route::get('/warehouse-stock', [StaffPortalController::class, 'getWarehouseStock']);
    });

    // Treasurer / Bendahara Keuangan & Penjualan Pengepul (Monitoring dashboard oleh Administrator)
    Route::middleware([RoleMiddleware::class . ':Administrator,Bendahara'])->prefix('treasurer')->group(function () {
        Route::get('/dashboard', [TreasurerController::class, 'dashboard']);
    });

    Route::middleware([RoleMiddleware::class . ':Bendahara'])->prefix('treasurer')->group(function () {
        // Digunakan secara internal oleh form Penjualan ke Pengepul untuk memilih item sampah tersedia
        Route::get('/warehouse-stock', [TreasurerController::class, 'getWarehouseStock']);
        Route::get('/pengepul', [TreasurerController::class, 'getPengepul']);
        Route::post('/pengepul', [TreasurerController::class, 'createPengepul']);
        Route::put('/pengepul/{id}', [TreasurerController::class, 'updatePengepul']);
        Route::delete('/pengepul/{id}', [TreasurerController::class, 'deletePengepul']);
        Route::get('/sales', [TreasurerController::class, 'getSales']);
        Route::post('/sales', [TreasurerController::class, 'createSale']);
        Route::get('/withdrawals', [TreasurerController::class, 'getWithdrawals']);
        Route::put('/withdrawals/{id}/process', [TreasurerController::class, 'processWithdrawal']);
    });

    // Monitoring Umum & Nasabah (Administrator: read-only, Staff & Bendahara: operasional)
    Route::middleware([RoleMiddleware::class . ':Administrator,Staff,Bendahara'])->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/customers', [CustomerController::class, 'index']);
        Route::get('/customers/{id}', [CustomerController::class, 'show']);
    });

    // Operasional Nasabah (Staff & Bendahara)
    Route::middleware([RoleMiddleware::class . ':Staff,Bendahara'])->group(function () {
        Route::post('/customers', [CustomerController::class, 'store']);
        Route::put('/customers/{id}', [CustomerController::class, 'update']);
    });

    // Transaksi Penyetoran (Staff Only)
    Route::middleware([RoleMiddleware::class . ':Staff'])->group(function () {
        Route::get('/transactions', [TransactionController::class, 'index']);
        Route::get('/transactions/{id}', [TransactionController::class, 'show']);
        Route::post('/transactions', [TransactionController::class, 'store']);
    });

    // Categories & Waste Management Write (Staff Only)
    Route::middleware([RoleMiddleware::class . ':Staff'])->group(function () {
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{id}', [CategoryController::class, 'update']);
        Route::post('/waste', [WasteController::class, 'store']);
        Route::put('/waste/{id}', [WasteController::class, 'update']);
    });

    // Monitoring Akun Pengguna (Administrator Only - Read-Only)
    Route::middleware([RoleMiddleware::class . ':Administrator'])->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::get('/users/{id}', [UserController::class, 'show']);
    });

    // Disabled routes (removed features & read-only Administrator protections)
    Route::middleware([RoleMiddleware::class . ':Disabled'])->group(function () {
        Route::get('/treasurer/expenses', [TreasurerController::class, 'getExpenses']);
        Route::post('/treasurer/expenses', [TreasurerController::class, 'createExpense']);
        Route::delete('/treasurer/expenses/{id}', [TreasurerController::class, 'deleteExpense']);
        Route::get('/treasurer/profit-distributions', [TreasurerController::class, 'getProfitDistributions']);
        Route::post('/treasurer/profit-distributions', [TreasurerController::class, 'distributeProfit']);
        Route::get('/reports', [ReportController::class, 'index']);
        Route::get('/reports/summary', [ReportController::class, 'summary']);

        Route::delete('/customers/{id}', [CustomerController::class, 'destroy']);
        Route::delete('/transactions/{id}', [TransactionController::class, 'destroy']);
        Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);
        Route::delete('/waste/{id}', [WasteController::class, 'destroy']);

        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{id}', [UserController::class, 'update']);
        Route::delete('/users/{id}', [UserController::class, 'destroy']);

        Route::get('/settings', [SettingController::class, 'index']);
        Route::put('/settings', [SettingController::class, 'update']);
        Route::post('/settings/reset', [SettingController::class, 'resetData']);
    });
});
