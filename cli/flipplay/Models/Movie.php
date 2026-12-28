<?php

namespace FlipPlay\Models;

class Movie extends Media
{
    private int $duration;

    public function __construct(
        string $title,
        string $genre,
        int $releaseYear,
        int $duration
    ) {
        parent::__construct($title, $genre, $releaseYear);
        $this->duration = $duration;
    }

    public function getInfo(): string
    {
        return "Movie  : {$this->title} | Genre: {$this->genre} | Tahun: {$this->releaseYear} | Durasi: {$this->duration} menit";
    }
}