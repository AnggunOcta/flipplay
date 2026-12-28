<?php

require_once __DIR__ . '/Models/Media.php';
require_once __DIR__ . '/Models/Movie.php';
require_once __DIR__ . '/Models/Series.php';
require_once __DIR__ . '/Models/User.php';
require_once __DIR__ . '/Services/Library.php';

use FlipPlay\Models\Movie;
use FlipPlay\Models\Series;
use FlipPlay\Models\User;
use FlipPlay\Services\Library;

echo "==========================================" . PHP_EOL;
echo "         SIMULASI FLIPPLAY LIBRARY        " . PHP_EOL;
echo "==========================================" . PHP_EOL;

$namaUser = readline("Masukkan nama pengguna: ");
$user = new User($namaUser);
$library = new Library();

// Menambahkan media ke dalam library
echo PHP_EOL . "[1] Menambahkan media ke dalam library..." . PHP_EOL;

$movie1 = new Movie("Laskar Pelangi", "Drama", 2008, 120);
$movie2 = new Movie("Suzume", "Anime Fantasy", 2022, 122);
$series1 = new Series("Doraemon", "Animation", 2020, 10);
$series2 = new Series("Solo Leveling", "Action Anime", 2024, 2);

$library->addMedia($movie1);
$library->addMedia($movie2);
$library->addMedia($series1);
$library->addMedia($series2);

$tambahBaru = readline("Apakah ingin menambahkan Movie baru ke library? (y/n): ");
if (strtolower($tambahBaru) === 'y') {
    $judulBaru = readline(" - Judul Movie       : ");
    $genreBaru = readline(" - Genre             : ");
    $tahunBaru = (int) readline(" - Tahun Rilis       : ");
    $durasiBaru = (int) readline(" - Durasi (menit)    : ");

    $movieBaru = new Movie($judulBaru, $genreBaru, $tahunBaru, $durasiBaru);
    $library->addMedia($movieBaru);
    echo "-> Berhasil menambahkan '{$judulBaru}' ke library!" . PHP_EOL;
}

// Menampilkan daftar media yang tersedia
echo PHP_EOL . "[2] Daftar Media yang Tersedia di FlipPlay:" . PHP_EOL;
$library->listAvailableMedia();

// Mencari media berdasarkan judul & Menampilkan detailnya
echo PHP_EOL . "[3] Pencarian Media Berdasarkan Judul" . PHP_EOL;
$keyword = readline("Ketik judul media yang ingin dicari: ");

$foundMedia = $library->searchByTitle($keyword);

echo PHP_EOL . "[4] Informasi Detail Media:" . PHP_EOL;
if ($foundMedia !== null) {
    echo "-> " . $foundMedia->getInfo() . PHP_EOL;

    $simpan = readline("Tambahkan '{$foundMedia->getTitle()}' ke koleksi milikmu? (y/n): ");
    if (strtolower($simpan) === 'y') {
        $user->addToCollection($foundMedia);
        echo "-> Berhasil disimpan ke koleksi {$user->getName()}!" . PHP_EOL;
    }
} else {
    echo "-> Media dengan judul '{$keyword}' tidak ditemukan." . PHP_EOL;
}

//  Menampilkan koleksi media milik pengguna
echo PHP_EOL . "[5] Koleksi Media Milik Pengguna ({$user->getName()}):" . PHP_EOL;
$user->showCollection();

echo PHP_EOL . "==========================================" . PHP_EOL;
echo "             SIMULASI SELESAI             " . PHP_EOL;
echo "==========================================" . PHP_EOL;