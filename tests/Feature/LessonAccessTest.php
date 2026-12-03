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

        $this->get($videoUrl)->assertOk()->assertHeader('Cache-Control', 'max-age=0, no-store, private');
        // sem assinatura: recusado
        $this->get("/api/lessons/{$lesson->id}/media/video")->assertForbidden();
    }

    public function test_video_link_only_works_from_the_viewer_network_and_the_platform(): void
    {
        Storage::fake('local');
        $course = Course::factory()->create();
        $lesson = Lesson::factory()->for($course)->create(['video_path' => 'courses/1/videos/aula.mp4']);
        Storage::disk('local')->put($lesson->video_path, 'video');

        $url = $lesson->mediaUrls('41.63.10.5')['video_file_url'];

        // mesma rede: funciona (também a partir da própria plataforma)
        $this->withServerVariables(['REMOTE_ADDR' => '41.63.10.5'])->get($url)->assertOk();
        $this->withServerVariables(['REMOTE_ADDR' => '41.63.10.5'])
            ->withHeader('Referer', 'http://localhost/learn/curso')->get($url)->assertOk();

        // link copiado e aberto noutra rede (ex.: servidor de um site de downloads): recusado
        $this->withServerVariables(['REMOTE_ADDR' => '102.218.4.77'])->get($url)->assertForbidden();

        // vídeo incorporado noutro site: recusado
        $this->withServerVariables(['REMOTE_ADDR' => '41.63.10.5'])
            ->withHeader('Referer', 'https://baixar-videos.example/download')->get($url)->assertForbidden();

        // alterar o parâmetro da rede invalida a assinatura
        $forged = preg_replace('/v=[0-9a-f]+/', 'v=' . Lesson::viewerKey('102.218.4.77'), $url);
        $this->withServerVariables(['REMOTE_ADDR' => '102.218.4.77'])->get($forged)->assertForbidden();
    }

    public function test_ipv6_viewer_keeps_access_when_the_end_of_the_address_changes(): void
    {
        $this->assertSame(Lesson::viewerKey('2c0f:f4c0:1a2b:3c4d::1'), Lesson::viewerKey('2c0f:f4c0:1a2b:3c4d:aaaa:bbbb:cccc:dddd'));
        $this->assertNotSame(Lesson::viewerKey('2c0f:f4c0:1a2b:3c4d::1'), Lesson::viewerKey('2c0f:f4c0:9999:3c4d::1'));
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
