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
        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            // restrict: não apagar o histórico de quem comprou ao apagar um utilizador
            $table->foreignId('student_id')->constrained('users')->onDelete('restrict'); // FK user
            $table->foreignId('course_id')->constrained('courses')->onDelete('restrict'); // FK course
            // A matrícula nasce já activa (curso grátis ou pagamento confirmado); o "pendente" vive na encomenda
            $table->enum('status', ['active', 'completed', 'revoked'])->default('active');
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            // order_id é adicionado na migration de orders (tabela criada depois)

            $table->unique(['student_id', 'course_id']); // evitar duplicar matrícula
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enrollments');
    }
};
