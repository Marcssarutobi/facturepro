<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockMovement;
use Illuminate\Validation\ValidationException;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StockController extends Controller
{
    public function __construct(private readonly StockService $stockService)
    {
    }

    public function transfer(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization_id;

        $validated = $request->validate([
            'product_id' => [
                'required',
                Rule::exists('products', 'id')->where(
                    fn ($query) => $query
                        ->where('organization_id', $organizationId)
                        ->where('is_active', true)
                ),
            ],
            'from_location_id' => [
                'required',
                'different:to_location_id',
                Rule::exists('locations', 'id')->where(fn ($query) => $query->where('organization_id', $organizationId)),
            ],
            'to_location_id' => [
                'required',
                Rule::exists('locations', 'id')->where(fn ($query) => $query->where('organization_id', $organizationId)),
            ],
            'quantity' => 'required|integer|min:1',
            'note' => 'nullable|string|max:255',
        ]);

        $movement = DB::transaction(fn () => $this->stockService->transfer(
            $organizationId,
            (int) $validated['product_id'],
            (int) $validated['from_location_id'],
            (int) $validated['to_location_id'],
            (int) $validated['quantity'],
            $request->user()->id,
            $validated['note'] ?? null
        ));

        return response()->json([
            'success' => true,
            'message' => 'Transfert effectue',
            'data' => $movement->load(['product', 'fromLocation', 'toLocation']),
        ], 201);
    }

    public function stockIn(Request $request): JsonResponse
    {
        return $this->adjust($request, 'stock_in');
    }

    public function stockOut(Request $request): JsonResponse
    {
        return $this->adjust($request, 'stock_out');
    }

    private function adjust(Request $request, string $type): JsonResponse
    {
        $organizationId = $request->user()->organization_id;

        $validated = $request->validate([
            'product_id' => [
                'required',
                Rule::exists('products', 'id')->where(
                    fn ($query) => $query
                        ->where('organization_id', $organizationId)
                        ->where('is_active', true)
                ),
            ],
            'location_id' => [
                'required',
                Rule::exists('locations', 'id')->where(fn ($query) => $query->where('organization_id', $organizationId)),
            ],
            'quantity' => 'required|integer|min:1',
            'note' => 'nullable|string|max:255',
            'batch_number' => 'nullable|string|max:100',
            'expiry_date' => 'nullable|date|after_or_equal:today',
        ]);

        if ($type === 'stock_in' && empty($validated['expiry_date'])
            && Product::whereKey($validated['product_id'])->value('tracks_expiry')) {
            throw ValidationException::withMessages(['expiry_date' => 'La date de péremption est obligatoire pour ce produit.']);
        }

        $movement = DB::transaction(function () use ($validated, $request, $type, $organizationId) {
            if ($type === 'stock_out') {
                return $this->stockService->decrease(
                    $organizationId,
                    (int) $validated['product_id'],
                    (int) $validated['location_id'],
                    (int) $validated['quantity'],
                    $request->user()->id,
                    'stock_out',
                    $validated['note'] ?? null
                );
            }

            return $this->stockService->increase(
                $organizationId,
                (int) $validated['product_id'],
                (int) $validated['location_id'],
                (int) $validated['quantity'],
                $request->user()->id,
                $validated['note'] ?? null,
                null,
                (!empty($validated['batch_number']) || !empty($validated['expiry_date'])) ? [[
                    'batch_number' => $validated['batch_number'] ?? '',
                    'expiry_date' => $validated['expiry_date'] ?? null,
                    'quantity' => (int) $validated['quantity'],
                ]] : []
            );
        });

        return response()->json([
            'success' => true,
            'message' => $type === 'stock_in' ? 'Entree de stock enregistree' : 'Sortie de stock enregistree',
            'data' => $movement->load(['product', 'fromLocation', 'toLocation']),
        ], 201);
    }

    // Ruptures proches et lots périmés ou bientôt périmés (90 jours)
    public function alerts(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization_id;

        $lowStock = Product::where('organization_id', $organizationId)
            ->where('is_active', true)
            ->withSum('stocks as total_quantity', 'quantity')
            ->get()
            ->filter(fn ($p) => (int) $p->total_quantity <= $p->low_stock_threshold)
            ->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'quantity' => (int) $p->total_quantity, 'threshold' => $p->low_stock_threshold])
            ->values();

        $expiring = ProductBatch::whereHas('product', fn ($q) => $q->where('organization_id', $organizationId))
            ->where('quantity', '>', 0)
            ->whereNotNull('expiry_date')
            ->whereDate('expiry_date', '<=', now()->addDays(90)->toDateString())
            ->with(['product:id,name', 'location:id,name'])
            ->orderBy('expiry_date')
            ->get();

        return response()->json(['success' => true, 'data' => ['low_stock' => $lowStock, 'expiring' => $expiring]]);
    }

    public function movements(Request $request): JsonResponse
    {
        $query = StockMovement::where('organization_id', $request->user()->organization_id)
            ->with(['product', 'user', 'fromLocation', 'toLocation']);

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->product_id);
        }

        if ($request->filled('location_id')) {
            $query->where(function ($query) use ($request) {
                $query->where('from_location_id', $request->location_id)
                    ->orWhere('to_location_id', $request->location_id);
            });
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        $movements = $query->latest()->paginate(20);

        return response()->json(['success' => true, 'data' => $movements]);
    }
}
