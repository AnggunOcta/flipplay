<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    // register method
    public function register(RegisterRequest $request)
    {
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => $request->password,
        ]);

        $user->refresh();

        return response()->json([
            'message' => 'User registered successfully',
            'user' => $user,
        ], 201);
    }

    public function login(LoginRequest $request)
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        $credentials = $request->only('email', 'password');

        if (! $guard->validate($credentials)) {
            return response()->json([
                'message' => 'Email atau password salah',
            ], 401);
        }

        /** @var User $user */
        $user = $guard->getLastAttempted();
        $user->increment('token_version');
        $user->refresh();

        $token = $guard->login($user);

        return response()->json([
            'access_token' => $token,
            'token_type' => 'bearer',
            'user' => $user,
        ]);
    }

    public function me()
    {
        return response()->json([
            'user' => auth('api')->user(),
        ], 200);
    }

    public function logout()
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        /** @var User $user */
        $user = $guard->user();
        $user->increment('token_version');
        $guard->logout();

        return response()->json([
            'message' => 'Successfully logged out',
        ]);
    }
}
