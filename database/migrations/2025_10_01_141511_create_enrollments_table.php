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
            $table->foreignId('student_id')->constrained('users')->onDelete('cascade'); // FK user
            $table->foreignId('course_id')->constrained('courses')->onDelete('restrict'); // FK course
            $table->enum('status', ['pending', 'canceled', 'enrolled', 'completed'])->default('pending');
            $table->timestamps();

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
