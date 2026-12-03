<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Encomendas (compras de cursos pagos).
     * Fase 1: pagamento por transferência / Multicaixa Express / PayPay com
     * comprovativo enviado pelo estudante e confirmação manual pelo admin.
     */
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference')->nullable()->unique(); // ex.: CAP-000123 (descritivo do pagamento)
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('course_id')->constrained('courses')->restrictOnDelete();
            $table->decimal('amount', 12, 2); // preço no momento da compra
            $table->enum('payment_method', ['bank_transfer', 'multicaixa_express', 'paypay']);
            $table->enum('status', ['awaiting_payment', 'under_review', 'paid', 'rejected', 'canceled'])
                ->default('awaiting_payment');

            $table->string('proof_path')->nullable(); // comprovativo (disco privado)
            $table->timestamp('proof_uploaded_at')->nullable();

            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('rejection_reason', 500)->nullable();
            $table->timestamp('paid_at')->nullable();

            // Fatura oficial emitida fora da plataforma (software certificado AGT)
            $table->string('invoice_number', 100)->nullable();
            $table->string('invoice_path')->nullable();

            $table->timestamps();

            $table->index(['status', 'created_at']);
        });

        Schema::table('enrollments', function (Blueprint $table) {
            $table->foreignId('order_id')->nullable()->after('course_id')
                ->constrained('orders')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('enrollments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('order_id');
        });

        Schema::dropIfExists('orders');
    }
};
