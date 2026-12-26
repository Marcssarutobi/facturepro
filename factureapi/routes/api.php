<?php

use App\Http\Controllers\InvoiceNormalizationController;
use Illuminate\Http\Request;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\ReceiptPrintController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\SuperAdminDashboardController;
use App\Http\Controllers\ItemTemplateController;
use App\Http\Controllers\InvoiceMetaController;
use App\Http\Controllers\LocationController;
use App\Http\Controllers\ProductCategoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\StockController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Routes publiques (pas besoin d'être connecté)
Route::middleware('throttle:auth')->group(function () {
    Route::post('/login', [UserController::class, 'login']);
    Route::post('/password/forgot', [PasswordResetController::class, 'forgot']);
    Route::post('/password/reset', [PasswordResetController::class, 'reset']);
    Route::post('/organizations', [OrganizationController::class, 'store']);
});

Route::middleware(['auth:sanctum', 'account.active'])->group(function () {

    // Organizations
    Route::get('/organizations',          [OrganizationController::class, 'index']);
    Route::middleware('role:admin')->group(function () {
        Route::post('/organizations/change-plan', [OrganizationController::class, 'changePlan']);
        Route::put('/organizations/emcef', [OrganizationController::class, 'updateemcef']);
        Route::delete('/organizations/emcef', [OrganizationController::class, 'disable']);
        Route::put('/organizations/{organization}', [OrganizationController::class, 'update']);
        Route::delete('/organizations/{organization}', [OrganizationController::class, 'destroy']);
        Route::post('users/invite', [UserController::class, 'invite']);
        Route::put('users/{user}', [UserController::class, 'update']);
        Route::delete('users/{user}', [UserController::class, 'destroy']);
    });
    Route::get('/organizations/{organization}',    [OrganizationController::class, 'show']);

    Route::post('logout', [UserController::class, 'logout']);
    Route::get('me', [UserController::class, 'me']);

    // Users / membres
    Route::get('users', [UserController::class, 'index']);
    Route::get('users/{user}', [UserController::class, 'show']);
    Route::get('profile', [UserController::class, 'profile']);
    Route::put('profile', [UserController::class, 'updateProfile']);

    // Descriptions de facture déjà utilisées (autocomplétion)
    Route::get('item-templates', [ItemTemplateController::class, 'index']);

    // Référentiel e-MECeF (types de facture, groupes de taxation, AIB...)
    // utilisé pour alimenter les indications d'aide côté frontend.
    Route::get('meta/invoice', [InvoiceMetaController::class, 'index']);

    // Customers
    Route::apiResource('customers', CustomerController::class);

    // Invoices
    Route::middleware('role:sales')->group(function () {
        Route::apiResource('invoices', InvoiceController::class);
        Route::get('invoices/{invoice}/pdf', [InvoiceController::class, 'downloadPdf']);
        Route::put('invoices/{invoice}/status', [InvoiceController::class, 'updateStatus']);
        Route::post('/invoices/{invoice}/send', [InvoiceController::class, 'send']);
        Route::post('/invoices/{invoice}/normalize', [InvoiceNormalizationController::class, 'normalize']);
        Route::post('/invoices/{invoice}/credit-note', [InvoiceController::class, 'storeCreditNote']);
        Route::get('/invoices/{invoice}/print-ticket', [ReceiptPrintController::class, 'printTicket']);
    });

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::middleware('superadmin')->prefix('super-admin')->group(function () {
        Route::get('/dashboard', [SuperAdminDashboardController::class, 'index']);
    });

    // ---------- Module Stock & Vente (plan Business uniquement) ----------
    Route::middleware(['stock.module', 'role:stock'])->group(function () {
        Route::apiResource('locations', LocationController::class)->except(['show']);
        Route::apiResource('product-categories', ProductCategoryController::class)->except(['show']);
        Route::apiResource('products', ProductController::class);
        Route::get('products/barcode/{code}', [ProductController::class, 'findByBarcode']);

        Route::post('stock/transfer', [StockController::class, 'transfer']);
        Route::post('stock/in', [StockController::class, 'stockIn']);
        Route::post('stock/out', [StockController::class, 'stockOut']);
        Route::get('stock/movements', [StockController::class, 'movements']);
        Route::get('stock/alerts', [StockController::class, 'alerts']);
    });

});
