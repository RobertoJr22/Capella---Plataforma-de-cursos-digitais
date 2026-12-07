<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/**
 * Regras de segurança: bloqueio de login, confirmação para mudar o email,
 * fim das sessões ao mudar a palavra-passe, cabeçalhos e CORS.
 */
class SecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('login:ana@example.com');
    }

    public function test_account_is_locked_after_five_wrong_passwords(): void
    {
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'certa-123']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'errada'])->assertUnauthorized();
        }

        // mesmo com a palavra-passe certa, a conta fica bloqueada durante uns minutos
        $res = $this->postJson('/api/login', ['email' => 'ANA@example.com', 'password' => 'certa-123'])->assertStatus(429);
        $this->assertStringStartsWith('Muitas tentativas falhadas nesta conta', $res->json('message'));
    }

    public function test_successful_login_resets_the_counter(): void
    {
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'certa-123']);

        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'errada']);
        }
        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'certa-123'])->assertOk();

        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'errada'])->assertUnauthorized();
        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'certa-123'])->assertOk();
    }

    public function test_changing_email_requires_current_password(): void
    {
        $user = User::factory()->create(['email' => 'velho@example.com', 'password' => 'certa-123']);
        $this->actingAsRole($user);

        $this->putJson('/api/me', ['email' => 'novo@example.com'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.current_password.0', 'Indique a palavra-passe atual para mudar o email.');

        $this->putJson('/api/me', ['email' => 'novo@example.com', 'current_password' => 'errada'])->assertUnprocessable();
        $this->assertSame('velho@example.com', $user->fresh()->email);

        $this->putJson('/api/me', ['email' => 'novo@example.com', 'current_password' => 'certa-123'])
            ->assertOk()->assertJsonPath('user.email', 'novo@example.com');

        // mudar só o nome continua a não pedir a palavra-passe
        $this->putJson('/api/me', ['name' => 'Ana', 'email' => 'novo@example.com'])->assertOk();
    }

    public function test_admin_password_change_ends_that_users_sessions(): void
    {
        $student = User::factory()->create(['role' => 'student']);
        $student->createToken('telemovel');
        $student->createToken('computador');

        $this->actingAsRole('admin');
        $this->putJson("/api/admin/users/{$student->id}", ['password' => 'nova-palavra-1'])->assertOk();

        $this->assertSame(0, $student->tokens()->count());
    }

    public function test_sessions_expire(): void
    {
        $this->assertSame(60 * 24 * 30, config('sanctum.expiration'));

        $user = User::factory()->create();
        $token = $user->createToken('auth_token');
        $token->accessToken->forceFill(['created_at' => now()->subDays(31)])->save();

        $this->withToken($token->plainTextToken)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_lesson_video_link_must_be_http(): void
    {
        $instructor = $this->actingAsRole('instructor');
        $course = Course::factory()->create(['instructor_id' => $instructor->id]);

        $this->postJson('/api/lessons', [
            'course_id' => $course->id,
            'title' => 'Aula',
            'video_url' => 'javascript:alert(1)',
        ])->assertUnprocessable()->assertJsonValidationErrors('video_url');

        $this->postJson('/api/lessons', [
            'course_id' => $course->id,
            'title' => 'Aula',
            'video_url' => 'https://www.youtube.com/watch?v=abc',
        ])->assertCreated();
    }

    public function test_price_and_description_have_limits(): void
    {
        $this->actingAsRole('admin');
        $course = Course::factory()->create();

        $this->putJson("/api/courses/{$course->id}", ['price' => 1e15])
            ->assertUnprocessable()->assertJsonValidationErrors('price');

        $this->putJson("/api/courses/{$course->id}", ['description' => str_repeat('a', 10001)])
            ->assertUnprocessable()->assertJsonValidationErrors('description');

        $this->postJson('/api/lessons', ['course_id' => $course->id, 'title' => 'Aula', 'description' => str_repeat('a', 10001)])
            ->assertUnprocessable()->assertJsonValidationErrors('description');

        $this->putJson("/api/courses/{$course->id}", ['price' => 25000, 'description' => 'Texto normal'])->assertOk();
    }

    public function test_filters_sent_as_lists_get_a_clear_message(): void
    {
        $this->getJson('/api/courses?q[]=x')->assertUnprocessable()->assertJsonValidationErrors('q');
        $this->getJson('/api/portfolio?category[]=x')->assertUnprocessable();

        $this->actingAsRole('admin');
        $this->getJson('/api/admin/users?q[]=x')->assertUnprocessable()->assertJsonValidationErrors('q');
        $this->getJson('/api/orders?status[]=paid')->assertUnprocessable();
        $this->getJson('/api/admin/contact-messages?status[]=new')->assertUnprocessable();
        $this->getJson('/api/enrollments?course_id=abc')->assertUnprocessable();
        $this->getJson('/api/lessons?course_id[]=1')->assertUnprocessable();
        $this->getJson('/api/manage/courses?status[]=draft')->assertUnprocessable();

        // filtros normais continuam a funcionar
        $this->getJson('/api/admin/users?q=ana&role=student')->assertOk();
        $this->getJson('/api/courses?q=desenho&free=1&per_page=9')->assertOk();
    }

    /**
     * O que alguém tentaria pela consola do navegador com a sua própria sessão de estudante:
     * tudo é recusado ou ignorado pelo servidor.
     */
    public function test_student_cannot_escalate_through_crafted_requests(): void
    {
        $other = User::factory()->create(['role' => 'student']);
        $course = Course::factory()->paid(20000)->create();
        $order = \App\Models\Order::create(['user_id' => $other->id, 'course_id' => $course->id, 'amount' => 20000,
            'payment_method' => \App\Models\Order::availableMethods()[0], 'status' => 'under_review']);

        $student = $this->actingAsRole('student');

        // tornar-se admin pelo perfil: o campo é ignorado
        $this->putJson('/api/me', ['name' => 'Eu', 'role' => 'admin'])->assertOk();
        $this->assertSame('student', $student->fresh()->role);

        // mudar o preço, publicar ou apagar um curso
        $this->putJson("/api/courses/{$course->id}", ['price' => 0])->assertForbidden();
        $this->postJson("/api/courses/{$course->id}/publish")->assertForbidden();
        $this->deleteJson("/api/courses/{$course->id}")->assertForbidden();

        // aprovar pagamentos ou ver encomendas de outra pessoa
        $this->postJson("/api/orders/{$order->id}/approve")->assertForbidden();
        $this->getJson("/api/orders/{$order->id}")->assertForbidden();
        $this->getJson("/api/orders/{$order->id}/proof")->assertForbidden();

        // entrar num curso pago como se fosse gratuito
        $this->postJson("/api/courses/{$course->id}/enroll")->assertStatus(422);
        $this->assertFalse($student->canAccessCourse($course));

        // criar contas ou ver a lista de utilizadores
        $this->postJson('/api/admin/users', ['name' => 'X', 'email' => 'x@x.com', 'password' => '12345678', 'role' => 'admin'])->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_api_sends_security_headers(): void
    {
        $this->getJson('/api/courses')
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        $this->actingAsRole('student');
        $this->withToken('x')->getJson('/api/me')->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_cors_only_allows_the_platform(): void
    {
        $this->withHeaders(['Origin' => 'http://localhost:3000'])->getJson('/api/courses')
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');

        $res = $this->withHeaders(['Origin' => 'https://site-malicioso.example'])->getJson('/api/courses');
        $this->assertFalse($res->headers->has('Access-Control-Allow-Origin'));
    }
}
