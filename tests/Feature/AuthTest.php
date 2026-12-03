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

    public function test_register_creates_a_student(): void
    {
        $this->postJson('/api/register', $this->payload())
            ->assertCreated()
            ->assertJsonPath('user.role', 'student')
            ->assertJsonStructure(['access_token']);
    }

    public function test_register_ignores_requested_role(): void
    {
        foreach (['admin', 'instructor'] as $i => $role) {
            $this->postJson('/api/register', $this->payload(['email' => "ana{$i}@example.com", 'role' => $role]))
                ->assertCreated()
                ->assertJsonPath('user.role', 'student');
        }

        $this->assertSame(0, User::whereIn('role', ['admin', 'instructor'])->count());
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
