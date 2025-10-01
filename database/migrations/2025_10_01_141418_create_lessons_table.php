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
            $table->string('video_url')->nullable(); // link do vídeo
            $table->string('attachment')->nullable(); // PDF, slides etc
            $table->integer('order')->default(1); // ordem da aula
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
