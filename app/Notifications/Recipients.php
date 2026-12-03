<?php

namespace App\Notifications;

use App\Models\Answer;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Quem recebe cada notificação. Quem fez a acção nunca é notificado de si próprio.
 */
class Recipients
{
    /** Todos os administradores */
    public static function admins(?User $except = null): Collection
    {
        return self::without(User::where('role', 'admin')->get(), $except);
    }

    /** Estudantes com acesso ao curso (matrícula activa ou concluída) */
    public static function courseStudents(Course $course, ?User $except = null): Collection
    {
        $users = User::whereIn('id', Enrollment::select('student_id')
            ->where('course_id', $course->id)
            ->whereIn('status', Enrollment::ACTIVE_ACCESS_STATUSES))
            ->get();

        return self::without($users, $except);
    }

    /** Instrutor do curso (vazio se for quem fez a acção) */
    public static function courseInstructor(Course $course, ?User $except = null): Collection
    {
        return self::without(User::whereKey($course->instructor_id)->get(), $except);
    }

    /**
     * Quem acompanha a discussão de uma resposta nova, excepto o autor da pergunta
     * (que recebe a notificação própria) e quem respondeu:
     * pessoas que já responderam antes + instrutor do curso.
     */
    public static function discussionFollowers(Answer $answer): Collection
    {
        $question = $answer->question;

        $ids = $question->answers()
            ->where('id', '!=', $answer->id)
            ->pluck('user_id')
            ->push($question->lesson->course->instructor_id)
            ->unique()
            ->reject(fn ($id) => (int) $id === (int) $answer->user_id || (int) $id === (int) $question->user_id);

        return User::whereIn('id', $ids)->get();
    }

    private static function without(Collection $users, ?User $except): Collection
    {
        return $except ? $users->reject(fn (User $u) => $u->is($except))->values() : $users;
    }
}
