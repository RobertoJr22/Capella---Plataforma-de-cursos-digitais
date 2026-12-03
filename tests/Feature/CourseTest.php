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

class CourseTest extends TestCase
{
    use RefreshDatabase;

    // ── Loja pública ───────────────────────────────────────

    public function test_store_lists_only_published_courses_without_lesson_content(): void
    {
        $lesson = Lesson::factory()->create();
        Course::factory()->draft()->create();

        $response = $this->getJson('/api/courses')->assertOk();

        $response->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.lessons.0.title', $lesson->title)
            ->assertJsonPath('data.0.is_free', true);
        $this->assertArrayNotHasKey('video_url', $response->json('data.0.lessons.0'));
    }

    public function test_store_can_filter_by_text_and_free(): void
    {
        Course::factory()->create(['title' => 'Fotografia básica']);
        Course::factory()->paid()->create(['title' => 'Fotografia avançada']);
        Course::factory()->create(['title' => 'Design']);

        $this->getJson('/api/courses?q=Fotografia')->assertJsonCount(2, 'data');
        $this->getJson('/api/courses?q=Fotografia&free=1')->assertJsonCount(1, 'data');
    }

    public function test_show_by_slug_and_by_id(): void
    {
        $course = Course::factory()->create(['title' => 'Produção Musical']);

        $this->assertSame('producao-musical', $course->slug);
        $this->getJson('/api/courses/producao-musical')->assertOk()->assertJsonPath('id', $course->id);
        $this->getJson("/api/courses/{$course->id}")->assertOk()->assertJsonPath('slug', 'producao-musical');
    }

    public function test_slugs_are_unique(): void
    {
        $a = Course::factory()->create(['title' => 'Design']);
        $b = Course::factory()->create(['title' => 'Design']);

        $this->assertNotSame($a->slug, $b->slug);
    }

    public function test_draft_is_hidden_from_public_but_visible_to_owner(): void
    {
        $course = Course::factory()->draft()->create();

        $this->getJson("/api/courses/{$course->id}")->assertNotFound();

        $this->actingAsRole(User::find($course->instructor_id));
        $this->getJson("/api/courses/{$course->id}")->assertOk();
    }

    public function test_show_includes_the_users_enrollment(): void
    {
        $course = Course::factory()->create();
        $student = $this->actingAsRole('student');
        Enrollment::create(['student_id' => $student->id, 'course_id' => $course->id, 'status' => 'active']);

        $this->getJson("/api/courses/{$course->id}")->assertJsonPath('enrollment.status', 'active');
    }

    // ── Criação e edição ──────────────────────────────────

    public function test_instructor_creates_draft_for_themselves_and_cannot_set_price(): void
    {
        $instructor = $this->actingAsRole('instructor');
        $other = $this->makeUser('instructor');

        $this->postJson('/api/courses', [
            'title' => 'Fotografia',
            'description' => 'Curso de fotografia',
            'instructor_id' => $other->id, // ignorado
            'price' => 99999,               // ignorado
        ])->assertCreated()
            ->assertJsonPath('course.instructor_id', $instructor->id)
            ->assertJsonPath('course.status', 'draft')
            ->assertJsonPath('course.price', '0.00');
    }

    public function test_instructor_can_upload_thumbnail(): void
    {
        Storage::fake('public');
        $this->actingAsRole('instructor');

        $path = $this->post('/api/courses', [
            'title' => 'Com imagem',
            'description' => 'x',
            'thumbnail' => UploadedFile::fake()->image('capa.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated()->json('course.thumbnail');

        Storage::disk('public')->assertExists($path);
    }

    public function test_admin_must_provide_a_valid_instructor(): void
    {
        $this->actingAsRole('admin');
        $student = $this->makeUser('student');

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y'])
            ->assertUnprocessable()->assertJsonValidationErrors('instructor_id');

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y', 'instructor_id' => $student->id])
            ->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
    }

    public function test_admin_creates_course_with_price(): void
    {
        $this->actingAsRole('admin');
        $instructor = $this->makeUser('instructor');

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y', 'instructor_id' => $instructor->id, 'price' => 20000])
            ->assertCreated()
            ->assertJsonPath('course.instructor_id', $instructor->id)
            ->assertJsonPath('course.price', '20000.00');
    }

    public function test_student_cannot_create_course(): void
    {
        $this->actingAsRole('student');

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y'])->assertForbidden();
    }

    public function test_instructor_cannot_update_another_instructors_course(): void
    {
        $course = Course::factory()->create();
        $this->actingAsRole('instructor');

        $this->putJson("/api/courses/{$course->id}", ['title' => 'Novo'])->assertForbidden();
    }

    public function test_instructor_update_ignores_price(): void
    {
        $course = Course::factory()->paid(10000)->create();
        $this->actingAsRole(User::find($course->instructor_id));

        $this->putJson("/api/courses/{$course->id}", ['title' => 'Novo', 'price' => 1])
            ->assertOk()
            ->assertJsonPath('title', 'Novo')
            ->assertJsonPath('price', '10000.00');
    }

    public function test_manage_lists_own_courses_for_instructor_and_all_for_admin(): void
    {
        $own = Course::factory()->draft()->create();
        Course::factory()->create();

        $this->actingAsRole(User::find($own->instructor_id));
        $this->getJson('/api/manage/courses')->assertOk()->assertJsonCount(1, 'data');

        $this->actingAsRole('admin');
        $this->getJson('/api/manage/courses')->assertOk()->assertJsonCount(2, 'data');
    }

    // ── Revisão e publicação ──────────────────────────────

    public function test_review_and_publish_workflow(): void
    {
        $course = Course::factory()->draft()->create();
        $instructor = User::find($course->instructor_id);

        $this->actingAsRole($instructor);
        $this->postJson("/api/courses/{$course->id}/submit")->assertStatus(400); // sem aulas

        Lesson::factory()->create(['course_id' => $course->id]);
        $this->postJson("/api/courses/{$course->id}/submit")->assertOk()->assertJsonPath('course.status', 'in_review');
        $this->postJson("/api/courses/{$course->id}/publish")->assertForbidden(); // instrutor não publica

        $this->actingAsRole('admin');
        $this->postJson("/api/courses/{$course->id}/publish", ['price' => 18000])
            ->assertOk()
            ->assertJsonPath('course.status', 'published')
            ->assertJsonPath('course.price', '18000.00');

        $this->getJson('/api/courses')->assertJsonCount(1, 'data');

        $this->postJson("/api/courses/{$course->id}/unpublish")->assertOk()->assertJsonPath('course.status', 'draft');
    }

    public function test_cannot_delete_course_with_enrollments(): void
    {
        $course = Course::factory()->create();
        Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => $course->id, 'status' => 'active']);
        $this->actingAsRole('admin');

        $this->deleteJson("/api/courses/{$course->id}")->assertStatus(400);
        $this->assertModelExists($course);
    }

    public function test_admin_deletes_course_without_enrollments(): void
    {
        $course = Course::factory()->create();
        $this->actingAsRole('admin');

        $this->deleteJson("/api/courses/{$course->id}")->assertOk();
        $this->assertModelMissing($course);
    }
}
