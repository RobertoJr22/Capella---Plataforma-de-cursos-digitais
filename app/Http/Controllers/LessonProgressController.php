<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Notifications\CourseCompletedNotification;
use Illuminate\Support\Facades\Auth;

/**
 * ✔️ Progresso do estudante: marcar aulas como concluídas.
 * Quando todas as aulas estão concluídas, a matrícula passa a "completed".
 */
class LessonProgressController extends Controller
{
    /**
     * IDs das aulas concluídas pelo utilizador num curso (para o leitor de aulas).
     */
    public function show(string $courseId)
    {
        $course = Course::findOrFail($courseId);

        $completed = LessonProgress::where('user_id', Auth::id())
            ->whereIn('lesson_id', $course->lessons()->select('id'))
            ->pluck('lesson_id');

        return response()->json([
            'course_id' => $course->id,
            'total_lessons' => $course->lessons()->count(),
            'completed_lesson_ids' => $completed,
        ]);
    }

    public function complete(string $lessonId)
    {
        [$lesson, $enrollment] = $this->resolve($lessonId);

        LessonProgress::firstOrCreate(
            ['user_id' => Auth::id(), 'lesson_id' => $lesson->id],
            ['completed_at' => now()]
        );

        $this->syncCompletion($enrollment);

        return response()->json(['message' => 'Aula marcada como concluída', 'enrollment' => $enrollment]);
    }

    public function uncomplete(string $lessonId)
    {
        [$lesson, $enrollment] = $this->resolve($lessonId);

        LessonProgress::where('user_id', Auth::id())->where('lesson_id', $lesson->id)->delete();

        $this->syncCompletion($enrollment);

        return response()->json(['message' => 'Aula desmarcada', 'enrollment' => $enrollment]);
    }

    /**
     * @return array{0: Lesson, 1: Enrollment}
     */
    private function resolve(string $lessonId): array
    {
        $lesson = Lesson::findOrFail($lessonId);

        $enrollment = Enrollment::where('student_id', Auth::id())
            ->where('course_id', $lesson->course_id)
            ->whereIn('status', Enrollment::ACTIVE_ACCESS_STATUSES)
            ->first();

        abort_unless($enrollment, 403, 'Precisa de estar inscrito neste curso');

        return [$lesson, $enrollment];
    }

    private function syncCompletion(Enrollment $enrollment): void
    {
        $total = Lesson::where('course_id', $enrollment->course_id)->count();

        $done = LessonProgress::where('user_id', $enrollment->student_id)
            ->whereIn('lesson_id', Lesson::where('course_id', $enrollment->course_id)->select('id'))
            ->count();

        $finished = $total > 0 && $done >= $total;
        $justFinished = $finished && $enrollment->status !== Enrollment::STATUS_COMPLETED;

        $enrollment->status = $finished ? Enrollment::STATUS_COMPLETED : Enrollment::STATUS_ACTIVE;
        $enrollment->completed_at = $finished ? ($enrollment->completed_at ?? now()) : null;
        $enrollment->save();

        if ($justFinished) {
            Auth::user()->notify(new CourseCompletedNotification($enrollment->course));
        }
    }
}
