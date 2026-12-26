<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * role:admin  -> administrateurs de l'organisation.
 * role:stock  -> admin, gérant, magasinier, ou membre sans rôle métier.
 * role:sales  -> admin, gérant, vendeur, ou membre sans rôle métier.
 * Les lectures (GET) restent ouvertes pour stock et sales.
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string $ability)
    {
        $user = $request->user();
        $isAdmin = in_array($user->role, ['admin', 'superAdmin'], true);

        $allowed = match ($ability) {
            'admin' => $isAdmin,
            'stock' => $isAdmin || $request->isMethod('GET') || $user->business_role !== 'vendeur',
            'sales' => $isAdmin || $request->isMethod('GET') || $user->business_role !== 'magasinier',
            default => false,
        };

        if (!$allowed) {
            return response()->json(['success' => false, 'message' => "Votre rôle ne permet pas cette action."], 403);
        }

        return $next($request);
    }
}
