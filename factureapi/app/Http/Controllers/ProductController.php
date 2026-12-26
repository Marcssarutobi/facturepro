<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductBatch;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function __construct(private readonly StockService $stockService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Product::where('organization_id', $request->user()->organization_id)
            ->with(['category', 'stocks.location']);

        if (!$request->boolean('include_inactive')) {
            $query->where('is_active', true);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            // « like » ignore la casse sur MySQL, pas sur PostgreSQL
            $like = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($query) use ($search, $like) {
                $query->where('name', $like, "%{$search}%")
                    ->orWhere('barcode', $search)
                    ->orWhere('sku', $like, "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        $products = $query->orderBy('name')->paginate(20);
        $this->addSellableQuantities($products->items());

        return response()->json(['success' => true, 'data' => $products]);
    }

    // Stock vendable = stock moins les lots périmés
    private function addSellableQuantities(iterable $products): void
    {
        $products = collect($products);
        $expired = ProductBatch::whereIn('product_id', $products->pluck('id'))
            ->whereDate('expiry_date', '<', now()->toDateString())
            ->selectRaw('product_id, location_id, SUM(quantity) as total')
            ->groupBy('product_id', 'location_id')
            ->get()
            ->keyBy(fn ($row) => "{$row->product_id}:{$row->location_id}");

        foreach ($products as $product) {
            foreach ($product->stocks as $stock) {
                $lost = (int) ($expired["{$product->id}:{$stock->location_id}"]->total ?? 0);
                $stock->setAttribute('sellable', max(0, $stock->quantity - $lost));
            }
        }
    }

    public function findByBarcode(Request $request, string $code): JsonResponse
    {
        $product = Product::where('organization_id', $request->user()->organization_id)
            ->where('barcode', $code)
            ->where('is_active', true)
            ->with(['category', 'stocks.location'])
            ->first();

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Aucun produit ne correspond a ce code-barres.',
            ], 404);
        }

        $this->addSellableQuantities([$product]);

        return response()->json(['success' => true, 'data' => $product]);
    }

    public function store(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization_id;

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'category_id' => [
                'nullable',
                Rule::exists('product_categories', 'id')->where(
                    fn ($query) => $query->where('organization_id', $organizationId)
                ),
            ],
            'barcode' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('products')->where(fn ($query) => $query->where('organization_id', $organizationId)),
            ],
            'sku' => 'nullable|string|max:100',
            'purchase_price' => 'nullable|numeric|min:0',
            'unit_price' => 'required|numeric|min:0',
            'vat_rate' => 'nullable|numeric|min:0|max:1',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
            'tracks_expiry' => 'sometimes|boolean',
            'requires_prescription' => 'sometimes|boolean',
            'initial_stock' => 'nullable|array',
            'initial_stock.*.location_id' => [
                'required_with:initial_stock',
                'distinct',
                Rule::exists('locations', 'id')->where(fn ($query) => $query->where('organization_id', $organizationId)),
            ],
            'initial_stock.*.quantity' => 'required_with:initial_stock|integer|min:0',
            'initial_stock.*.batch_number' => 'nullable|string|max:100',
            'initial_stock.*.expiry_date' => ($request->boolean('tracks_expiry') ? 'required_with:initial_stock' : 'nullable') . '|date|after_or_equal:today',
        ]);

        $product = DB::transaction(function () use ($validated, $request, $organizationId) {
            $product = Product::create([
                ...collect($validated)->except('initial_stock')->all(),
                'organization_id' => $organizationId,
            ]);

            foreach ($validated['initial_stock'] ?? [] as $stock) {
                $quantity = (int) $stock['quantity'];

                if ($quantity < 1) {
                    continue;
                }

                $this->stockService->increase(
                    $organizationId,
                    $product->id,
                    (int) $stock['location_id'],
                    $quantity,
                    $request->user()->id,
                    'Stock initial',
                    null,
                    (!empty($stock['batch_number']) || !empty($stock['expiry_date'])) ? [[
                        'batch_number' => $stock['batch_number'] ?? '',
                        'expiry_date' => $stock['expiry_date'] ?? null,
                        'quantity' => $quantity,
                    ]] : []
                );
            }

            return $product;
        });

        return response()->json(['success' => true, 'data' => $product->load(['category', 'stocks.location'])], 201);
    }

    public function show(Request $request, Product $product): JsonResponse
    {
        $this->authorizeOrganization($request, $product);

        return response()->json(['success' => true, 'data' => $product->load(['category', 'stocks.location'])]);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $this->authorizeOrganization($request, $product);

        $organizationId = $request->user()->organization_id;

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'category_id' => [
                'nullable',
                Rule::exists('product_categories', 'id')->where(fn ($query) => $query->where('organization_id', $organizationId)),
            ],
            'barcode' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('products')->where(fn ($query) => $query->where('organization_id', $organizationId))->ignore($product->id),
            ],
            'sku' => 'nullable|string|max:100',
            'purchase_price' => 'nullable|numeric|min:0',
            'unit_price' => 'sometimes|numeric|min:0',
            'vat_rate' => 'nullable|numeric|min:0|max:1',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
            'tracks_expiry' => 'sometimes|boolean',
            'requires_prescription' => 'sometimes|boolean',
        ]);

        $product->update($validated);

        return response()->json(['success' => true, 'data' => $product->load(['category', 'stocks.location'])]);
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $this->authorizeOrganization($request, $product);

        if ($product->stocks()->where('quantity', '>', 0)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Impossible de supprimer un produit qui contient encore du stock. Faites une sortie de stock ou transferez-le avant suppression.',
            ], 422);
        }

        if ($product->invoiceItems()->exists() || $product->movements()->exists()) {
            $product->update(['is_active' => false]);

            return response()->json([
                'success' => true,
                'message' => 'Produit archive pour conserver l historique des factures et mouvements.',
                'data' => $product->fresh(['category', 'stocks.location']),
            ]);
        }

        $product->delete();

        return response()->json(['success' => true, 'message' => 'Produit supprime']);
    }

    private function authorizeOrganization(Request $request, Product $product): void
    {
        abort_if($product->organization_id !== $request->user()->organization_id, 403, 'Acces refuse');
    }
}
