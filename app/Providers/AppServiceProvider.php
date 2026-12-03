<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Email de "esqueci-me da palavra-passe" em português, com link para a página do frontend React
        ResetPassword::toMailUsing(function (object $notifiable, string $token) {
            $url = rtrim(config('app.frontend_url'), '/')
                . '/reset-password?token=' . $token . '&email=' . urlencode($notifiable->getEmailForPasswordReset());

            $minutes = config('auth.passwords.' . config('auth.defaults.passwords') . '.expire');

            return (new MailMessage)
                ->subject('Redefinir a palavra-passe')
                ->greeting("Olá, {$notifiable->name}!")
                ->line('Recebemos um pedido para redefinir a palavra-passe da sua conta.')
                ->action('Redefinir palavra-passe', $url)
                ->line("Este link expira em {$minutes} minutos.")
                ->line('Se não fez este pedido, ignore este email.')
                ->salutation('Equipa ' . config('app.name'));
        });
    }
}
