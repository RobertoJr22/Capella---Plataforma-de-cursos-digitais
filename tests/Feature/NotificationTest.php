<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\User;
use App\Notifications\AccountCreatedNotification;
use App\Notifications\CourseCompletedNotification;
use App\Notifications\CourseStatusChangedNotification;
use App\Notifications\CourseSubmittedNotification;
use App\Notifications\EnrollmentStatusChangedNotification;
use App\Notifications\InvoiceAvailableNotification;
use App\Notifications\NewAnnouncementNotification;
use App\Notifications\NewAnswerNotification;
use App\Notifications\NewEnrollmentNotification;
use App\Notifications\NewLessonNotification;
use App\Notifications\NewQuestionNotification;
use App\Notifications\OrderApprovedNotification;
use App\Notifications\OrderCanceledNotification;
use App\Notifications\OrderCreatedNotification;
use App\Notifications\OrderRejectedNotification;
use App\Notifications\PaymentProofUploadedNotification;
use App\Notifications\WelcomeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    private Course $course;
    private Lesson $lesson;
    private User $instructor;
    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        config([
            'payment.methods.bank_transfer.details.iban' => 'AO06 0000 0000 0000 0000 0000 0',
            'payment.methods.paypay.details.phone' => '900 000 000',
        ]);

        $this->course = Course::factory()->create();
        $this->lesson = Lesson::factory()->create(['course_id' => $this->course->id]);
        $this->instructor = User::find($this->course->instructor_id);
        $this->student = $this->enrolledStudent();
    }

    private function enrolledStudent(string $status = 'active', ?Course $course = null): User
    {
        $student = $this->makeUser('student');
        Enrollment::create(['student_id' => $student->id, 'course_id' => ($course ?? $this->course)->id, 'status' => $status]);

        return $student;
    }

    private function ofType(string $type): \Closure
    {
        return fn ($notification) => $notification->type() === $type;
    }

    // ── Perguntas e respostas ─────────────────────────────

    public function test_instructor_is_notified_of_every_new_question(): void
    {
        Notification::fake();

        $this->actingAsRole($this->student);
        $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Dúvida 1'])->assertCreated();
        $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Dúvida 2'])->assertCreated();

        Notification::assertSentToTimes($this->instructor, NewQuestionNotification::class, 2);
        Notification::assertNotSentTo($this->student, NewQuestionNotification::class);
    }

    public function test_instructor_asking_does_not_notify_themselves(): void
    {
        Notification::fake();

        $this->actingAsRole($this->instructor);
        $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Pergunta do professor'])->assertCreated();

        Notification::assertNothingSent();
    }

    public function test_question_author_is_notified_of_answers_from_instructor_and_classmates(): void
    {
        $classmate = $this->enrolledStudent();

        $this->actingAsRole($this->student);
        $qid = $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Dúvida'])->json('id');

        Notification::fake();

        // Instrutor responde → autor recebe "respondeu à sua pergunta"
        $this->actingAsRole($this->instructor);
        $this->postJson("/api/questions/{$qid}/answers", ['body' => 'Resposta do professor'])->assertCreated();

        Notification::assertSentTo($this->student, NewAnswerNotification::class, $this->ofType('question_answered'));
        Notification::assertNotSentTo($this->instructor, NewAnswerNotification::class);

        // Colega responde → autor recebe "respondeu à sua pergunta"; instrutor acompanha a discussão
        $this->actingAsRole($classmate);
        $this->postJson("/api/questions/{$qid}/answers", ['body' => 'Eu fiz assim'])->assertCreated();

        Notification::assertSentToTimes($this->student, NewAnswerNotification::class, 2);
        Notification::assertSentTo($this->instructor, NewAnswerNotification::class, $this->ofType('discussion_reply'));
        Notification::assertNotSentTo($classmate, NewAnswerNotification::class);
    }

    public function test_author_reply_notifies_other_participants_but_not_the_author(): void
    {
        $classmate = $this->enrolledStudent();

        $this->actingAsRole($this->student);
        $qid = $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Dúvida'])->json('id');
        $this->actingAsRole($classmate);
        $this->postJson("/api/questions/{$qid}/answers", ['body' => 'Sugestão']);

        Notification::fake();

        $this->actingAsRole($this->student);
        $this->postJson("/api/questions/{$qid}/answers", ['body' => 'Obrigado!'])->assertCreated();

        Notification::assertSentTo($classmate, NewAnswerNotification::class, $this->ofType('discussion_reply'));
        Notification::assertSentTo($this->instructor, NewAnswerNotification::class, $this->ofType('discussion_reply'));
        Notification::assertNotSentTo($this->student, NewAnswerNotification::class);
    }

    // ── Avisos e aulas novas ──────────────────────────────

    public function test_announcement_reaches_only_students_with_access(): void
    {
        $revoked = $this->enrolledStudent('revoked');
        $outsider = $this->makeUser('student');
        Notification::fake();

        $this->actingAsRole($this->instructor);
        $this->postJson("/api/courses/{$this->course->id}/announcements", ['title' => 'Aviso', 'body' => 'Texto'])->assertCreated();

        Notification::assertSentTo($this->student, NewAnnouncementNotification::class);
        Notification::assertNotSentTo([$revoked, $outsider, $this->instructor], NewAnnouncementNotification::class);
    }

    public function test_new_lesson_notifies_students_only_when_course_is_published(): void
    {
        $draft = Course::factory()->draft()->create(['instructor_id' => $this->instructor->id]);
        $draftStudent = $this->enrolledStudent('active', $draft);
        Notification::fake();

        $this->actingAsRole($this->instructor);
        $this->postJson('/api/lessons', ['course_id' => $this->course->id, 'title' => 'Aula nova'])->assertCreated();
        $this->postJson('/api/lessons', ['course_id' => $draft->id, 'title' => 'Aula em rascunho'])->assertCreated();

        Notification::assertSentTo($this->student, NewLessonNotification::class);
        Notification::assertNotSentTo($draftStudent, NewLessonNotification::class);
    }

    // ── Cursos (revisão / publicação) ─────────────────────

    public function test_course_review_cycle_notifies_admins_and_instructor(): void
    {
        $admins = [$this->makeUser('admin'), $this->makeUser('admin')];
        $draft = Course::factory()->draft()->create(['instructor_id' => $this->instructor->id]);
        Lesson::factory()->create(['course_id' => $draft->id]);
        Notification::fake();

        $this->actingAsRole($this->instructor);
        $this->postJson("/api/courses/{$draft->id}/submit")->assertOk();
        Notification::assertSentTo($admins, CourseSubmittedNotification::class);

        $this->actingAsRole($admins[0]);
        $this->postJson("/api/courses/{$draft->id}/publish", ['price' => 10000])->assertOk();
        Notification::assertSentTo($this->instructor, CourseStatusChangedNotification::class, $this->ofType('course_published'));

        $this->postJson("/api/courses/{$draft->id}/unpublish")->assertOk();
        Notification::assertSentTo($this->instructor, CourseStatusChangedNotification::class, $this->ofType('course_unpublished'));
    }

    // ── Matrículas e progresso ────────────────────────────

    public function test_free_enrollment_notifies_instructor(): void
    {
        Notification::fake();

        $newStudent = $this->actingAsRole('student');
        $this->postJson("/api/courses/{$this->course->id}/enroll")->assertCreated();

        Notification::assertSentTo($this->instructor, NewEnrollmentNotification::class);
        Notification::assertNotSentTo($newStudent, NewEnrollmentNotification::class);
    }

    public function test_admin_changing_enrollment_status_notifies_student(): void
    {
        $enrollment = Enrollment::where('student_id', $this->student->id)->first();
        Notification::fake();

        $this->actingAsRole('admin');
        $this->putJson("/api/enrollments/{$enrollment->id}/status", ['status' => 'revoked'])->assertOk();
        $this->putJson("/api/enrollments/{$enrollment->id}/status", ['status' => 'revoked'])->assertOk(); // sem mudança

        Notification::assertSentToTimes($this->student, EnrollmentStatusChangedNotification::class, 1);
    }

    public function test_finishing_the_course_notifies_the_student_once(): void
    {
        Notification::fake();
        $this->actingAsRole($this->student);

        $this->postJson("/api/lessons/{$this->lesson->id}/complete")->assertOk();
        $this->postJson("/api/lessons/{$this->lesson->id}/complete")->assertOk();

        Notification::assertSentToTimes($this->student, CourseCompletedNotification::class, 1);
    }

    // ── Encomendas ────────────────────────────────────────

    public function test_order_lifecycle_notifications(): void
    {
        $paid = Course::factory()->paid()->create(['instructor_id' => $this->instructor->id]);
        $admins = [$this->makeUser('admin'), $this->makeUser('admin')];
        $buyer = $this->makeUser('student');
        Notification::fake();

        // compra → estudante recebe instruções
        $this->actingAsRole($buyer);
        $id = $this->postJson('/api/orders', ['course_id' => $paid->id, 'payment_method' => 'paypay'])->json('order.id');
        Notification::assertSentTo($buyer, OrderCreatedNotification::class);

        // comprovativo → todos os admins
        $this->post("/api/orders/{$id}/proof", ['proof' => UploadedFile::fake()->create('c.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])->assertOk();
        Notification::assertSentTo($admins, PaymentProofUploadedNotification::class);

        // rejeitado → estudante
        $this->actingAsRole($admins[0]);
        $this->postJson("/api/orders/{$id}/reject", ['reason' => 'Ilegível'])->assertOk();
        Notification::assertSentTo($buyer, OrderRejectedNotification::class);

        // novo comprovativo e aprovação → estudante + instrutor
        $this->actingAsRole($buyer);
        $this->post("/api/orders/{$id}/proof", ['proof' => UploadedFile::fake()->create('c2.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])->assertOk();
        $this->actingAsRole($admins[0]);
        $this->postJson("/api/orders/{$id}/approve")->assertOk();
        Notification::assertSentTo($buyer, OrderApprovedNotification::class);
        Notification::assertSentTo($this->instructor, NewEnrollmentNotification::class);

        // fatura → estudante
        $this->postJson("/api/orders/{$id}/invoice", ['invoice_number' => 'FT 1'])->assertOk();
        Notification::assertSentTo($buyer, InvoiceAvailableNotification::class);
    }

    public function test_order_cancel_notifies_student_only_when_admin_cancels(): void
    {
        $paid = Course::factory()->paid()->create();
        $buyer = $this->actingAsRole('student');
        $first = $this->postJson('/api/orders', ['course_id' => $paid->id, 'payment_method' => 'bank_transfer'])->json('order.id');
        Notification::fake();

        $this->postJson("/api/orders/{$first}/cancel")->assertOk();
        Notification::assertNotSentTo($buyer, OrderCanceledNotification::class);

        $second = $this->postJson('/api/orders', ['course_id' => $paid->id, 'payment_method' => 'bank_transfer'])->json('order.id');
        $this->actingAsRole('admin');
        $this->postJson("/api/orders/{$second}/cancel")->assertOk();
        Notification::assertSentTo($buyer, OrderCanceledNotification::class);
    }

    // ── Contas ────────────────────────────────────────────

    public function test_account_notifications(): void
    {
        Notification::fake();

        $this->postJson('/api/register', [
            'name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated();
        Notification::assertSentTo(User::where('email', 'ana@example.com')->first(), WelcomeNotification::class);

        $this->actingAsRole('admin');
        $this->postJson('/api/admin/users', ['name' => 'Rui', 'email' => 'rui@example.com', 'password' => 'password123', 'role' => 'instructor'])->assertCreated();
        Notification::assertSentTo(User::where('email', 'rui@example.com')->first(), AccountCreatedNotification::class);
    }

    // ── Canais ────────────────────────────────────────────

    public function test_important_notifications_also_go_by_email(): void
    {
        Notification::fake();

        $this->actingAsRole($this->student);
        $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Dúvida'])->assertCreated();
        $this->actingAsRole($this->instructor);
        $this->postJson('/api/lessons', ['course_id' => $this->course->id, 'title' => 'Aula nova'])->assertCreated();

        Notification::assertSentTo($this->instructor, NewQuestionNotification::class,
            fn ($n, array $channels) => $channels === ['database', 'mail']);
        Notification::assertSentTo($this->student, NewLessonNotification::class,
            fn ($n, array $channels) => $channels === ['database']);
    }

    // ── Sininho (API) ─────────────────────────────────────

    public function test_notification_bell_endpoints(): void
    {
        $this->actingAsRole($this->student);
        $qid = $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Como exporto?'])->json('id');
        $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Outra'])->assertCreated();

        $this->actingAsRole($this->instructor);
        $this->getJson('/api/notifications/unread-count')->assertOk()->assertJsonPath('unread', 2);

        $list = $this->getJson('/api/notifications')->assertOk()->assertJsonCount(2, 'data');
        $last = collect($list->json('data'))->firstWhere('data.question_id', $qid);
        $this->assertSame('new_question', $last['type']);
        $this->assertSame('new_question', $last['data']['type']);
        $this->assertSame($qid, $last['data']['question_id']);
        $this->assertSame(
            "/learn/{$this->course->slug}/lessons/{$this->lesson->id}?question={$qid}",
            $last['data']['action_url']
        );

        $this->postJson("/api/notifications/{$last['id']}/read")->assertOk();
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('unread', 1);
        $this->getJson('/api/notifications?unread=1')->assertJsonCount(1, 'data');

        $this->postJson('/api/notifications/read-all')->assertOk();
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('unread', 0);

        $this->deleteJson("/api/notifications/{$last['id']}")->assertOk();
        $this->getJson('/api/notifications')->assertJsonCount(1, 'data');

        // outro utilizador não mexe nas notificações do instrutor
        $otherId = collect($list->json('data'))->firstWhere('id', '!=', $last['id'])['id'];
        $this->actingAsRole($this->student);
        $this->postJson("/api/notifications/{$otherId}/read")->assertNotFound();
    }

    public function test_emails_render_without_errors(): void
    {
        // Sem Notification::fake(): envia mesmo pelo mailer "array" dos testes
        $this->actingAsRole($this->student);
        $qid = $this->postJson("/api/lessons/{$this->lesson->id}/questions", ['body' => 'Dúvida'])->json('id');
        $this->actingAsRole($this->instructor);
        $this->postJson("/api/questions/{$qid}/answers", ['body' => 'Resposta'])->assertCreated();

        $sent = app('mailer')->getSymfonyTransport()->messages();
        $this->assertCount(2, $sent);
        $this->assertStringContainsString('respondeu à sua pergunta', $sent[1]->getOriginalMessage()->getSubject());
    }
}
