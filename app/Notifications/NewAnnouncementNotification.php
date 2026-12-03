<?php

namespace App\Notifications;

use App\Models\Announcement;

/** 📢 Estudantes do curso: novo aviso do instrutor. */
class NewAnnouncementNotification extends AppNotification
{
    public function __construct(private Announcement $announcement) {}

    public function type(): string { return 'new_announcement'; }

    protected function title(): string
    {
        return "Novo aviso em «{$this->announcement->course->title}»: {$this->announcement->title}";
    }

    protected function message(): string
    {
        return "{$this->announcement->user->name} publicou um aviso: " . str($this->announcement->body)->limit(200);
    }

    protected function actionUrl(): ?string { return "/learn/{$this->announcement->course->slug}?tab=announcements"; }

    protected function actionText(): string { return 'Ler aviso'; }

    protected function extra(): array
    {
        return ['course_id' => $this->announcement->course_id, 'announcement_id' => $this->announcement->id];
    }
}
