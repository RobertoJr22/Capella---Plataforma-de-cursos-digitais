<?php

namespace App\Notifications;

use App\Models\Order;

/** 🧾 Estudante: fatura disponível. */
class InvoiceAvailableNotification extends AppNotification
{
    public function __construct(private Order $order) {}

    public function type(): string { return 'invoice_available'; }

    protected function title(): string { return "Fatura {$this->order->invoice_number} disponível"; }

    protected function message(): string
    {
        return "A fatura da encomenda {$this->order->reference} (curso «{$this->order->course->title}») já está disponível.";
    }

    protected function actionUrl(): ?string { return "/orders/{$this->order->id}"; }

    protected function actionText(): string { return 'Ver fatura'; }

    protected function extra(): array { return ['order_id' => $this->order->id]; }
}
