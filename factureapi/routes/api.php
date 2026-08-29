<?php

use App\Http\Controllers\InvoiceNormalizationController;
use Illuminate\Http\Request;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\ReceiptPrintController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\PayementController;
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
Route::post('/login', [UserController::class, 'login']);
Route::post('/password/forgot', [PasswordResetController::class, 'forgot']);
Route::post('/password/reset', [PasswordResetController::class, 'reset']);
Route::post('/organizations',         [OrganizationController::class, 'store']);
Route::post('/verifier-paiement',[PayementController::class, 'verifier']);

Route::middleware('auth:sanctum')->group(function () {

    // Organizations
    Route::get('/organizations',          [OrganizationController::class, 'index']);
    Route::post('/organizations/change-plan', [OrganizationController::class, 'changePlan']);
    Route::put('/organizations/emcef',    [OrganizationController::class, 'updateemcef']);
    Route::get('/organizations/{organization}',    [OrganizationController::class, 'show']);
    Route::put('/organizations/{organization}',    [OrganizationController::class, 'update']);
    Route::delete('/organizations/{organization}', [OrganizationController::class, 'destroy']);

    Route::post('logout', [UserController::class, 'logout']);
    Route::get('me', [UserController::class, 'me']);

    // Users / membres
    Route::get('users', [UserController::class, 'index']);
    Route::post('users/invite', [UserController::class, 'invite']);
    Route::get('users/{user}', [UserController::class, 'show']);
    Route::put('users/{user}', [UserController::class, 'update']);
    Route::delete('users/{user}', [UserController::class, 'destroy']);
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
    Route::apiResource('invoices', InvoiceController::class);
    Route::get('invoices/{invoice}/pdf', [InvoiceController::class, 'downloadPdf']);
    Route::put('invoices/{invoice}/status', [InvoiceController::class, 'updateStatus']);
    Route::post('/invoices/{invoice}/send', [InvoiceController::class, 'send']);
    Route::post('/invoices/{invoice}/normalize', [InvoiceNormalizationController::class, 'normalize']);
    Route::post('/invoices/{invoice}/credit-note', [InvoiceController::class, 'storeCreditNote']);
    Route::get('/invoices/{invoice}/print-ticket', [ReceiptPrintController::class, 'printTicket']);

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::middleware('superadmin')->prefix('super-admin')->group(function () {
        Route::get('/dashboard', [SuperAdminDashboardController::class, 'index']);
    });

    // ---------- Module Stock & Vente (plan Business uniquement) ----------
    Route::middleware('stock.module')->group(function () {
        Route::apiResource('locations', LocationController::class)->except(['show']);
        Route::apiResource('product-categories', ProductCategoryController::class)->except(['show']);
        Route::apiResource('products', ProductController::class);
        Route::get('products/barcode/{code}', [ProductController::class, 'findByBarcode']);

        Route::post('stock/transfer', [StockController::class, 'transfer']);
        Route::post('stock/in', [StockController::class, 'stockIn']);
        Route::post('stock/out', [StockController::class, 'stockOut']);
        Route::get('stock/movements', [StockController::class, 'movements']);
    });

});
