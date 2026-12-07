<?php

/*
| Quem pode chamar a API a partir de um navegador.
| Só o site da plataforma (FRONTEND_URL) e o próprio endereço da API.
| Outros endereços podem ser acrescentados em CORS_ALLOWED_ORIGINS, separados por vírgulas.
*/

$origin = fn (?string $url) => $url ? rtrim(preg_replace('#^(https?://[^/]+).*$#', '$1', $url), '/') : null;

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter(array_merge(
        [$origin(env('FRONTEND_URL')), $origin(env('APP_URL'))],
        array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))),
        // em desenvolvimento, o React corre noutra porta do mesmo computador
        env('APP_ENV') === 'production' ? [] : ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:3001', 'http://localhost:4000'],
    )))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 3600,

    'supports_credentials' => false,

];
