<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * Perfil, palavra-passe, recuperação, limite de tentativas e estatísticas do admin.
 */
class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_updates_own_profile(): void
    {
        $this->makeUser()->update(['email' => 'ocupado@example.com']);
        $this->actingAsRole('student');

        $this->putJson('/api/me', ['name' => 'Novo Nome'])->assertOk()->assertJsonPath('user.name', 'Novo Nome');
        $this->putJson('/api/me', ['email' => 'ocupado@example.com'])->assertUnprocessable();
    }

    public function test_profile_update_cannot_change_role(): void
    {
        $user = $this->actingAsRole('student');

        $this->putJson('/api/me', ['role' => 'admin'])->assertOk();

        $this->assertSame('student', $user->fresh()->role);
    }

    public function test_change_password_requires_current_and_ends_other_sessions(): void
    {
        $user = User::factory()->create(['password' => 'antiga123']);
        $current = $user->createToken('actual')->plainTextToken;
        $user->createToken('outro-dispositivo');

        $this->withToken($current)->putJson('/api/me/password', [
            'current_password' => 'errada',
            'password' => 'nova12345',
            'password_confirmation' => 'nova12345',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->withToken($current)->putJson('/api/me/password', [
            'current_password' => 'antiga123',
            'password' => 'nova12345',
            'password_confirmation' => 'nova12345',
        ])->assertOk();

        $this->assertTrue(Hash::check('nova12345', $user->fresh()->password));
        $this->assertSame(1, $user->tokens()->count());
    }

    public function test_forgot_and_reset_password_flow(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'ana@example.com']);
        $user->createToken('sessao');

        $this->postJson('/api/forgot-password', ['email' => 'ana@example.com'])->assertOk();

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $n) use (&$token, $user) {
            $token = $n->token;
            $mail = $n->toMail($user);

            return str_starts_with($mail->actionUrl, config('app.frontend_url') . '/reset-password?token=');
        });

        $this->postJson('/api/reset-password', [
            'token' => 'token-errado', 'email' => 'ana@example.com',
            'password' => 'nova12345', 'password_confirmation' => 'nova12345',
        ])->assertUnprocessable();

        $this->postJson('/api/reset-password', [
            'token' => $token, 'email' => 'ana@example.com',
            'password' => 'nova12345', 'password_confirmation' => 'nova12345',
        ])->assertOk();

        $this->assertTrue(Hash::check('nova12345', $user->fresh()->password));
        $this->assertSame(0, $user->tokens()->count());
        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'nova12345'])->assertOk();
    }

    public function test_forgot_password_does_not_reveal_unknown_emails(): void
    {
        Notification::fake();

        $this->postJson('/api/forgot-password', ['email' => 'ninguem@example.com'])->assertOk();

        Notification::assertNothingSent();
    }

    public function test_login_is_rate_limited(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->postJson('/api/login', ['email' => "x{$i}@example.com", 'password' => 'errada'])->assertUnauthorized(); // emails diferentes: testa o limite por rede
        }

        $this->postJson('/api/login', ['email' => 'x@example.com', 'password' => 'errada'])->assertStatus(429);
    }

    public function test_admin_stats(): void
    {
        $course = Course::factory()->paid(20000)->create();
        $student = $this->makeUser();
        Order::create(['user_id' => $student->id, 'course_id' => $course->id, 'amount' => 20000,
            'payment_method' => 'paypay', 'status' => 'paid', 'paid_at' => now()]);
        Order::create(['user_id' => $this->makeUser()->id, 'course_id' => $course->id, 'amount' => 20000,
            'payment_method' => 'paypay', 'status' => 'under_review']);
        Enrollment::create(['student_id' => $student->id, 'course_id' => $course->id, 'status' => 'active']);

        $this->actingAsRole('admin');

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('orders.under_review', 1)
            ->assertJsonPath('orders.paid_without_invoice', 1)
            ->assertJsonPath('revenue.total', 20000)
            ->assertJsonPath('revenue.this_month', 20000)
            ->assertJsonPath('enrollments.active', 1)
            ->assertJsonPath('courses.published', 1)
            ->assertJsonPath('users.student', 2);

        $this->actingAsRole('instructor');
        $this->getJson('/api/admin/stats')->assertForbidden();
    }

    public function test_instructor_filters_students_by_course(): void
    {
        $a = Course::factory()->create();
        $b = Course::factory()->create(['instructor_id' => $a->instructor_id]);
        Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => $a->id, 'status' => 'active']);
        Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => $b->id, 'status' => 'active']);

        $this->actingAsRole(User::find($a->instructor_id));

        $this->getJson('/api/enrollments')->assertJsonCount(2);
        $this->getJson("/api/enrollments?course_id={$a->id}")->assertJsonCount(1)->assertJsonPath('0.student.name', Enrollment::first()->student->name);
    }
}
