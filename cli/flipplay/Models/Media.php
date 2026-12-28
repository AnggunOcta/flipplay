<?php

namespace FlipPlay\Models;

abstract class Media
{
    protected string $title;
    protected string $genre;
    protected int $releaseYear;

    public function __construct(
        string $title,
        string $genre,
        int $releaseYear
    ) {
        $this->title = $title;
        $this->genre = $genre;
        $this->releaseYear = $releaseYear;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    abstract public function getInfo(): string;
}