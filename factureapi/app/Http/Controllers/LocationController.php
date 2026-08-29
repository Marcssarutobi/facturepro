<?php

namespace App\Http\Controllers;

use App\Models\Location;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LocationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locations = Location::where('organization_id', $request->user()->organization_id)
            ->withCount('stocks')
            ->orderByDesc('is_default')
            ->orderBy('name')
            ->get();

        return response()->json(['success' => true, 'data' => $locations]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|in:boutique,magasin',
            'address' => 'nullable|string|max:255',
            'is_default' => 'sometimes|boolean',
        ]);

        $organizationId = $request->user()->organization_id;

        // S'il n'existe encore aucun emplacement, le premier créé devient
        // automatiquement celui par défaut.
        $hasNone = !Location::where('organization_id', $organizationId)->exists();
        $isDefault = $hasNone || ($validated['is_default'] ?? false);

        if ($isDefault) {
            Location::where('organization_id', $organizationId)->update(['is_default' => false]);
        }

        $location = Location::create([
            ...$validated,
            'organization_id' => $organizationId,
            'is_default' => $isDefault,
        ]);

        return response()->json(['success' => true, 'data' => $location], 201);
    }

    public function update(Request $request, Location $location): JsonResponse
    {
        $this->authorizeOrganization($request, $location);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'type' => 'sometimes|in:boutique,magasin',
            'address' => 'nullable|string|max:255',
            'is_default' => 'sometimes|boolean',
        ]);

        if ($validated['is_default'] ?? false) {
            Location::where('organization_id', $location->organization_id)->update(['is_default' => false]);
        }

        $location->update($validated);

        return response()->json(['success' => true, 'data' => $location]);
    }

    public function destroy(Request $request, Location $location): JsonResponse
    {
        $this->authorizeOrganization($request, $location);

        if ($location->stocks()->where('quantity', '>', 0)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Impossible de supprimer un emplacement qui contient encore du stock. Transférez ou videz le stock avant suppression.',
            ], 422);
        }

        $location->delete();

        return response()->json(['success' => true, 'message' => 'Emplacement supprimé']);
    }

    private function authorizeOrganization(Request $request, Location $location): void
    {
        abort_if($location->organization_id !== $request->user()->organization_id, 403, 'Accès refusé');
    }
}
