<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

// PostgreSQL distingue les majuscules (pas MySQL) : on enregistre et compare
// toujours les e-mails en minuscules.
class LowercaseEmail
{
    public function handle(Request $request, Closure $next)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => mb_strtolower(trim($request->input('email')))]);
        }

        return $next($request);
    }
}
