<?php

namespace App\Notifications;

use App\Models\Course;

/** 🎉 Estudante: concluiu todas as aulas de um curso. */
class CourseCompletedNotification extends AppNotification
{
    public function __construct(private Course $course) {}

    public function type(): string { return 'course_completed'; }

    protected function title(): string { return 'Parabéns, concluiu o curso!'; }

    protected function message(): string
    {
        return "Concluiu todas as aulas do curso «{$this->course->title}». Continue a aprender!";
    }

    protected function actionUrl(): ?string { return '/courses'; }

    protected function actionText(): string { return 'Ver mais cursos'; }

    protected function extra(): array { return ['course_id' => $this->course->id]; }
}
