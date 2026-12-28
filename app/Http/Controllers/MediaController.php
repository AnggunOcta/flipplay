<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Throwable;

class MediaController extends Controller
{
    // 1. Ambil semua media + pencarian judul & filter tipe
    public function index(Request $request)
    {
        $query = Media::query();

        if ($request->filled('search')) {
            $query->where('title', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        return MediaResource::collection(
            $query->latest()->paginate(10)
        );
    }

    // 2. Tambah media baru (status 201 Created) + upload thumbnail
    public function store(StoreMediaRequest $request)
    {
        $data = $request->validated();
        $thumbnail = $request->file('thumbnail');
        unset($data['thumbnail']);

        $newThumbnailPath = null;
        if ($thumbnail) {
            $newThumbnailPath = $thumbnail->store('thumbnails', 'public');
            $data['thumbnail_path'] = $newThumbnailPath;
        }

        try {
            $media = Media::create($data);
        } catch (Throwable $e) {
            if ($newThumbnailPath) {
                Storage::disk('public')->delete($newThumbnailPath);
            }
            throw $e;
        }

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    // 3. Lihat detail 1 media + siapa saja user yang mengoleksinya
    public function show(Media $media)
    {
        $media->load('users');
        return new MediaResource($media);
    }

    // 4. Ubah data media + ganti thumbnail bila ada file baru
    public function update(StoreMediaRequest $request, Media $media)
    {
        $data = $request->validated();
        $thumbnail = $request->file('thumbnail');
        unset($data['thumbnail']);

        $oldThumbnailPath = $media->thumbnail_path;
        $newThumbnailPath = null;

        if ($thumbnail) {
            $newThumbnailPath = $thumbnail->store('thumbnails', 'public');
            $data['thumbnail_path'] = $newThumbnailPath;
        }

        try {
            $media->update($data);
        } catch (Throwable $e) {
            if ($newThumbnailPath) {
                Storage::disk('public')->delete($newThumbnailPath);
            }
            throw $e;
        }

        if ($newThumbnailPath && $oldThumbnailPath && $oldThumbnailPath !== $newThumbnailPath) {
            Storage::disk('public')->delete($oldThumbnailPath);
        }

        return new MediaResource($media);
    }

    // 5. Hapus media + file thumbnail terkait
    public function destroy(Media $media)
    {
        $thumbnailPath = $media->thumbnail_path;
        $media->delete();

        if ($thumbnailPath) {
            Storage::disk('public')->delete($thumbnailPath);
        }

        return response()->json(['message' => 'Media berhasil dihapus'], 200);
    }
}
