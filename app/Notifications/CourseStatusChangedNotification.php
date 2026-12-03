<?php

namespace App\Notifications;

use App\Models\Course;

/** 📣 Instrutor: o admin publicou ou retirou da loja um curso seu. */
class CourseStatusChangedNotification extends AppNotification
{
    public function __construct(private Course $course) {}

    public function type(): string
    {
        return $this->course->isPublished() ? 'course_published' : 'course_unpublished';
    }

    protected function title(): string
    {
        return $this->course->isPublished()
            ? "Curso publicado: «{$this->course->title}»"
            : "Curso devolvido para rascunho: «{$this->course->title}»";
    }

    protected function message(): string
    {
        if (!$this->course->isPublished()) {
            return 'O curso foi retirado da loja e voltou a rascunho. Fale com o administrador para saber o que ajustar.';
        }

        return 'O seu curso já está visível na loja'
            . ($this->course->is_free ? ' (gratuito).' : ' por ' . self::kz($this->course->price) . '.');
    }

    protected function actionUrl(): ?string { return "/instructor/courses/{$this->course->id}"; }

    protected function extra(): array { return ['course_id' => $this->course->id]; }
}
