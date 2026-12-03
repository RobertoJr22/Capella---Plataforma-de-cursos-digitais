<?php

namespace App\Notifications;

use App\Models\Order;

/** Admin: o estudante enviou o comprovativo e o pagamento está por confirmar. */
class PaymentProofUploadedNotification extends AppNotification
{
    public function __construct(private Order $order) {}

    public function type(): string { return 'payment_proof_uploaded'; }

    protected function title(): string { return "Pagamento por confirmar: {$this->order->reference}"; }

    protected function message(): string
    {
        return "{$this->order->user->name} enviou o comprovativo de " . self::kz($this->order->amount)
            . " para o curso «{$this->order->course->title}».";
    }

    protected function actionUrl(): ?string { return "/admin/orders/{$this->order->id}"; }

    protected function actionText(): string { return 'Rever pagamento'; }

    protected function extra(): array { return ['order_id' => $this->order->id]; }
}
