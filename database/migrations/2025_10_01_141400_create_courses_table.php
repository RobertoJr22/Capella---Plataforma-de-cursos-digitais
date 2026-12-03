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
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->foreignId('instructor_id')->constrained('users')->onDelete('restrict'); // FK user
            $table->string('thumbnail')->nullable(); // caminho no disco "public"
            $table->string('slug')->unique(); // usado nos URLs da loja
            $table->decimal('price', 12, 2)->default(0); // em Kz; 0 = curso gratuito (só o admin define)
            // draft = em edição pelo instrutor; in_review = enviado para revisão; published = visível na loja
            $table->enum('status', ['draft', 'in_review', 'published'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
