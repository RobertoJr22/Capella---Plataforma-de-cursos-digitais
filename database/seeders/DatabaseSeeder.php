<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Vídeos de demonstração (licenças livres) só para testar o leitor em ambiente local.
     * Em produção, os instrutores carregam os seus próprios vídeos.
     */
    private const DEMO_VIDEOS = [
        'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4',
    ];

    /**
     * Dados de desenvolvimento: um utilizador por perfil e cursos de exemplo de arquitetura.
     * O registo público só cria estudantes, por isso o admin e o instrutor vêm daqui.
     * Palavra-passe de todos: "123456" (apenas para ambiente local e demonstração).
     */
    public function run(): void
    {
        // Contas de teste com palavra-passe fraca nunca podem ir para o servidor real
        if (app()->isProduction()) {
            $this->command?->warn('Em produção não se criam contas nem cursos de teste. Crie o admin com: php artisan tinker');
            $this->call(PortfolioSeeder::class);

            return;
        }

        $users = [];

        foreach ([
            ['name' => 'Admin KAPELLA', 'email' => 'admin@capella.test', 'role' => 'admin'],
            ['name' => 'Arq. Instrutor KAPELLA', 'email' => 'instrutor@capella.test', 'role' => 'instructor'],
            ['name' => 'Estudante KAPELLA', 'email' => 'estudante@capella.test', 'role' => 'student'],
        ] as $user) {
            $users[$user['role']] = User::updateOrCreate(
                ['email' => $user['email']],
                $user + ['password' => Hash::make('123456')]
            );
        }

        $this->call(PortfolioSeeder::class);

        if (Course::exists()) {
            return; // não duplicar cursos ao correr o seeder outra vez
        }

        $instructor = $users['instructor'];

        $this->course($instructor, [
            'title' => 'Desenho Técnico de Arquitetura',
            'description' => "Aprenda a ler e a desenhar plantas, cortes e alçados com rigor.\n\nUm curso prático para quem está a começar: normas, escalas, cotagem e representação, com exercícios em cada aula.",
            'price' => 0,
            'status' => Course::STATUS_PUBLISHED,
        ], [
            ['title' => 'Boas-vindas: o que vai aprender', 'is_preview' => true],
            ['title' => 'Escalas e instrumentos de desenho'],
            ['title' => 'Plantas: paredes, vãos e cotagem'],
            ['title' => 'Cortes e alçados'],
        ]);

        $this->course($instructor, [
            'title' => 'AutoCAD para Arquitetura',
            'description' => "Do primeiro comando à planta completa de uma moradia.\n\nConfiguração de layers, blocos, cotas, layouts e impressão à escala, sempre aplicados a um projeto real.",
            'price' => 45000,
            'status' => Course::STATUS_PUBLISHED,
        ], [
            ['title' => 'Apresentação e área de trabalho', 'is_preview' => true],
            ['title' => 'Comandos de desenho e edição'],
            ['title' => 'Layers, blocos e cotas'],
            ['title' => 'Planta de uma moradia T3'],
            ['title' => 'Layouts e impressão à escala'],
        ]);

        $this->course($instructor, [
            'title' => 'Projeto de Moradia: do Conceito ao Licenciamento',
            'description' => "Acompanhe o desenvolvimento completo de uma moradia unifamiliar.\n\nPrograma, implantação, estudo prévio, anteprojeto e as peças desenhadas necessárias para o licenciamento.",
            'price' => 75000,
            'status' => Course::STATUS_PUBLISHED,
        ], [
            ['title' => 'Programa e análise do terreno', 'is_preview' => true],
            ['title' => 'Implantação e orientação solar'],
            ['title' => 'Estudo prévio'],
            ['title' => 'Anteprojeto'],
            ['title' => 'Peças para licenciamento'],
        ]);

        $this->course($instructor, [
            'title' => 'Design de Interiores Residencial',
            'description' => 'Rascunho em preparação pelo instrutor.',
            'price' => 50000,
            'status' => Course::STATUS_DRAFT,
        ], [
            ['title' => 'Layout e circulação'],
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
                'description' => 'Conteúdo de exemplo da aula. Veja o vídeo e coloque as suas dúvidas no separador "Dúvidas".',
                'video_url' => self::DEMO_VIDEOS[$i % count(self::DEMO_VIDEOS)],
                'order' => $i + 1,
            ]);
        }
    }
}
