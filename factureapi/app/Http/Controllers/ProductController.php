<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductStock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    // GET /api/products?search=&category_id=&location_id=
    public function index(Request $request): JsonResponse
    {
        $query = Product::where('organization_id', $request->user()->organization_id)
            ->with(['category', 'stocks.location']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('barcode', $search)
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        $products = $query->orderBy('name')->paginate(20);

        return response()->json(['success' => true, 'data' => $products]);
    }

    // GET /api/products/barcode/{code}
    // Utilisé par le scanner (douchette ou caméra) pour retrouver un produit
    // instantanément, aussi bien en création de produit qu'à l'ajout au
    // panier d'une vente.
    public function findByBarcode(Request $request, string $code): JsonResponse
    {
        $product = Product::where('organization_id', $request->user()->organization_id)
            ->where('barcode', $code)
            ->with(['category', 'stocks.location'])
            ->first();

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Aucun produit ne correspond à ce code-barres.',
            ], 404);
        }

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
                    fn ($q) => $q->where('organization_id', $organizationId)
                ),
            ],
            'barcode' => [
                'nullable', 'string', 'max:100',
                Rule::unique('products')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'sku' => 'nullable|string|max:100',
            'purchase_price' => 'nullable|numeric|min:0',
            'unit_price' => 'required|numeric|min:0',
            'vat_rate' => 'nullable|numeric|min:0|max:1',
            'low_stock_threshold' => 'nullable|integer|min:0',
            // Stock initial optionnel, réparti par emplacement à la création
            'initial_stock' => 'nullable|array',
            'initial_stock.*.location_id' => [
                'required_with:initial_stock',
                Rule::exists('locations', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'initial_stock.*.quantity' => 'required_with:initial_stock|integer|min:0',
        ]);

        $product = Product::create([
            ...collect($validated)->except('initial_stock')->all(),
            'organization_id' => $organizationId,
        ]);

        foreach ($validated['initial_stock'] ?? [] as $stock) {
            ProductStock::create([
                'product_id' => $product->id,
                'location_id' => $stock['location_id'],
                'quantity' => $stock['quantity'],
            ]);
        }

        return response()->json(['success' => true, 'data' => $product->load('stocks.location')], 201);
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
                Rule::exists('product_categories', 'id')->where(fn ($q) => $q->where('organization_id', $organizationId)),
            ],
            'barcode' => [
                'nullable', 'string', 'max:100',
                Rule::unique('products')->where(fn ($q) => $q->where('organization_id', $organizationId))->ignore($product->id),
            ],
            'sku' => 'nullable|string|max:100',
            'purchase_price' => 'nullable|numeric|min:0',
            'unit_price' => 'sometimes|numeric|min:0',
            'vat_rate' => 'nullable|numeric|min:0|max:1',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $product->update($validated);

        return response()->json(['success' => true, 'data' => $product->load(['category', 'stocks.location'])]);
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $this->authorizeOrganization($request, $product);

        $product->delete();

        return response()->json(['success' => true, 'message' => 'Produit supprimé']);
    }

    private function authorizeOrganization(Request $request, Product $product): void
    {
        abort_if($product->organization_id !== $request->user()->organization_id, 403, 'Accès refusé');
    }
}
