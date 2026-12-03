<?php

namespace App\Notifications;

use App\Models\Answer;

/**
 * 💬 Nova resposta numa discussão:
 *  - autor da pergunta: "X respondeu à sua pergunta"
 *  - quem já participou / instrutor do curso: "X respondeu numa discussão que acompanha"
 */
class NewAnswerNotification extends AppNotification
{
    public function __construct(private Answer $answer, private bool $isQuestionAuthor) {}

    public function type(): string
    {
        return $this->isQuestionAuthor ? 'question_answered' : 'discussion_reply';
    }

    protected function title(): string
    {
        $who = $this->answer->user->name;
        $lesson = $this->answer->question->lesson->title;

        return $this->isQuestionAuthor
            ? "{$who} respondeu à sua pergunta"
            : "{$who} respondeu numa discussão em «{$lesson}»";
    }

    protected function message(): string
    {
        return (string) str($this->answer->body)->limit(200);
    }

    protected function actionUrl(): ?string
    {
        $question = $this->answer->question;

        return "/learn/{$question->lesson->course->slug}/lessons/{$question->lesson_id}?question={$question->id}";
    }

    protected function actionText(): string { return 'Ver resposta'; }

    protected function extra(): array
    {
        return [
            'course_id' => $this->answer->question->lesson->course_id,
            'lesson_id' => $this->answer->question->lesson_id,
            'question_id' => $this->answer->question_id,
            'answer_id' => $this->answer->id,
            'answered_by_role' => $this->answer->user->role,
        ];
    }
}
