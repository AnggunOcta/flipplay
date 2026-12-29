<?php

namespace FlipPlay\Models;

class User
{
    private string $name;
    private array $collection = [];

    public function __construct(string $name)
    {
        $this->name = $name;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function addToCollection(Media $media): void
    {
        $this->collection[] = $media;
    }

    public function showCollection(): void
    {
        if (empty($this->collection)) {
            echo "Koleksi pengguna masih kosong." . PHP_EOL;
            return;
        }

        foreach ($this->collection as $index => $media) {
            $no = $index + 1;
            echo "{$no}. " . $media->getInfo() . PHP_EOL;
        }
    }
}