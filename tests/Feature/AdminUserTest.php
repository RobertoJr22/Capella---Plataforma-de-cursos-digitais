<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_creates_instructor_who_can_log_in(): void
    {
        $this->actingAsRole('admin');

        $this->postJson('/api/admin/users', [
            'name' => 'Rui',
            'email' => 'rui@capella.test',
            'password' => 'segredo123',
            'role' => 'instructor',
        ])->assertCreated()->assertJsonPath('user.role', 'instructor');

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/login', ['email' => 'rui@capella.test', 'password' => 'segredo123'])->assertOk();
    }

    public function test_admin_lists_and_filters_users(): void
    {
        $this->actingAsRole('admin');
        $this->makeUser('instructor');
        $this->makeUser('student');

        $this->getJson('/api/admin/users?role=instructor')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_admin_changes_role_but_not_their_own(): void
    {
        $admin = $this->actingAsRole('admin');
        $student = $this->makeUser('student');

        $this->putJson("/api/admin/users/{$student->id}", ['role' => 'instructor'])->assertOk();
        $this->assertSame('instructor', $student->fresh()->role);

        $this->putJson("/api/admin/users/{$admin->id}", ['role' => 'student'])->assertUnprocessable();
    }

    public function test_non_admins_cannot_manage_users(): void
    {
        $this->actingAsRole('instructor');

        $this->getJson('/api/admin/users')->assertForbidden();
        $this->postJson('/api/admin/users', [])->assertForbidden();
    }
}
