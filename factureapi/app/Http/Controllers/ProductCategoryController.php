<?php

namespace App\Http\Controllers;

use App\Models\ProductCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $categories = ProductCategory::where('organization_id', $request->user()->organization_id)
            ->withCount('products')
            ->orderBy('name')
            ->get();

        return response()->json(['success' => true, 'data' => $categories]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:255',
                Rule::unique('product_categories')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
        ]);

        $category = ProductCategory::create([
            ...$validated,
            'organization_id' => $request->user()->organization_id,
        ]);

        return response()->json(['success' => true, 'data' => $category], 201);
    }

    public function update(Request $request, ProductCategory $category): JsonResponse
    {
        abort_if($category->organization_id !== $request->user()->organization_id, 403, 'Accès refusé');

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:255',
                Rule::unique('product_categories')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                )->ignore($category->id),
            ],
        ]);

        $category->update($validated);

        return response()->json(['success' => true, 'data' => $category]);
    }

    public function destroy(Request $request, ProductCategory $category): JsonResponse
    {
        abort_if($category->organization_id !== $request->user()->organization_id, 403, 'Accès refusé');

        $category->delete();

        return response()->json(['success' => true, 'message' => 'Catégorie supprimée']);
    }
}
