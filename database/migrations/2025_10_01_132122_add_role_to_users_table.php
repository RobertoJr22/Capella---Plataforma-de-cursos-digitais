<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // adiciona enum role com default 'student'
            // se preferires usar string em vez de enum, troca por ->string('role')->default('student')
            $table->enum('role', ['student', 'instructor', 'admin'])
                  ->default('student')
                  ->after('password');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }
};

