<?php

namespace App\Notifications;

use App\Models\Order;

/** 🛒 Estudante: encomenda criada, com os dados para pagar. */
class OrderCreatedNotification extends AppNotification
{
    public function __construct(private Order $order) {}

    public function type(): string { return 'order_created'; }

    protected function title(): string { return "Encomenda {$this->order->reference}: instruções de pagamento"; }

    protected function message(): string
    {
        return "Encomenda do curso «{$this->order->course->title}» no valor de " . self::kz($this->order->amount)
            . '. Efectue o pagamento e envie o comprovativo na plataforma.';
    }

    protected function mailLines(): array
    {
        $lines = ["Referência a indicar no descritivo: {$this->order->reference}"];

        foreach (array_filter($this->order->paymentInstructions()['details']) as $key => $value) {
            $lines[] = ucfirst(str_replace('_', ' ', $key)) . ": {$value}";
        }

        return $lines;
    }

    protected function actionUrl(): ?string { return "/orders/{$this->order->id}"; }

    protected function actionText(): string { return 'Enviar comprovativo'; }

    protected function extra(): array { return ['order_id' => $this->order->id]; }
}
