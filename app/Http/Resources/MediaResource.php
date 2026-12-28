<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'type' => $this->type,
            'genre' => $this->genre,
            'release_year' => $this->release_year,
            'description' => $this->description,
            // Hanya tampil jika Controller memanggil ->load('users')
            'collected_by' => UserResource::collection($this->whenLoaded('users')),
            'thumbnail_url' => $this->thumbnail_path
                ? url('/storage/'.ltrim($this->thumbnail_path, '/'))
                : null,
        ];
    }
}
