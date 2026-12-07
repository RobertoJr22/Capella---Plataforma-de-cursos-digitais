<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Cabeçalhos de segurança em todas as respostas da API:
 * - o navegador não "adivinha" o tipo dos ficheiros (um comprovativo não pode correr como página);
 * - as respostas não podem ser abertas dentro de páginas de outros sites;
 * - em HTTPS, o navegador passa a usar sempre HTTPS (HSTS).
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $headers = $response->headers;
        $headers->set('X-Content-Type-Options', 'nosniff');
        $headers->set('X-Frame-Options', 'DENY');
        $headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
        $headers->set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; sandbox");
        $headers->remove('X-Powered-By');

        if ($request->isSecure()) {
            $headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        // Respostas com dados pessoais não ficam em caches partilhadas
        if ($request->is('api/*') && $request->bearerToken() && !str_contains((string) $headers->get('Cache-Control'), 'no-store')) {
            $headers->set('Cache-Control', 'private, no-store');
        }

        return $response;
    }
}
