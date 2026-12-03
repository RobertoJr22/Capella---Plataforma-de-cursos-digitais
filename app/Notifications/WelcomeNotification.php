<?php

namespace App\Notifications;

/** 👋 Estudante: conta criada pelo registo público. */
class WelcomeNotification extends AppNotification
{
    public function type(): string { return 'welcome'; }

    protected function title(): string { return 'Bem-vindo(a) à ' . config('app.name') . '!'; }

    protected function message(): string
    {
        return 'A sua conta foi criada. Explore o catálogo e comece a aprender.';
    }

    protected function actionUrl(): ?string { return '/courses'; }

    protected function actionText(): string { return 'Ver cursos'; }
}
