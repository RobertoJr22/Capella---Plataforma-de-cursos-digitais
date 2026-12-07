<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * As respostas de erro da API são sempre JSON, em português e sem detalhes técnicos.
 */
class ErrorHandlingTest extends TestCase
{
    use RefreshDatabase;

    public function test_validation_messages_are_in_portuguese(): void
    {
        $this->postJson('/api/register', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Preencha o email.')
            ->assertJsonPath('errors.password.0', 'Preencha a palavra-passe.');

        $this->postJson('/api/contact', ['name' => 'Ana', 'email' => 'nao-e-email', 'subject' => 'other', 'message' => 'Olá, gostava de saber mais.'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Indique um email válido.');
    }

    public function test_missing_record_does_not_reveal_model_names(): void
    {
        $this->actingAsRole('admin');

        $res = $this->getJson('/api/admin/projects/9999')->assertNotFound();
        $this->assertStringNotContainsString('App\\Models', $res->json('message'));
        $this->assertStringStartsWith('Não encontrámos', $res->json('message'));
    }

    public function test_unknown_api_route_answers_json_in_portuguese(): void
    {
        $this->get('/api/nao-existe')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('message', 'Não encontrámos o que procura. Pode ter sido apagado ou o endereço está errado.');
    }

    public function test_session_and_permission_errors_have_clear_messages(): void
    {
        $this->getJson('/api/me')->assertUnauthorized()
            ->assertJsonPath('message', 'A sua sessão terminou. Entre outra vez na sua conta.');

        // pedido sem "Accept: application/json" (ex.: aberto no navegador ou por um script)
        $this->put('/api/courses/1')->assertUnauthorized()
            ->assertJsonPath('message', 'A sua sessão terminou. Entre outra vez na sua conta.');

        $this->actingAsRole('student');
        $this->getJson('/api/admin/users')->assertForbidden()
            ->assertJsonPath('message', 'Não tem permissão para fazer isto.');
    }

    public function test_wrong_method_and_bad_signature_are_translated(): void
    {
        $this->deleteJson('/api/courses')->assertStatus(405)->assertJsonPath('message', 'Este pedido não é permitido.');

        $lesson = \App\Models\Lesson::factory()->create();
        $this->getJson("/api/lessons/{$lesson->id}/media/video?expires=1&signature=x")->assertForbidden()
            ->assertJsonPath('message', 'Este link já não é válido. Abra a página outra vez na plataforma.');
    }

    public function test_too_many_attempts_message(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->postJson('/api/login', ['email' => 'x@example.com', 'password' => 'errada']);
        }

        $this->postJson('/api/login', ['email' => 'x@example.com', 'password' => 'errada'])
            ->assertStatus(429)
            ->assertJsonPath('message', 'Demasiadas tentativas. Aguarde um minuto e tente outra vez.');
    }

    public function test_unexpected_error_hides_details(): void
    {
        config(['app.debug' => false]);
        Route::get('/api/_teste-erro', fn () => throw new \RuntimeException('detalhe interno secreto'));

        $res = $this->getJson('/api/_teste-erro')->assertStatus(500);
        $this->assertStringNotContainsString('secreto', $res->getContent());
        $this->assertStringStartsWith('Ocorreu um erro no servidor', $res->json('message'));
    }
}
