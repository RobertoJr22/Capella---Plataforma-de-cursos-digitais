<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EnrollmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_enrolls_in_free_course_with_immediate_access(): void
    {
        $lesson = Lesson::factory()->create();
        $this->actingAsRole('student');

        $this->postJson("/api/courses/{$lesson->course_id}/enroll")
            ->assertCreated()
            ->assertJsonPath('enrollment.status', 'active');

        $this->getJson("/api/lessons/{$lesson->id}")->assertOk();
    }

    public function test_cannot_enroll_for_free_in_paid_course(): void
    {
        $course = Course::factory()->paid()->create();
        $this->actingAsRole('student');

        $this->postJson("/api/courses/{$course->id}/enroll")->assertUnprocessable();
    }

    public function test_cannot_enroll_in_draft_course(): void
    {
        $course = Course::factory()->draft()->create();
        $this->actingAsRole('student');

        $this->postJson("/api/courses/{$course->id}/enroll")->assertNotFound();
    }

    public function test_cannot_enroll_twice(): void
    {
        $course = Course::factory()->create();
        $this->actingAsRole('student');

        $this->postJson("/api/courses/{$course->id}/enroll")->assertCreated();
        $this->postJson("/api/courses/{$course->id}/enroll")->assertStatus(400);
    }

    public function test_revoked_student_cannot_re_enroll(): void
    {
        $course = Course::factory()->create();
        $student = $this->actingAsRole('student');
        Enrollment::create(['student_id' => $student->id, 'course_id' => $course->id, 'status' => 'revoked']);

        $this->postJson("/api/courses/{$course->id}/enroll")->assertForbidden();
    }

    public function test_instructor_cannot_enroll(): void
    {
        $course = Course::factory()->create();
        $this->actingAsRole('instructor');

        $this->postJson("/api/courses/{$course->id}/enroll")->assertForbidden();
    }

    public function test_student_lists_own_enrollments_with_progress(): void
    {
        $course = Course::factory()->create();
        [$l1] = Lesson::factory()->count(4)->sequence(fn ($s) => ['order' => $s->index + 1])->create(['course_id' => $course->id]);
        $student = $this->actingAsRole('student');
        Enrollment::create(['student_id' => $student->id, 'course_id' => $course->id, 'status' => 'active']);
        LessonProgress::create(['user_id' => $student->id, 'lesson_id' => $l1->id, 'completed_at' => now()]);
        Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => $course->id, 'status' => 'active']); // de outro

        $this->getJson('/api/enrollments')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.total_lessons', 4)
            ->assertJsonPath('0.completed_lessons', 1)
            ->assertJsonPath('0.progress_percent', 25);
    }

    public function test_instructor_lists_students_of_own_courses(): void
    {
        $course = Course::factory()->create();
        Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => $course->id, 'status' => 'active']);
        Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => Course::factory()->create()->id, 'status' => 'active']);

        $this->actingAsRole(User::find($course->instructor_id));

        $this->getJson('/api/enrollments')->assertOk()->assertJsonCount(1);
    }

    public function test_only_admin_changes_enrollment_status(): void
    {
        $course = Course::factory()->create();
        $enrollment = Enrollment::create(['student_id' => $this->makeUser()->id, 'course_id' => $course->id, 'status' => 'active']);

        $this->actingAsRole(User::find($course->instructor_id));
        $this->putJson("/api/enrollments/{$enrollment->id}/status", ['status' => 'revoked'])->assertForbidden();

        $this->actingAsRole('admin');
        $this->putJson("/api/enrollments/{$enrollment->id}/status", ['status' => 'revoked'])
            ->assertOk()
            ->assertJsonPath('enrollment.status', 'revoked');
    }

    public function test_paid_enrollment_cannot_be_deleted_only_revoked(): void
    {
        $course = Course::factory()->paid()->create();
        $student = $this->makeUser();
        $order = Order::create([
            'user_id' => $student->id, 'course_id' => $course->id, 'amount' => 15000,
            'payment_method' => 'bank_transfer', 'status' => 'paid',
        ]);
        $enrollment = Enrollment::create([
            'student_id' => $student->id, 'course_id' => $course->id, 'order_id' => $order->id, 'status' => 'active',
        ]);
        $this->actingAsRole('admin');

        $this->deleteJson("/api/enrollments/{$enrollment->id}")->assertStatus(400);
    }
}
