<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPOpenSourceSaver\JWTAuth\JWT;
use Tests\TestCase;

class FlipPlayDemoFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_demo_modul_6_api_flow_with_upload_cors_and_roles(): void
    {
        Storage::fake('public');

        // 1. Registrasi umum selalu menghasilkan role user meskipun payload mengirim role creator
        $this->postJson('/api/auth/register', [
            'name' => 'Mahasiswa Demo',
            'email' => 'mahasiswa@flipplay.com',
            'password' => 'Password123!',
            'role' => 'creator',
        ])
            ->assertCreated()
            ->assertJsonPath('user.role', 'user');

        // 2. Tamu ditolak (401) pada rute protected termasuk alias tulis Modul 4
        $this->getJson('/api/me')->assertUnauthorized();
        $this->postJson('/api/creator/media', [])->assertUnauthorized();
        $this->postJson('/api/media', [])->assertUnauthorized();

        // 3. Login sebagai user & verifikasi /api/me + /api/auth/me
        $userLogin = $this->postJson('/api/auth/login', [
            'email' => 'mahasiswa@flipplay.com',
            'password' => 'Password123!',
        ])->assertOk();

        $userToken = $userLogin->json('access_token');
        $userId = $userLogin->json('user.id');
        $this->assertNotEmpty($userToken);
        $this->assertSame('user', $userLogin->json('user.role'));

        $this->resetJwtGuard();
        $this->withToken($userToken)->getJson('/api/me')->assertOk()->assertJsonPath('user.id', $userId);
        $this->resetJwtGuard();
        $this->withToken($userToken)->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.id', $userId);

        // 4. Role user ditolak (403) pada Creator Studio & alias tulis Modul 4
        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->postJson('/api/creator/media', [
                'title' => 'Blocked Content',
                'type' => 'movie',
                'genre' => 'Drama',
            ])
            ->assertForbidden();

        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->postJson('/api/media', [
                'title' => 'Blocked Legacy Alias',
                'type' => 'movie',
                'genre' => 'Drama',
            ])
            ->assertForbidden();

        // 5. Seeder menyediakan akun demo user & creator tanpa menimpa akun existing
        $this->seed(DatabaseSeeder::class);

        $creatorLogin = $this->postJson('/api/auth/login', [
            'email' => 'creator@flipplay.com',
            'password' => 'Creator123!',
        ])->assertOk();

        $creatorToken = $creatorLogin->json('access_token');
        $creatorId = $creatorLogin->json('user.id');
        $this->assertSame('creator', $creatorLogin->json('user.role'));

        // User tidak bisa mengakses koleksi milik creator (403)
        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->getJson("/api/users/{$creatorId}/collection")
            ->assertForbidden();

        // 6. Validasi 422 per field (kosong, format salah, ukuran berlebih)
        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->postJson('/api/creator/media', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'type', 'genre']);

        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->withHeader('Accept', 'application/json')
            ->post('/api/creator/media', [
                'title' => 'Invalid File Test',
                'type' => 'movie',
                'genre' => 'Drama',
                'thumbnail' => UploadedFile::fake()->create('malware.pdf', 100, 'application/pdf'),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['thumbnail']);

        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->withHeader('Accept', 'application/json')
            ->post('/api/creator/media', [
                'title' => 'Oversize File Test',
                'type' => 'movie',
                'genre' => 'Drama',
                'thumbnail' => UploadedFile::fake()->image('huge.jpg')->size(2500),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['thumbnail']);

        // 7. Creator menambahkan konten + upload cover via FormData
        $this->resetJwtGuard();
        $cover = UploadedFile::fake()->image('interstellar.jpg', 640, 360);

        $createResponse = $this->withToken($creatorToken)
            ->withHeader('Accept', 'application/json')
            ->post('/api/creator/media', [
                'title' => 'Interstellar',
                'type' => 'movie',
                'genre' => 'Sci-Fi',
                'release_year' => 2014,
                'description' => 'Eksplorasi antariksa.',
                'thumbnail' => $cover,
            ])
            ->assertCreated();

        $mediaId = $createResponse->json('data.id');
        $thumbnailUrl = $createResponse->json('data.thumbnail_url');

        $this->assertNotNull($thumbnailUrl);
        $this->assertStringContainsString('/storage/thumbnails/', $thumbnailUrl);

        $createdMedia = Media::findOrFail($mediaId);
        Storage::disk('public')->assertExists($createdMedia->thumbnail_path);

        // Judul duplikat ditolak 422
        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->postJson('/api/creator/media', [
                'title' => 'Interstellar',
                'type' => 'movie',
                'genre' => 'Sci-Fi',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);

        // 8. Katalog publik, pencarian, filter tipe, detail, dan koleksi user
        $listResponse = $this->withHeader('Origin', 'http://127.0.0.1:8000')
            ->getJson('/api/media?search=Interstellar&type=movie')
            ->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:8000')
            ->assertJsonPath('data.0.title', 'Interstellar');

        $this->assertSame($thumbnailUrl, $listResponse->json('data.0.thumbnail_url'));

        // Tambah ke koleksi user (201), duplikat (409), lihat (200), hapus (200), hapus lagi (404)
        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->postJson("/api/users/{$userId}/collection", ['media_id' => $mediaId])
            ->assertCreated();

        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->postJson("/api/users/{$userId}/collection", ['media_id' => $mediaId])
            ->assertStatus(409);

        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->getJson("/api/users/{$userId}/collection")
            ->assertOk()
            ->assertJsonPath('data.collection.0.id', $mediaId);

        $this->getJson("/api/media/{$mediaId}")
            ->assertOk()
            ->assertJsonPath('data.collected_by.0.id', $userId);

        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->deleteJson("/api/users/{$userId}/collection/{$mediaId}")
            ->assertOk();

        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->deleteJson("/api/users/{$userId}/collection/{$mediaId}")
            ->assertNotFound();

        // 9. PUT dan PATCH menjaga keunikan judul diri sendiri & cover lama tetap ada bila tidak upload file baru
        $this->resetJwtGuard();
        $oldPath = $createdMedia->thumbnail_path;

        $this->withToken($creatorToken)
            ->putJson("/api/creator/media/{$mediaId}", [
                'title' => 'Interstellar',
                'type' => 'movie',
                'genre' => 'Sci-Fi Adventure',
                'release_year' => 2014,
            ])
            ->assertOk()
            ->assertJsonPath('data.genre', 'Sci-Fi Adventure');

        Storage::disk('public')->assertExists($oldPath);

        // Update dengan _method=PATCH dan file cover baru mengganti cover lama
        $this->resetJwtGuard();
        $newCover = UploadedFile::fake()->image('interstellar-new.png', 640, 360);

        $this->withToken($creatorToken)
            ->withHeader('Accept', 'application/json')
            ->post("/api/creator/media/{$mediaId}", [
                '_method' => 'PATCH',
                'title' => 'Interstellar Remastered',
                'type' => 'movie',
                'genre' => 'Sci-Fi',
                'release_year' => 2024,
                'thumbnail' => $newCover,
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Interstellar Remastered');

        $createdMedia->refresh();
        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($createdMedia->thumbnail_path);

        // 10. Alias tulis Modul 4 (POST/PATCH/DELETE /api/media) berfungsi dengan Bearer creator
        $this->resetJwtGuard();
        $aliasCreate = $this->withToken($creatorToken)
            ->postJson('/api/media', [
                'title' => 'Alias Media',
                'type' => 'series',
                'genre' => 'Drama',
            ])
            ->assertCreated();
        $aliasId = $aliasCreate->json('data.id');

        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->patchJson("/api/media/{$aliasId}", ['title' => 'Alias Media Updated'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Alias Media Updated');

        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->deleteJson("/api/media/{$aliasId}")
            ->assertOk();

        // 11. Creator menghapus konten & file thumbnail ikut terhapus
        $this->resetJwtGuard();
        $pathToDelete = $createdMedia->thumbnail_path;
        $this->withToken($creatorToken)
            ->deleteJson("/api/creator/media/{$mediaId}")
            ->assertOk();

        $this->assertDatabaseMissing('media', ['id' => $mediaId]);
        Storage::disk('public')->assertMissing($pathToDelete);

        // 12. Logout menginvalidasi token sehingga /api/me & /api/auth/me ditolak (401)
        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->postJson('/api/auth/logout')
            ->assertOk();

        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->getJson('/api/me')
            ->assertUnauthorized();

        $this->resetJwtGuard();
        $this->withToken($creatorToken)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_demo_seeders_do_not_overwrite_existing_user_role_or_password(): void
    {
        $existing = User::factory()->create([
            'name' => 'Existing Creator',
            'email' => 'creator@flipplay.com',
            'password' => 'CustomPass123!',
        ]);
        $existing->forceFill(['role' => 'user'])->save();

        $this->seed(DatabaseSeeder::class);

        $existing->refresh();
        $this->assertSame('user', $existing->role);
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('CustomPass123!', $existing->password));
        $this->assertNotNull(User::where('email', 'user@flipplay.com')->first());
        $this->assertNotNull(User::where('email', 'test@example.com')->first());
    }

    private function resetJwtGuard(): void
    {
        $this->app['auth']->forgetGuards();
        $this->app->make(JWT::class)->unsetToken();
    }
}
