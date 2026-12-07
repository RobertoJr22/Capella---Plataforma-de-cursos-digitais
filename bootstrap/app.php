<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Confia nos cabeçalhos X-Forwarded-* quando o pedido vem de um proxy na
        // mesma máquina (servidor de demonstração/túnel ou Nginx em produção).
        $middleware->trustProxies(at: ['127.0.0.1', '::1']);

        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);

        // Sem sessão: a API responde 401 em JSON (não há página de login no Laravel para onde redirecionar)
        $middleware->redirectGuestsTo(fn (Request $request) => null);

          $middleware->alias([
            'role' => \App\Http\Middleware\RoleMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // A API responde sempre em JSON, mesmo que o pedido não diga que aceita JSON
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson()
        );

        // Sessão em falta ou expirada
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['message' => 'A sua sessão terminou. Entre outra vez na sua conta.'], 401);
            }
        });

        // Registo inexistente: nunca mostrar o nome interno da tabela/modelo
        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                $message = $e->getPrevious() instanceof ModelNotFoundException || $e->getMessage() === ''
                    || str_starts_with($e->getMessage(), 'The route ')
                    ? 'Não encontrámos o que procura. Pode ter sido apagado ou o endereço está errado.'
                    : $e->getMessage();

                return response()->json(['message' => $message], 404);
            }
        });

        // Restantes erros HTTP: mantém a mensagem escrita no código (abort(403, '...'));
        // se não houver, usa uma mensagem clara em português
        $exceptions->render(function (HttpExceptionInterface $e, Request $request) {
            if (!($request->is('api/*') || $request->expectsJson())) {
                return null;
            }

            $status = $e->getStatusCode();
            $defaults = [
                403 => 'Não tem permissão para fazer isto.',
                405 => 'Este pedido não é permitido.',
                413 => 'O ficheiro é demasiado grande.',
                419 => 'A página expirou. Atualize e tente outra vez.',
                429 => 'Demasiadas tentativas. Aguarde um minuto e tente outra vez.',
                503 => 'A plataforma está em manutenção. Tente daqui a pouco.',
            ];

            $own = $e->getMessage();
            $isTechnical = $own === '' || preg_match('/^(Too Many Attempts|Invalid signature|This action is unauthorized|The (GET|POST|PUT|PATCH|DELETE) method)/i', $own);
            $message = $isTechnical ? ($defaults[$status] ?? 'Não foi possível concluir o pedido.') : $own;

            if ($status === 403 && str_starts_with($own, 'Invalid signature')) {
                $message = 'Este link já não é válido. Abra a página outra vez na plataforma.';
            }

            return response()->json(['message' => $message], $status, $e->getHeaders());
        });

        // Pedido maior do que o servidor aceita (upload de um vídeo muito grande)
        $exceptions->render(function (PostTooLargeException $e, Request $request) {
            return response()->json(['message' => 'O ficheiro é demasiado grande para enviar.'], 413);
        });

        // Erro inesperado: regista no log e responde sem detalhes técnicos (a não ser com APP_DEBUG=true)
        $exceptions->render(function (Throwable $e, Request $request) {
            if (($request->is('api/*') || $request->expectsJson())
                && !config('app.debug')
                && !$e instanceof ValidationException
                && !$e instanceof HttpExceptionInterface
                && !$e instanceof AuthenticationException) {
                return response()->json([
                    'message' => 'Ocorreu um erro no servidor. Tente outra vez daqui a pouco; se continuar, contacte-nos.',
                ], 500);
            }
        });
    })->create();
