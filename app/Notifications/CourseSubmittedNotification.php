<?php

namespace App\Notifications;

use App\Models\Course;

/** 📨 Admin: instrutor enviou um curso para revisão. */
class CourseSubmittedNotification extends AppNotification
{
    public function __construct(private Course $course) {}

    public function type(): string { return 'course_submitted'; }

    protected function title(): string { return "Curso para rever: «{$this->course->title}»"; }

    protected function message(): string
    {
        return "{$this->course->instructor->name} enviou o curso «{$this->course->title}» para revisão. Reveja o conteúdo, defina o preço e publique.";
    }

    protected function actionUrl(): ?string { return "/admin/courses/{$this->course->id}"; }

    protected function actionText(): string { return 'Rever curso'; }

    protected function extra(): array { return ['course_id' => $this->course->id]; }
}
