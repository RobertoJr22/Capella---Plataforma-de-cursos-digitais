<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Notifications\EnrollmentStatusChangedNotification;
use App\Notifications\NewEnrollmentNotification;
use App\Notifications\Recipients;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;

/**
 * Matrículas = acesso a um curso.
 * Cursos pagos: a matrícula é criada quando o admin confirma o pagamento (OrderController@approve).
 * Cursos grátis: o estudante inscreve-se directamente (enrollFree).
 */
class EnrollmentController extends Controller
{
    /**
     * Listar matrículas com progresso
     * - Admin: todas
     * - Instrutor: alunos dos seus cursos
     * - Estudante: as suas ("Os meus cursos")
     * Filtros: ?course_id= (ex.: página "alunos do curso"), ?status=
     */
    public function index(Request $request)
    {
        $request->validate(['course_id' => 'nullable|integer', 'status' => 'nullable|string|max:100']);
        $user = Auth::user();

        $query = Enrollment::query()
            ->when($request->filled('course_id'), fn ($q) => $q->where('course_id', $request->course_id))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->status))
            ->latest();

        if ($user->isAdmin()) {
            $query->with(['student:id,name,email', 'course:id,title,slug']);
        } elseif ($user->isInstructor()) {
            $query->with(['student:id,name,email', 'course:id,title,slug'])
                ->whereHas('course', fn ($q) => $q->where('instructor_id', $user->id));
        } else {
            $query->with('course.instructor:id,name')->where('student_id', $user->id);
        }

        return response()->json($this->withProgress($query->get()));
    }

    /**
     * Inscrição num curso gratuito (estudante). Acesso imediato.
     */
    public function enrollFree(string $courseId)
    {
        $user = Auth::user();
        $course = Course::published()->findOrFail($courseId);

        if (!$course->is_free) {
            return response()->json(['message' => 'Este curso é pago. Faça a compra para obter acesso.'], 422);
        }

        $existing = Enrollment::where('student_id', $user->id)->where('course_id', $course->id)->first();

        if ($existing?->hasAccess()) {
            return response()->json(['message' => 'Já está inscrito neste curso'], 400);
        }

        if ($existing) { // revoked
            return response()->json(['message' => 'O seu acesso a este curso foi retirado. Contacte a organização.'], 403);
        }

        $enrollment = Enrollment::create([
            'student_id' => $user->id,
            'course_id' => $course->id,
            'status' => Enrollment::STATUS_ACTIVE,
        ]);

        Notification::send(
            Recipients::courseInstructor($course),
            new NewEnrollmentNotification($enrollment->setRelations(['course' => $course, 'student' => $user]))
        );

        return response()->json([
            'message' => 'Inscrição feita',
            'enrollment' => $enrollment,
        ], 201);
    }

    /**
     * Atualizar estado (admin): active, completed ou revoked (retirar acesso).
     */
    public function updateStatus(Request $request, $id)
    {
        $enrollment = Enrollment::findOrFail($id);

        $data = $request->validate([
            'status' => 'required|in:' . implode(',', Enrollment::STATUSES),
        ]);

        $changed = $enrollment->status !== $data['status'];

        $enrollment->status = $data['status'];
        $enrollment->completed_at = $data['status'] === Enrollment::STATUS_COMPLETED
            ? ($enrollment->completed_at ?? now())
            : null;
        $enrollment->save();

        if ($changed) {
            $enrollment->student->notify(new EnrollmentStatusChangedNotification($enrollment->load('course')));
        }

        return response()->json(['message' => 'Estado atualizado', 'enrollment' => $enrollment]);
    }

    /**
     * Excluir matrícula (admin). Matrículas ligadas a pagamentos devem ser revogadas, não apagadas.
     */
    public function destroy($id)
    {
        $enrollment = Enrollment::findOrFail($id);

        if ($enrollment->order_id) {
            return response()->json([
                'message' => 'Esta matrícula está ligada a um pagamento. Use o estado "revoked" para retirar o acesso.',
            ], 400);
        }

        $enrollment->delete();

        return response()->json(['message' => 'Matrícula apagada']);
    }

    /**
     * Acrescenta total_lessons, completed_lessons e progress_percent a cada matrícula.
     */
    private function withProgress(Collection $enrollments): Collection
    {
        if ($enrollments->isEmpty()) {
            return $enrollments;
        }

        $courseIds = $enrollments->pluck('course_id')->unique();

        $totals = Lesson::whereIn('course_id', $courseIds)
            ->selectRaw('course_id, count(*) as total')
            ->groupBy('course_id')
            ->pluck('total', 'course_id');

        $done = LessonProgress::query()
            ->join('lessons', 'lessons.id', '=', 'lesson_progress.lesson_id')
            ->whereIn('lesson_progress.user_id', $enrollments->pluck('student_id')->unique())
            ->whereIn('lessons.course_id', $courseIds)
            ->selectRaw('lesson_progress.user_id as user_id, lessons.course_id as course_id, count(*) as total')
            ->groupBy('lesson_progress.user_id', 'lessons.course_id')
            ->get()
            ->keyBy(fn ($row) => $row->user_id . '-' . $row->course_id);

        return $enrollments->each(function (Enrollment $e) use ($totals, $done) {
            $total = (int) ($totals[$e->course_id] ?? 0);
            $completed = (int) ($done[$e->student_id . '-' . $e->course_id]->total ?? 0);

            $e->setAttribute('total_lessons', $total);
            $e->setAttribute('completed_lessons', $completed);
            $e->setAttribute('progress_percent', $total > 0 ? (int) round($completed * 100 / $total) : 0);
        });
    }
}
