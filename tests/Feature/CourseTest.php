<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_course_listing_hides_lesson_content(): void
    {
        $lesson = Lesson::factory()->create();

        $response = $this->getJson('/api/courses')->assertOk();

        $response->assertJsonPath('0.lessons.0.title', $lesson->title);
        $this->assertArrayNotHasKey('video_url', $response->json('0.lessons.0'));
        $this->assertArrayNotHasKey('attachment', $response->json('0.lessons.0'));

        $show = $this->getJson("/api/courses/{$lesson->course_id}")->assertOk();
        $this->assertArrayNotHasKey('video_url', $show->json('lessons.0'));
    }

    public function test_instructor_creates_course_for_themselves(): void
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $other = User::factory()->create(['role' => 'instructor']);
        Sanctum::actingAs($instructor);

        $this->postJson('/api/courses', [
            'title' => 'Fotografia',
            'description' => 'Curso de fotografia',
            'instructor_id' => $other->id, // ignorado para instrutores
        ])->assertCreated()
            ->assertJsonPath('course.instructor_id', $instructor->id);
    }

    public function test_admin_must_provide_instructor_id(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('instructor_id');
    }

    public function test_admin_cannot_assign_course_to_a_student(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $student = User::factory()->create(['role' => 'student']);

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y', 'instructor_id' => $student->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('instructor_id');
    }

    public function test_admin_creates_course_for_an_instructor(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $instructor = User::factory()->create(['role' => 'instructor']);

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y', 'instructor_id' => $instructor->id])
            ->assertCreated()
            ->assertJsonPath('course.instructor_id', $instructor->id);
    }

    public function test_student_cannot_create_course(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'student']));

        $this->postJson('/api/courses', ['title' => 'X', 'description' => 'Y'])->assertForbidden();
    }

    public function test_instructor_cannot_update_another_instructors_course(): void
    {
        $course = Course::factory()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'instructor']));

        $this->putJson("/api/courses/{$course->id}", ['title' => 'Novo'])->assertForbidden();
    }
}
