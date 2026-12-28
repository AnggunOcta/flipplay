<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;
use Symfony\Component\HttpFoundation\Response;

class CheckTokenVersion
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        $user = $guard->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $tokenVersion = $guard->payload()->get('token_version');

        if (
            $tokenVersion === null ||
            (int) $tokenVersion !== (int) $user->token_version
        ) {
            return response()->json([
                'message' => 'Token sudah tidak berlaku.',
            ], 401);
        }

        return $next($request);
    }
}
