<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ], $overrides);
    }

    public function test_register_defaults_to_student(): void
    {
        $this->postJson('/api/register', $this->payload())
            ->assertCreated()
            ->assertJsonPath('user.role', 'student')
            ->assertJsonStructure(['access_token']);
    }

    public function test_register_as_instructor_is_allowed(): void
    {
        $this->postJson('/api/register', $this->payload(['role' => 'instructor']))
            ->assertCreated()
            ->assertJsonPath('user.role', 'instructor');
    }

    public function test_cannot_self_register_as_admin(): void
    {
        $this->postJson('/api/register', $this->payload(['role' => 'admin']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');

        $this->assertDatabaseMissing('users', ['email' => 'ana@example.com']);
    }

    public function test_login_and_me(): void
    {
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'password123']);

        $token = $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'password123'])
            ->assertOk()
            ->json('access_token');

        $this->withToken($token)->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'ana@example.com');
    }

    public function test_login_with_wrong_password_fails(): void
    {
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'password123']);

        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'errada'])
            ->assertUnauthorized();
    }

    public function test_logout_only_revokes_current_token(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('a')->plainTextToken;
        $user->createToken('b');

        $this->withToken($current)->postJson('/api/logout')->assertOk();

        $this->assertSame(1, $user->tokens()->count());
    }
}
