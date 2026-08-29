<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductStock;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StockController extends Controller
{
    // POST /api/stock/transfer
    // Déplace une quantité d'un produit d'un emplacement vers un autre
    // (ex: du magasin vers la boutique quand celle-ci manque de stock).
    public function transfer(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization_id;

        $validated = $request->validate([
            'product_id' => [
                'required',
                Rule::exists('products', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'from_location_id' => [
                'required', 'different:to_location_id',
                Rule::exists('locations', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'to_location_id' => [
                'required',
                Rule::exists('locations', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'quantity' => 'required|integer|min:1',
            'note' => 'nullable|string|max:255',
        ]);

        $movement = DB::transaction(function () use ($validated, $request) {
            $fromStock = ProductStock::firstOrCreate(
                ['product_id' => $validated['product_id'], 'location_id' => $validated['from_location_id']],
                ['quantity' => 0]
            );

            if ($fromStock->quantity < $validated['quantity']) {
                abort(422, "Stock insuffisant à l'emplacement source ({$fromStock->quantity} disponible).");
            }

            $toStock = ProductStock::firstOrCreate(
                ['product_id' => $validated['product_id'], 'location_id' => $validated['to_location_id']],
                ['quantity' => 0]
            );

            $fromStock->decrement('quantity', $validated['quantity']);
            $toStock->increment('quantity', $validated['quantity']);

            return StockMovement::create([
                'organization_id' => $request->user()->organization_id,
                'product_id' => $validated['product_id'],
                'user_id' => $request->user()->id,
                'type' => 'transfer',
                'from_location_id' => $validated['from_location_id'],
                'to_location_id' => $validated['to_location_id'],
                'quantity' => $validated['quantity'],
                'note' => $validated['note'] ?? null,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Transfert effectué',
            'data' => $movement->load(['product', 'fromLocation', 'toLocation']),
        ], 201);
    }

    // POST /api/stock/in — réapprovisionnement sur un emplacement
    public function stockIn(Request $request): JsonResponse
    {
        return $this->adjust($request, 'stock_in');
    }

    // POST /api/stock/out — perte, casse, ajustement d'inventaire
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
                Rule::exists('products', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'location_id' => [
                'required',
                Rule::exists('locations', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'quantity' => 'required|integer|min:1',
            'note' => 'nullable|string|max:255',
        ]);

        $movement = DB::transaction(function () use ($validated, $request, $type) {
            $stock = ProductStock::firstOrCreate(
                ['product_id' => $validated['product_id'], 'location_id' => $validated['location_id']],
                ['quantity' => 0]
            );

            if ($type === 'stock_out') {
                if ($stock->quantity < $validated['quantity']) {
                    abort(422, "Stock insuffisant à cet emplacement ({$stock->quantity} disponible).");
                }
                $stock->decrement('quantity', $validated['quantity']);
            } else {
                $stock->increment('quantity', $validated['quantity']);
            }

            return StockMovement::create([
                'organization_id' => $request->user()->organization_id,
                'product_id' => $validated['product_id'],
                'user_id' => $request->user()->id,
                'type' => $type,
                'from_location_id' => $type === 'stock_out' ? $validated['location_id'] : null,
                'to_location_id' => $type === 'stock_in' ? $validated['location_id'] : null,
                'quantity' => $validated['quantity'],
                'note' => $validated['note'] ?? null,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => $type === 'stock_in' ? 'Entrée de stock enregistrée' : 'Sortie de stock enregistrée',
            'data' => $movement,
        ], 201);
    }

    // GET /api/stock/movements?product_id=&location_id=&type=
    public function movements(Request $request): JsonResponse
    {
        $query = StockMovement::where('organization_id', $request->user()->organization_id)
            ->with(['product', 'user', 'fromLocation', 'toLocation']);

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->product_id);
        }

        if ($request->filled('location_id')) {
            $query->where(function ($q) use ($request) {
                $q->where('from_location_id', $request->location_id)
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
