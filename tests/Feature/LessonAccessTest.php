<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LessonAccessTest extends TestCase
{
    use RefreshDatabase;

    private function enroll(User $student, Lesson $lesson, string $status = 'active'): void
    {
        Enrollment::create(['student_id' => $student->id, 'course_id' => $lesson->course_id, 'status' => $status]);
    }

    // ── Acesso ao conteúdo ────────────────────────────────

    public function test_lessons_require_authentication(): void
    {
        $lesson = Lesson::factory()->create();

        $this->getJson("/api/lessons/{$lesson->id}")->assertUnauthorized();
    }

    public function test_preview_lesson_of_published_course_is_public(): void
    {
        $lesson = Lesson::factory()->create(['is_preview' => true]);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('video_url', $lesson->video_url);
    }

    public function test_preview_lesson_of_draft_course_is_not_public(): void
    {
        $course = Course::factory()->draft()->create();
        $lesson = Lesson::factory()->create(['course_id' => $course->id, 'is_preview' => true]);

        $this->getJson("/api/lessons/{$lesson->id}")->assertUnauthorized();
    }

    public function test_student_without_enrollment_cannot_see_lesson(): void
    {
        $lesson = Lesson::factory()->create();
        $this->actingAsRole('student');

        $this->getJson("/api/lessons/{$lesson->id}")->assertForbidden();
        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(0);
    }

    public function test_revoked_enrollment_does_not_give_access(): void
    {
        $lesson = Lesson::factory()->create();
        $student = $this->actingAsRole('student');
        $this->enroll($student, $lesson, 'revoked');

        $this->getJson("/api/lessons/{$lesson->id}")->assertForbidden();
    }

    public function test_enrolled_student_sees_lessons_of_their_course_only(): void
    {
        $lesson = Lesson::factory()->create();
        Lesson::factory()->create(); // outro curso
        $student = $this->actingAsRole('student');
        $this->enroll($student, $lesson);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('video_url', $lesson->video_url);

        $this->getJson('/api/lessons')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $lesson->id);
    }

    public function test_instructor_sees_only_own_course_lessons(): void
    {
        $own = Lesson::factory()->create();
        $other = Lesson::factory()->create();
        $this->actingAsRole(User::find($own->course->instructor_id));

        $this->getJson("/api/lessons/{$own->id}")->assertOk();
        $this->getJson("/api/lessons/{$other->id}")->assertForbidden();
        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(1);
    }

    public function test_admin_sees_all_lessons(): void
    {
        Lesson::factory()->count(2)->create();
        $this->actingAsRole('admin');

        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(2);
    }

    // ── Upload e entrega de ficheiros ─────────────────────

    public function test_instructor_uploads_video_and_material_served_via_signed_url(): void
    {
        Storage::fake('local');
        $course = Course::factory()->create();
        $this->actingAsRole(User::find($course->instructor_id));

        $response = $this->post('/api/lessons', [
            'course_id' => $course->id,
            'title' => 'Aula 1',
            'video' => UploadedFile::fake()->create('aula.mp4', 1024, 'video/mp4'),
            'attachment' => UploadedFile::fake()->create('slides.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $lesson = Lesson::first();
        Storage::disk('local')->assertExists($lesson->video_path);
        Storage::disk('local')->assertExists($lesson->attachment);

        // caminhos internos não são expostos
        $this->assertArrayNotHasKey('video_path', $response->json('lesson'));

        $videoUrl = $response->json('lesson.video_file_url');
        $this->assertNotNull($videoUrl);
        $this->assertNotNull($response->json('lesson.attachment_url'));

        $this->get($videoUrl)->assertOk();
        // sem assinatura: recusado
        $this->get("/api/lessons/{$lesson->id}/media/video")->assertForbidden();
    }

    public function test_lesson_order_is_assigned_automatically(): void
    {
        $course = Course::factory()->create();
        Lesson::factory()->create(['course_id' => $course->id, 'order' => 3]);
        $this->actingAsRole(User::find($course->instructor_id));

        $this->postJson('/api/lessons', ['course_id' => $course->id, 'title' => 'Seguinte'])
            ->assertCreated()
            ->assertJsonPath('lesson.order', 4);
    }

    public function test_instructor_cannot_add_lessons_to_another_instructors_course(): void
    {
        $course = Course::factory()->create();
        $this->actingAsRole('instructor');

        $this->postJson('/api/lessons', ['course_id' => $course->id, 'title' => 'X'])->assertForbidden();
    }

    public function test_instructor_deletes_own_lesson_and_its_files(): void
    {
        Storage::fake('local');
        $course = Course::factory()->create();
        Storage::put("courses/{$course->id}/videos/v.mp4", 'x');
        $lesson = Lesson::factory()->create(['course_id' => $course->id, 'video_path' => "courses/{$course->id}/videos/v.mp4"]);
        $this->actingAsRole(User::find($course->instructor_id));

        $this->deleteJson("/api/lessons/{$lesson->id}")->assertOk();

        $this->assertModelMissing($lesson);
        Storage::disk('local')->assertMissing("courses/{$course->id}/videos/v.mp4");
    }
}
