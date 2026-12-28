<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Media extends Model
{
    // Daftar kolom yang boleh diisi lewat API
    protected $fillable = [
        'title',
        'type',
        'genre',
        'release_year',
        'description',
        'thumbnail_path',
    ];

    // Relasi: satu media bisa dimiliki banyak user
    public function users()
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }
}