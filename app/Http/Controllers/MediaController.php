<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;

class MediaController extends Controller
{
    // 1. Ambil semua media + fitur cari judul (?search=...)
    public function index(Request $request)
    {
        $query = Media::query();

        if ($request->filled('search')) {
            $query->where('title', 'like', '%' . $request->search . '%');
        }

        return MediaResource::collection($query->paginate(10));
    }

    // 2. Tambah media baru (status 201 Created)
    public function store(StoreMediaRequest $request)
    {
        $media = Media::create($request->validated());
        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    // 3. Lihat detail 1 media + siapa saja user yang mengoleksinya
    public function show(Media $media)
    {
        $media->load('users');
        return new MediaResource($media);
    }

    // 4. Ubah data media
    public function update(StoreMediaRequest $request, Media $media)
    {
        $media->update($request->validated());
        return new MediaResource($media);
    }

    // 5. Hapus media
    public function destroy(Media $media)
    {
        $media->delete();
        return response()->json(['message' => 'Media berhasil dihapus'], 200);
    }
}