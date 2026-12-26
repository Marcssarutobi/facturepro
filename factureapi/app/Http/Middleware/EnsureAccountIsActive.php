<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

// Un jeton émis avant une suspension ne doit plus donner accès à rien.
class EnsureAccountIsActive
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        $suspended = $user->status !== 'actif'
            || (!$user->isSuperAdmin() && !$user->organization?->is_active);

        if ($suspended) {
            return response()->json(['success' => false, 'message' => 'Votre compte est suspendu ou inactif.'], 401);
        }

        return $next($request);
    }
}
