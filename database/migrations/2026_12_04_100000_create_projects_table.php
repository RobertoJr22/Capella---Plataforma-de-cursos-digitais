<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Portfólio: trabalhos do atelier (projetos, interiores, plantas) com galeria de imagens.
     */
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            // residential, commercial, interior, plans (ver Project::CATEGORIES)
            $table->string('category', 30);
            $table->string('location')->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->unsignedInteger('area_m2')->nullable();
            $table->string('summary', 300)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_published')->default(false);
            $table->integer('sort_order')->default(0); // menor aparece primeiro
            $table->timestamps();

            $table->index(['is_published', 'sort_order']);
        });

        Schema::create('project_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->string('caption')->nullable();
            $table->integer('sort_order')->default(0); // a primeira é a capa
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_images');
        Schema::dropIfExists('projects');
    }
};
