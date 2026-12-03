<?php

namespace Tests\Feature;

use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LessonAccessTest extends TestCase
{
    use RefreshDatabase;

    private function enroll(User $student, Lesson $lesson, string $status): void
    {
        Enrollment::create(['student_id' => $student->id, 'course_id' => $lesson->course_id, 'status' => $status]);
    }

    public function test_student_without_enrollment_cannot_see_lesson(): void
    {
        $lesson = Lesson::factory()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'student']));

        $this->getJson("/api/lessons/{$lesson->id}")->assertForbidden();
        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(0);
    }

    public function test_pending_enrollment_does_not_give_access(): void
    {
        $lesson = Lesson::factory()->create();
        $student = User::factory()->create(['role' => 'student']);
        $this->enroll($student, $lesson, 'pending');
        Sanctum::actingAs($student);

        $this->getJson("/api/lessons/{$lesson->id}")->assertForbidden();
        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(0);
    }

    public function test_enrolled_student_sees_lessons_of_their_course_only(): void
    {
        $lesson = Lesson::factory()->create();
        Lesson::factory()->create(); // outro curso
        $student = User::factory()->create(['role' => 'student']);
        $this->enroll($student, $lesson, 'enrolled');
        Sanctum::actingAs($student);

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
        Sanctum::actingAs(User::find($own->course->instructor_id));

        $this->getJson("/api/lessons/{$own->id}")->assertOk();
        $this->getJson("/api/lessons/{$other->id}")->assertForbidden();
        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(1);
    }

    public function test_admin_sees_all_lessons(): void
    {
        Lesson::factory()->count(2)->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->getJson('/api/lessons')->assertOk()->assertJsonCount(2);
    }

    public function test_lessons_require_authentication(): void
    {
        $lesson = Lesson::factory()->create();

        $this->getJson("/api/lessons/{$lesson->id}")->assertUnauthorized();
    }
}
