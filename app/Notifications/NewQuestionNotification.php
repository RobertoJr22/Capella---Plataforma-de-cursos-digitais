<?php

namespace App\Notifications;

use App\Models\Question;

/** ❓ Instrutor: um aluno fez uma pergunta numa aula do seu curso. */
class NewQuestionNotification extends AppNotification
{
    public function __construct(private Question $question) {}

    public function type(): string { return 'new_question'; }

    protected function title(): string { return "Nova pergunta em «{$this->question->lesson->title}»"; }

    protected function message(): string
    {
        return "{$this->question->user->name} perguntou: " . str($this->question->body)->limit(200);
    }

    protected function actionUrl(): ?string
    {
        $lesson = $this->question->lesson;

        return "/learn/{$lesson->course->slug}/lessons/{$lesson->id}?question={$this->question->id}";
    }

    protected function actionText(): string { return 'Responder'; }

    protected function extra(): array
    {
        return [
            'course_id' => $this->question->lesson->course_id,
            'lesson_id' => $this->question->lesson_id,
            'question_id' => $this->question->id,
        ];
    }
}
