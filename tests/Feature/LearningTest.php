<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Progresso, dúvidas e avisos.
 */
class LearningTest extends TestCase
{
    use RefreshDatabase;

    private Course $course;
    private User $instructor;
    private User $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->course = Course::factory()->create();
        $this->instructor = User::find($this->course->instructor_id);
        $this->student = $this->makeUser('student');
        Enrollment::create(['student_id' => $this->student->id, 'course_id' => $this->course->id, 'status' => 'active']);
    }

    // ── Progresso ─────────────────────────────────────────

    public function test_completing_all_lessons_completes_the_enrollment(): void
    {
        [$a, $b] = Lesson::factory()->count(2)->create(['course_id' => $this->course->id]);
        $this->actingAsRole($this->student);

        $this->postJson("/api/lessons/{$a->id}/complete")->assertOk()->assertJsonPath('enrollment.status', 'active');
        $this->postJson("/api/lessons/{$a->id}/complete")->assertOk(); // idempotente
        $this->postJson("/api/lessons/{$b->id}/complete")->assertOk()->assertJsonPath('enrollment.status', 'completed');

        $this->getJson("/api/courses/{$this->course->id}/progress")
            ->assertOk()
            ->assertJsonPath('total_lessons', 2)
            ->assertJsonCount(2, 'completed_lesson_ids');

        $this->deleteJson("/api/lessons/{$b->id}/complete")->assertOk()->assertJsonPath('enrollment.status', 'active');
    }

    public function test_cannot_mark_progress_without_enrollment(): void
    {
        $lesson = Lesson::factory()->create(['course_id' => $this->course->id]);
        $this->actingAsRole('student');

        $this->postJson("/api/lessons/{$lesson->id}/complete")->assertForbidden();
    }

    // ── Dúvidas ───────────────────────────────────────────

    public function test_student_asks_and_instructor_answers(): void
    {
        $lesson = Lesson::factory()->create(['course_id' => $this->course->id]);

        $this->actingAsRole($this->student);
        $questionId = $this->postJson("/api/lessons/{$lesson->id}/questions", ['body' => 'Como exporto o projeto?'])
            ->assertCreated()
            ->json('id');

        $this->actingAsRole($this->instructor);
        $this->getJson('/api/manage/questions?unanswered=1')->assertJsonCount(1, 'data');
        $this->postJson("/api/questions/{$questionId}/answers", ['body' => 'Menu Ficheiro > Exportar.'])->assertCreated();
        $this->getJson('/api/manage/questions?unanswered=1')->assertJsonCount(0, 'data');

        $this->actingAsRole($this->student);
        $this->getJson("/api/lessons/{$lesson->id}/questions")
            ->assertOk()
            ->assertJsonPath('0.answers.0.body', 'Menu Ficheiro > Exportar.')
            ->assertJsonPath('0.answers.0.user.role', 'instructor');
    }

    public function test_outsiders_cannot_read_or_ask_questions(): void
    {
        $lesson = Lesson::factory()->create(['course_id' => $this->course->id]);
        $this->actingAsRole('student');

        $this->getJson("/api/lessons/{$lesson->id}/questions")->assertForbidden();
        $this->postJson("/api/lessons/{$lesson->id}/questions", ['body' => 'x'])->assertForbidden();
    }

    public function test_other_instructor_does_not_see_questions_in_dashboard(): void
    {
        $lesson = Lesson::factory()->create(['course_id' => $this->course->id]);
        $this->actingAsRole($this->student);
        $this->postJson("/api/lessons/{$lesson->id}/questions", ['body' => 'Dúvida']);

        $this->actingAsRole('instructor');
        $this->getJson('/api/manage/questions')->assertJsonCount(0, 'data');
    }

    public function test_question_author_or_instructor_can_delete_but_others_cannot(): void
    {
        $lesson = Lesson::factory()->create(['course_id' => $this->course->id]);
        $this->actingAsRole($this->student);
        $q1 = $this->postJson("/api/lessons/{$lesson->id}/questions", ['body' => 'A'])->json('id');
        $q2 = $this->postJson("/api/lessons/{$lesson->id}/questions", ['body' => 'B'])->json('id');

        $other = $this->makeUser('student');
        Enrollment::create(['student_id' => $other->id, 'course_id' => $this->course->id, 'status' => 'active']);
        $this->actingAsRole($other);
        $this->deleteJson("/api/questions/{$q1}")->assertForbidden();

        $this->actingAsRole($this->student);
        $this->deleteJson("/api/questions/{$q1}")->assertOk();

        $this->actingAsRole($this->instructor);
        $this->deleteJson("/api/questions/{$q2}")->assertOk();
    }

    // ── Avisos ────────────────────────────────────────────

    public function test_instructor_posts_announcement_and_students_read_it(): void
    {
        $this->actingAsRole($this->instructor);
        $this->postJson("/api/courses/{$this->course->id}/announcements", ['title' => 'Nova aula', 'body' => 'Já disponível.'])
            ->assertCreated();

        $this->actingAsRole($this->student);
        $this->getJson("/api/courses/{$this->course->id}/announcements")
            ->assertOk()
            ->assertJsonPath('0.title', 'Nova aula');

        $this->postJson("/api/courses/{$this->course->id}/announcements", ['title' => 'x', 'body' => 'y'])->assertForbidden();

        $this->actingAsRole('student'); // não inscrito
        $this->getJson("/api/courses/{$this->course->id}/announcements")->assertForbidden();
    }

    public function test_other_instructor_cannot_post_announcement(): void
    {
        $this->actingAsRole('instructor');

        $this->postJson("/api/courses/{$this->course->id}/announcements", ['title' => 'x', 'body' => 'y'])->assertForbidden();
    }
}
