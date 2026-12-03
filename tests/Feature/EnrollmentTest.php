<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EnrollmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_enrolls_as_pending(): void
    {
        $course = Course::factory()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'student']));

        $this->postJson('/api/enrollments', ['course_id' => $course->id])
            ->assertCreated()
            ->assertJsonPath('enrollment.status', 'pending');
    }

    public function test_cannot_enroll_twice(): void
    {
        $course = Course::factory()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'student']));

        $this->postJson('/api/enrollments', ['course_id' => $course->id])->assertCreated();
        $this->postJson('/api/enrollments', ['course_id' => $course->id])->assertStatus(400);
    }

    public function test_can_re_enroll_after_cancelling(): void
    {
        $course = Course::factory()->create();
        $student = User::factory()->create(['role' => 'student']);
        Sanctum::actingAs($student);

        $id = $this->postJson('/api/enrollments', ['course_id' => $course->id])->json('enrollment.id');
        $this->deleteJson("/api/enrollments/{$id}/cancel")->assertOk();

        $this->postJson('/api/enrollments', ['course_id' => $course->id])
            ->assertCreated()
            ->assertJsonPath('enrollment.id', $id)
            ->assertJsonPath('enrollment.status', 'pending');

        $this->assertSame(1, Enrollment::where('student_id', $student->id)->count());
    }

    public function test_instructor_cannot_enroll(): void
    {
        $course = Course::factory()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'instructor']));

        $this->postJson('/api/enrollments', ['course_id' => $course->id])->assertForbidden();
    }

    public function test_instructor_approves_enrollment_only_on_own_course(): void
    {
        $course = Course::factory()->create();
        $enrollment = Enrollment::create([
            'student_id' => User::factory()->create(['role' => 'student'])->id,
            'course_id' => $course->id,
            'status' => 'pending',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'instructor']));
        $this->putJson("/api/enrollments/{$enrollment->id}/status", ['status' => 'enrolled'])->assertForbidden();

        Sanctum::actingAs(User::find($course->instructor_id));
        $this->putJson("/api/enrollments/{$enrollment->id}/status", ['status' => 'enrolled'])
            ->assertOk()
            ->assertJsonPath('enrollment.status', 'enrolled');
    }
}
