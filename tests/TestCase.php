<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Sanctum\Sanctum;

abstract class TestCase extends BaseTestCase
{
    protected function makeUser(string $role = 'student'): User
    {
        return User::factory()->create(['role' => $role]);
    }

    /**
     * Autentica (Sanctum) como o utilizador dado ou como um novo utilizador com o perfil indicado.
     */
    protected function actingAsRole(string|User $roleOrUser = 'student'): User
    {
        $user = $roleOrUser instanceof User ? $roleOrUser : $this->makeUser($roleOrUser);
        Sanctum::actingAs($user);

        return $user;
    }
}
