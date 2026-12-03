<?php

namespace App\Notifications;

use App\Models\Order;

/** ❌ Estudante: comprovativo rejeitado (pode enviar outro). */
class OrderRejectedNotification extends AppNotification
{
    public function __construct(private Order $order) {}

    public function type(): string { return 'order_rejected'; }

    protected function title(): string { return "Pagamento não confirmado: {$this->order->reference}"; }

    protected function message(): string
    {
        return "Não foi possível confirmar o pagamento do curso «{$this->order->course->title}». "
            . "Motivo: {$this->order->rejection_reason}. Pode enviar um novo comprovativo.";
    }

    protected function actionUrl(): ?string { return "/orders/{$this->order->id}"; }

    protected function actionText(): string { return 'Enviar novo comprovativo'; }

    protected function extra(): array { return ['order_id' => $this->order->id]; }
}
