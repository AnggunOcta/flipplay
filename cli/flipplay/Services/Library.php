<?php

namespace FlipPlay\Services;

use FlipPlay\Models\Media;

class Library
{
    private array $mediaList = [];

    // Menambahkan media ke dalam library
    public function addMedia(Media $media): void
    {
        $this->mediaList[] = $media;
    }

    // Menampilkan daftar media yang tersedia
    public function listAvailableMedia(): void
    {
        foreach ($this->mediaList as $index => $media) {
            $no = $index + 1;
            echo "{$no}. " . $media->getTitle() . PHP_EOL;
        }
    }

    // Mencari media berdasarkan judul
    public function searchByTitle(string $keyword): ?Media
    {
        foreach ($this->mediaList as $media) {
            if (stripos($media->getTitle(), $keyword) !== false) {
                return $media;
            }
        }
        return null;
    }
}