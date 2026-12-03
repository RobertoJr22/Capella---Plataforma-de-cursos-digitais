<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Base de todas as notificações da Capella.
 *
 * Cada notificação vai para o sininho (canal "database") e, quando $mail = true, também por email.
 * Os dados guardados têm sempre o mesmo formato, para o frontend os mostrar de forma genérica:
 *   { type, title, message, action_url, ...ids extra }
 * action_url é um caminho do frontend React (ex.: /orders/5); nos emails é prefixado com FRONTEND_URL.
 */
abstract class AppNotification extends Notification
{
    /** Enviar também por email? */
    protected bool $mail = true;

    /** Identificador curto, ex.: "question_answered" */
    abstract public function type(): string;

    abstract protected function title(): string;

    abstract protected function message(): string;

    /** Caminho no frontend para onde a notificação leva */
    abstract protected function actionUrl(): ?string;

    /** IDs extra úteis ao frontend */
    protected function extra(): array
    {
        return [];
    }

    /** Linhas adicionais só no email */
    protected function mailLines(): array
    {
        return [];
    }

    protected function actionText(): string
    {
        return 'Abrir na plataforma';
    }

    public function via(object $notifiable): array
    {
        return $this->mail ? ['database', 'mail'] : ['database'];
    }

    public function databaseType(object $notifiable): string
    {
        return $this->type();
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => $this->type(),
            'title' => $this->title(),
            'message' => $this->message(),
            'action_url' => $this->actionUrl(),
        ] + $this->extra();
    }

    public function toMail(object $notifiable): MailMessage
    {
        $mail = (new MailMessage)
            ->subject($this->title())
            ->greeting("Olá, {$notifiable->name}!")
            ->line($this->message());

        foreach ($this->mailLines() as $line) {
            $mail->line($line);
        }

        if ($url = $this->actionUrl()) {
            $mail->action($this->actionText(), rtrim(config('app.frontend_url'), '/') . $url);
        }

        return $mail->salutation('Equipa ' . config('app.name'));
    }

    /** Formata valores em Kz: 25000 → "25 000,00 Kz" */
    protected static function kz($amount): string
    {
        return number_format((float) $amount, 2, ',', ' ') . ' Kz';
    }
}
