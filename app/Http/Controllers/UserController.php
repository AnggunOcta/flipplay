<?php

namespace App\Http\Controllers;

use App\Http\Requests\CollectionMediaRequest;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    private function authorizeOwner(Request $request, User $user)
    {
        if ((int) $request->user()->id !== (int) $user->id) {
            return response()->json([
                'message' => 'Forbidden. You can only access your own collection.',
            ], 403);
        }

        return null;
    }

    // Lihat semua media di koleksi milik seorang user
    public function collection(Request $request, User $user)
    {
        if ($response = $this->authorizeOwner($request, $user)) {
            return $response;
        }

        $user->load('media');

        return new UserResource($user);
    }

    // Custom Action 1: Tambahkan media ke koleksi user
    public function addToCollection(CollectionMediaRequest $request, User $user)
    {
        if ($response = $this->authorizeOwner($request, $user)) {
            return $response;
        }

        $mediaId = $request->validated('media_id');

        // Cegah duplikat: jika sudah ada di koleksi, kirim status 409 Conflict
        if ($user->media()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi pengguna',
            ], 409);
        }

        $user->media()->attach($mediaId);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
        ], 201);
    }

    // Custom Action 2: Hapus media dari koleksi user
    public function removeFromCollection(Request $request, User $user, Media $media)
    {
        if ($response = $this->authorizeOwner($request, $user)) {
            return $response;
        }

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi',
        ], 200);
    }
}
