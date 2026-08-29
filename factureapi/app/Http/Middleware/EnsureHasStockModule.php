<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureHasStockModule
{
    public function handle(Request $request, Closure $next): Response
    {
        $organization = $request->user()?->organization;

        if (!$organization || !$organization->hasFeature('stock_management')) {
            return response()->json([
                'success' => false,
                'message' => 'Le module Stock & Vente est réservé au plan Business.',
            ], 403);
        }

        return $next($request);
    }
}
