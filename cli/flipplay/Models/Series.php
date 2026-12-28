<?php

namespace FlipPlay\Models;

class Series extends Media
{
    private int $totalSeasons;

    public function __construct(
        string $title,
        string $genre,
        int $releaseYear,
        int $totalSeasons
    ) {
        parent::__construct($title, $genre, $releaseYear);
        $this->totalSeasons = $totalSeasons;
    }

    public function getInfo(): string
    {
        return "Series : {$this->title} | Genre: {$this->genre} | Tahun: {$this->releaseYear} | Total Season: {$this->totalSeasons}";
    }
}