<?php

namespace App\Notifications;

use App\Models\Enrollment;

/** 🔐 Estudante: o admin retirou, devolveu ou concluiu o acesso a um curso. */
class EnrollmentStatusChangedNotification extends AppNotification
{
    public function __construct(private Enrollment $enrollment) {}

    public function type(): string { return 'enrollment_status_changed'; }

    protected function title(): string
    {
        return match ($this->enrollment->status) {
            Enrollment::STATUS_REVOKED => 'Acesso a um curso retirado',
            Enrollment::STATUS_COMPLETED => 'Curso marcado como concluído',
            default => 'Acesso a um curso reactivado',
        };
    }

    protected function message(): string
    {
        $course = $this->enrollment->course->title;

        return match ($this->enrollment->status) {
            Enrollment::STATUS_REVOKED => "O seu acesso ao curso «{$course}» foi retirado pela organização. Em caso de dúvida, contacte-nos.",
            Enrollment::STATUS_COMPLETED => "O curso «{$course}» foi marcado como concluído.",
            default => "Voltou a ter acesso ao curso «{$course}».",
        };
    }

    protected function actionUrl(): ?string
    {
        return $this->enrollment->status === Enrollment::STATUS_REVOKED
            ? '/my-courses'
            : "/learn/{$this->enrollment->course->slug}";
    }

    protected function extra(): array { return ['course_id' => $this->enrollment->course_id]; }
}
