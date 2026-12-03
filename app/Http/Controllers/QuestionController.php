<?php

namespace App\Http\Controllers;

use App\Models\Answer;
use App\Models\Lesson;
use App\Models\Question;
use App\Notifications\NewAnswerNotification;
use App\Notifications\NewQuestionNotification;
use App\Notifications\Recipients;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;

/**
 * ❓ Dúvidas por aula. Quem tem acesso ao curso pode perguntar e responder;
 * o instrutor do curso vê as dúvidas sem resposta no seu painel (manage).
 */
class QuestionController extends Controller
{
    private const WITH = ['user:id,name,role', 'answers.user:id,name,role'];

    public function index(string $lessonId)
    {
        $lesson = Lesson::with('course')->findOrFail($lessonId);
        $this->authorizeAccess($lesson);

        return response()->json(
            $lesson->questions()->with(self::WITH)->latest()->get()
        );
    }

    public function store(Request $request, string $lessonId)
    {
        $lesson = Lesson::with('course')->findOrFail($lessonId);
        $this->authorizeAccess($lesson);

        $data = $request->validate(['body' => 'required|string|max:5000']);

        $question = $lesson->questions()->create([
            'user_id' => Auth::id(),
            'body' => $data['body'],
        ]);

        // Instrutor do curso é avisado a cada pergunta nova
        Notification::send(
            Recipients::courseInstructor($lesson->course, except: Auth::user()),
            new NewQuestionNotification($question->setRelations(['lesson' => $lesson, 'user' => Auth::user()]))
        );

        return response()->json($question->unsetRelation('lesson')->load(self::WITH), 201);
    }

    public function answer(Request $request, string $questionId)
    {
        $question = Question::with('lesson.course')->findOrFail($questionId);
        $this->authorizeAccess($question->lesson);

        $data = $request->validate(['body' => 'required|string|max:5000']);

        $answer = $question->answers()->create([
            'user_id' => Auth::id(),
            'body' => $data['body'],
        ]);
        $answer->setRelations(['question' => $question, 'user' => Auth::user()]);

        // Autor da pergunta (se não for ele a responder): "X respondeu à sua pergunta"
        if ((int) $question->user_id !== (int) Auth::id()) {
            $question->user->notify(new NewAnswerNotification($answer, isQuestionAuthor: true));
        }

        // Quem já participou na discussão + instrutor do curso
        Notification::send(Recipients::discussionFollowers($answer), new NewAnswerNotification($answer, isQuestionAuthor: false));

        return response()->json($answer->unsetRelation('question')->load('user:id,name,role'), 201);
    }

    /**
     * Apagar dúvida: autor, instrutor do curso ou admin.
     */
    public function destroy(string $questionId)
    {
        $question = Question::with('lesson.course')->findOrFail($questionId);
        $user = Auth::user();

        abort_unless(
            (int) $question->user_id === (int) $user->id || $user->canManageCourse($question->lesson->course),
            403,
            'Sem permissão'
        );

        $question->delete();

        return response()->json(['message' => 'Dúvida removida']);
    }

    /**
     * Apagar resposta: autor, instrutor do curso ou admin.
     */
    public function destroyAnswer(string $answerId)
    {
        $answer = Answer::with('question.lesson.course')->findOrFail($answerId);
        $user = Auth::user();

        abort_unless(
            (int) $answer->user_id === (int) $user->id || $user->canManageCourse($answer->question->lesson->course),
            403,
            'Sem permissão'
        );

        $answer->delete();

        return response()->json(['message' => 'Resposta removida']);
    }

    /**
     * Painel do instrutor/admin: dúvidas dos seus cursos. ?unanswered=1 para só as sem resposta.
     */
    public function manage(Request $request)
    {
        $user = Auth::user();

        return Question::with(['user:id,name', 'lesson:id,course_id,title', 'lesson.course:id,title,slug'])
            ->withCount('answers')
            ->when(!$user->isAdmin(), fn ($q) => $q->whereHas('lesson.course', fn ($c) => $c->where('instructor_id', $user->id)))
            ->when($request->boolean('unanswered'), fn ($q) => $q->doesntHave('answers'))
            ->latest()
            ->paginate(20);
    }

    private function authorizeAccess(Lesson $lesson): void
    {
        abort_unless(Auth::user()->canAccessCourse($lesson->course), 403, 'Precisa de estar inscrito neste curso');
    }
}
