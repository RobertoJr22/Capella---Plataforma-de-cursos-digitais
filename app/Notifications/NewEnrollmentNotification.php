<?php

namespace App\Notifications;

use App\Models\Enrollment;

/** 🙋 Instrutor: novo aluno num curso seu (só no sininho). */
class NewEnrollmentNotification extends AppNotification
{
    protected bool $mail = false;

    public function __construct(private Enrollment $enrollment) {}

    public function type(): string { return 'new_enrollment'; }

    protected function title(): string { return "Novo aluno em «{$this->enrollment->course->title}»"; }

    protected function message(): string
    {
        return "{$this->enrollment->student->name} inscreveu-se no curso.";
    }

    protected function actionUrl(): ?string { return "/instructor/courses/{$this->enrollment->course_id}/students"; }

    protected function extra(): array
    {
        return ['course_id' => $this->enrollment->course_id, 'enrollment_id' => $this->enrollment->id];
    }
}
