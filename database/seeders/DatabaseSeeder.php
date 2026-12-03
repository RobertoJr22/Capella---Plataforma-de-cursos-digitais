<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Utilizadores de desenvolvimento, um por perfil.
     * O registo público não permite criar admins, por isso o admin vem daqui.
     * Palavra-passe de todos: "password" (apenas para ambiente local).
     */
    public function run(): void
    {
        $users = [
            ['name' => 'Admin Capella', 'email' => 'admin@capella.test', 'role' => 'admin'],
            ['name' => 'Instrutor Capella', 'email' => 'instrutor@capella.test', 'role' => 'instructor'],
            ['name' => 'Estudante Capella', 'email' => 'estudante@capella.test', 'role' => 'student'],
        ];

        foreach ($users as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                $user + ['password' => Hash::make('password')]
            );
        }
    }
}
