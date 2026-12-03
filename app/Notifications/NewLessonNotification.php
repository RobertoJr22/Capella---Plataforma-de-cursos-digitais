<?php

namespace App\Notifications;

use App\Models\Lesson;

/** 🎬 Estudantes do curso: nova aula disponível (só no sininho). */
class NewLessonNotification extends AppNotification
{
    protected bool $mail = false;

    public function __construct(private Lesson $lesson) {}

    public function type(): string { return 'new_lesson'; }

    protected function title(): string { return "Nova aula em «{$this->lesson->course->title}»"; }

    protected function message(): string { return "Já está disponível a aula «{$this->lesson->title}»."; }

    protected function actionUrl(): ?string { return "/learn/{$this->lesson->course->slug}/lessons/{$this->lesson->id}"; }

    protected function extra(): array
    {
        return ['course_id' => $this->lesson->course_id, 'lesson_id' => $this->lesson->id];
    }
}
