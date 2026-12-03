<?php

namespace App\Notifications;

use App\Models\Order;

/** 🚫 Estudante: a organização cancelou a sua encomenda. */
class OrderCanceledNotification extends AppNotification
{
    public function __construct(private Order $order) {}

    public function type(): string { return 'order_canceled'; }

    protected function title(): string { return "Encomenda {$this->order->reference} cancelada"; }

    protected function message(): string
    {
        return "A encomenda do curso «{$this->order->course->title}» foi cancelada pela organização. Em caso de dúvida, contacte-nos.";
    }

    protected function actionUrl(): ?string { return "/orders/{$this->order->id}"; }

    protected function extra(): array { return ['order_id' => $this->order->id]; }
}
