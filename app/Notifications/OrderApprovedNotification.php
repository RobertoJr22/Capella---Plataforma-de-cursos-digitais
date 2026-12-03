<?php

namespace App\Notifications;

use App\Models\Order;

/** ✅ Estudante: pagamento confirmado, já tem acesso ao curso. */
class OrderApprovedNotification extends AppNotification
{
    public function __construct(private Order $order) {}

    public function type(): string { return 'order_approved'; }

    protected function title(): string { return 'Pagamento confirmado — bom estudo!'; }

    protected function message(): string
    {
        return "O pagamento da encomenda {$this->order->reference} foi confirmado. Já tem acesso ao curso «{$this->order->course->title}».";
    }

    protected function actionUrl(): ?string { return "/learn/{$this->order->course->slug}"; }

    protected function actionText(): string { return 'Começar o curso'; }

    protected function extra(): array
    {
        return ['order_id' => $this->order->id, 'course_id' => $this->order->course_id];
    }
}
