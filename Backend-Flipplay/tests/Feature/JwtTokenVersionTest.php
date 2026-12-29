<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPOpenSourceSaver\JWTAuth\JWT;
use Tests\TestCase;

class JwtTokenVersionTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_new_login_invalidates_the_previous_token_and_preserves_collection_access(): void
    {
        $user = User::factory()->create();
        $media = Media::create([
            'title' => 'Test media',
            'type' => 'movie',
            'genre' => 'drama',
            'release_year' => 2026,
        ]);
        $credentials = [
            'email' => $user->email,
            'password' => 'password',
        ];

        $tokenA = $this->postJson('/api/auth/login', $credentials)
            ->assertOk()
            ->json('access_token');

        $tokenB = $this->postJson('/api/auth/login', $credentials)
            ->assertOk()
            ->json('access_token');

        $this->resetJwtGuard();
        $this->withToken($tokenA)->getJson('/api/me')->assertUnauthorized();
        $this->resetJwtGuard();
        $this->withToken($tokenA)->getJson('/api/auth/me')->assertUnauthorized();
        $this->resetJwtGuard();
        $this->withToken($tokenB)->getJson('/api/me')->assertOk();
        $this->resetJwtGuard();
        $this->withToken($tokenB)->getJson('/api/auth/me')->assertOk();
        $this->resetJwtGuard();
        $this->withToken($tokenB)
            ->getJson("/api/users/{$user->id}/collection")
            ->assertOk();

        $this->resetJwtGuard();
        $this->withToken($tokenB)
            ->postJson('/api/auth/logout')
            ->assertOk();

        $this->resetJwtGuard();
        $this->withToken($tokenB)->getJson('/api/me')->assertUnauthorized();
        $this->resetJwtGuard();
        $this->withToken($tokenB)->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson("/api/media/{$media->id}")->assertOk();
    }

    public function test_creator_routes_require_the_creator_role_and_active_token(): void
    {
        $user = User::factory()->create();
        $creator = User::factory()->create();
        $creator->forceFill(['role' => 'creator'])->save();
        $media = Media::create([
            'title' => 'Creator media',
            'type' => 'movie',
            'genre' => 'drama',
            'release_year' => 2026,
        ]);

        $userToken = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('access_token');

        $this->resetJwtGuard();
        $this->withToken($userToken)
            ->postJson('/api/creator/media')
            ->assertForbidden();

        $creatorCredentials = [
            'email' => $creator->email,
            'password' => 'password',
        ];
        $creatorTokenA = $this->postJson('/api/auth/login', $creatorCredentials)
            ->assertOk()
            ->json('access_token');
        $creatorTokenB = $this->postJson('/api/auth/login', $creatorCredentials)
            ->assertOk()
            ->json('access_token');

        $this->resetJwtGuard();
        $this->withToken($creatorTokenA)
            ->postJson('/api/creator/media')
            ->assertUnauthorized();

        $this->resetJwtGuard();
        $this->withToken($creatorTokenB)
            ->postJson('/api/creator/media')
            ->assertUnprocessable();

        $this->resetJwtGuard();
        $this->withToken($creatorTokenB)
            ->patchJson("/api/creator/media/{$media->id}", ['title' => 'Updated creator media'])
            ->assertOk();
        $this->assertDatabaseHas('media', [
            'id' => $media->id,
            'title' => 'Updated creator media',
        ]);

        $this->getJson('/api/media')->assertOk();
    }

    private function resetJwtGuard(): void
    {
        $this->app['auth']->forgetGuards();
        $this->app->make(JWT::class)->unsetToken();
    }
}
