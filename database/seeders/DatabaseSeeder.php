<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Dados de desenvolvimento: um utilizador por perfil e alguns cursos de exemplo.
     * O registo público só cria estudantes, por isso o admin e o instrutor vêm daqui.
     * Palavra-passe de todos: "password" (apenas para ambiente local).
     */
    public function run(): void
    {
        $users = [];

        foreach ([
            ['name' => 'Admin Capella', 'email' => 'admin@capella.test', 'role' => 'admin'],
            ['name' => 'Instrutor Capella', 'email' => 'instrutor@capella.test', 'role' => 'instructor'],
            ['name' => 'Estudante Capella', 'email' => 'estudante@capella.test', 'role' => 'student'],
        ] as $user) {
            $users[$user['role']] = User::updateOrCreate(
                ['email' => $user['email']],
                $user + ['password' => Hash::make('password')]
            );
        }

        if (Course::exists()) {
            return; // não duplicar cursos ao correr o seeder outra vez
        }

        $instructor = $users['instructor'];

        $this->course($instructor, [
            'title' => 'Produção Musical do Zero',
            'description' => 'Aprenda a criar, gravar e misturar as suas próprias músicas.',
            'price' => 25000,
            'status' => Course::STATUS_PUBLISHED,
        ], [
            ['title' => 'Boas-vindas e equipamento', 'is_preview' => true],
            ['title' => 'Introdução à DAW'],
            ['title' => 'Gravação de voz'],
            ['title' => 'Mistura básica'],
        ]);

        $this->course($instructor, [
            'title' => 'Introdução ao Design Gráfico',
            'description' => 'Curso gratuito com os fundamentos de cor, tipografia e composição.',
            'price' => 0,
            'status' => Course::STATUS_PUBLISHED,
        ], [
            ['title' => 'O que é design gráfico', 'is_preview' => true],
            ['title' => 'Cor e contraste'],
            ['title' => 'Tipografia'],
        ]);

        $this->course($instructor, [
            'title' => 'Fotografia com Smartphone',
            'description' => 'Rascunho em preparação pelo instrutor.',
            'price' => 0,
            'status' => Course::STATUS_DRAFT,
        ], [
            ['title' => 'Luz natural'],
        ]);
    }

    private function course(User $instructor, array $data, array $lessons): void
    {
        $course = Course::create($data + [
            'instructor_id' => $instructor->id,
            'published_at' => $data['status'] === Course::STATUS_PUBLISHED ? now() : null,
        ]);

        foreach ($lessons as $i => $lesson) {
            $course->lessons()->create($lesson + [
                'description' => 'Conteúdo de exemplo da aula.',
                'order' => $i + 1,
            ]);
        }
    }
}
