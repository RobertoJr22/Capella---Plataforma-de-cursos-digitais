<?php

namespace App\Notifications;

/** 👤 Qualquer perfil: conta criada pelo admin (ex.: novo instrutor). A palavra-passe nunca vai no email. */
class AccountCreatedNotification extends AppNotification
{
    private const ROLE_LABELS = ['student' => 'estudante', 'instructor' => 'instrutor', 'admin' => 'administrador'];

    public function __construct(private string $role) {}

    public function type(): string { return 'account_created'; }

    protected function title(): string { return 'A sua conta na ' . config('app.name') . ' foi criada'; }

    protected function message(): string
    {
        $label = self::ROLE_LABELS[$this->role] ?? $this->role;

        return "Foi criada uma conta de {$label} para si. Peça a palavra-passe ao administrador e altere-a no primeiro acesso.";
    }

    protected function actionUrl(): ?string { return '/login'; }

    protected function actionText(): string { return 'Entrar'; }
}
