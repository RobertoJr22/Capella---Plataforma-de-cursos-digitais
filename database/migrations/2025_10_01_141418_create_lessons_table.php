<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade'); // FK course
            $table->string('title');
            $table->text('description')->nullable(); // descrição da aula
            $table->string('video_url')->nullable(); // link externo do vídeo (YouTube/Vimeo), opcional
            $table->string('video_path')->nullable(); // vídeo carregado (disco privado)
            $table->string('attachment')->nullable(); // material carregado: PDF, slides etc (disco privado)
            $table->integer('order')->default(1); // ordem da aula
            $table->boolean('is_preview')->default(false); // aula de amostra grátis

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
