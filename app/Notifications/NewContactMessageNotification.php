<?php

namespace App\Notifications;

use App\Models\ContactMessage;

/** ✉️ Admin: novo pedido pelo "Fale connosco". */
class NewContactMessageNotification extends AppNotification
{
    public function __construct(private ContactMessage $contact) {}

    public function type(): string { return 'new_contact_message'; }

    protected function title(): string { return "Novo contacto: {$this->contact->subject_label}"; }

    protected function message(): string
    {
        return "{$this->contact->name} ({$this->contact->email}) escreveu: " . str($this->contact->message)->limit(200);
    }

    protected function mailLines(): array
    {
        return array_filter([
            $this->contact->phone ? "Telefone: {$this->contact->phone}" : null,
            'Responda directamente para o email do cliente.',
        ]);
    }

    protected function actionUrl(): ?string { return "/admin/contacts/{$this->contact->id}"; }

    protected function actionText(): string { return 'Ver pedido'; }

    protected function extra(): array { return ['contact_message_id' => $this->contact->id]; }
}
