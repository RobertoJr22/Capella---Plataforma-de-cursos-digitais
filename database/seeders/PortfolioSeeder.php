<?php

namespace Database\Seeders;

use App\Models\Project;
use Illuminate\Database\Seeder;

/**
 * Trabalhos de exemplo para o portfólio (sem fotografias: o site mostra um desenho no lugar da capa).
 * Devem ser substituídos pelos trabalhos reais no painel de administração.
 */
class PortfolioSeeder extends Seeder
{
    public function run(): void
    {
        $projects = [
            [
                'title' => 'Moradia T4 em Talatona',
                'category' => 'residential',
                'location' => 'Talatona, Luanda',
                'year' => 2025,
                'area_m2' => 320,
                'summary' => 'Moradia de dois pisos com pátio interior e sala aberta para o jardim.',
                'description' => "Trabalho de exemplo. Substitua pelas fotografias e pelo texto de um projeto real no painel de administração.\n\nO cliente queria uma casa fresca, com pouca necessidade de ar condicionado. Orientámos a casa para tirar partido da sombra e da ventilação cruzada, e organizámos os quartos à volta de um pátio.",
            ],
            [
                'title' => 'Loja e escritórios na Baixa',
                'category' => 'commercial',
                'location' => 'Ingombota, Luanda',
                'year' => 2024,
                'area_m2' => 540,
                'summary' => 'Reabilitação de um edifício antigo para loja no rés-do-chão e escritórios por cima.',
                'description' => "Trabalho de exemplo. Substitua pelas fotografias e pelo texto de um projeto real no painel de administração.\n\nMantivemos a fachada original e refizemos o interior para ter espaços amplos e fáceis de dividir.",
            ],
            [
                'title' => 'Apartamento T2 em Luanda Sul',
                'category' => 'interior',
                'location' => 'Luanda Sul',
                'year' => 2025,
                'area_m2' => 95,
                'summary' => 'Remodelação interior com cozinha aberta e muita arrumação embutida.',
                'description' => "Trabalho de exemplo. Substitua pelas fotografias e pelo texto de um projeto real no painel de administração.\n\nJuntámos a cozinha à sala, escolhemos materiais claros e desenhámos móveis à medida para aproveitar cada canto.",
            ],
            [
                'title' => 'Plantas para licenciamento de vivenda',
                'category' => 'plans',
                'location' => 'Benfica, Luanda',
                'year' => 2024,
                'area_m2' => 210,
                'summary' => 'Levantamento da casa existente e peças desenhadas para legalização.',
                'description' => "Trabalho de exemplo. Substitua pelas fotografias e pelo texto de um projeto real no painel de administração.\n\nFizemos o levantamento no local e preparámos as plantas, cortes e alçados pedidos pela administração municipal.",
            ],
            [
                'title' => 'Escritório de advogados',
                'category' => 'interior',
                'location' => 'Maianga, Luanda',
                'year' => 2023,
                'area_m2' => 180,
                'summary' => 'Sala de reuniões, gabinetes e receção com uma imagem sóbria e acolhedora.',
                'description' => "Trabalho de exemplo. Substitua pelas fotografias e pelo texto de um projeto real no painel de administração.",
            ],
            [
                'title' => 'Condomínio de quatro moradias',
                'category' => 'residential',
                'location' => 'Camama, Luanda',
                'year' => 2023,
                'area_m2' => 1100,
                'summary' => 'Quatro casas geminadas com garagem, quintal e zona comum.',
                'description' => "Trabalho de exemplo. Substitua pelas fotografias e pelo texto de um projeto real no painel de administração.",
            ],
        ];

        foreach ($projects as $i => $data) {
            Project::firstOrCreate(['title' => $data['title']], $data + ['is_published' => true, 'sort_order' => $i]);
        }
    }
}
