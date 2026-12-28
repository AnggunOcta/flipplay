<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// AUTHENTICATION
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware(['auth:api', 'token.version'])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

// Alias rute /api/me sesuai kebutuhan Modul 5
Route::middleware(['auth:api', 'token.version'])->get('/me', [AuthController::class, 'me']);

// MEDIA PUBLIK (hanya index & show)
Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

// CREATOR STUDIO & ALIAS TULIS MODUL 4 (wajib JWT aktif + role creator)
Route::middleware(['auth:api', 'token.version', 'role:creator'])->group(function () {
    Route::prefix('creator')->name('creator.')->group(function () {
        Route::apiResource('media', MediaController::class)
            ->only(['store', 'update', 'destroy'])
            ->parameters(['media' => 'media']);
    });

    // Alias URL tulis lama Modul 4 agar klien lama tetap kompatibel dengan Bearer creator
    Route::post('/media', [MediaController::class, 'store'])->name('media.store');
    Route::match(['put', 'patch'], '/media/{media}', [MediaController::class, 'update'])->name('media.update');
    Route::delete('/media/{media}', [MediaController::class, 'destroy'])->name('media.destroy');
});

// USER COLLECTION (wajib JWT aktif + pemilik koleksi)
Route::middleware(['auth:api', 'token.version'])->group(function () {
    Route::get('/users/{user}/collection', [UserController::class, 'collection']);
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);
});
