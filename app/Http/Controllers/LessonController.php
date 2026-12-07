<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\User;
use App\Notifications\NewLessonNotification;
use App\Notifications\Recipients;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

class LessonController extends Controller
{
    private const VIDEO_RULES = 'nullable|file|mimetypes:video/mp4,video/webm,video/quicktime|max:512000'; // 500 MB
    private const ATTACHMENT_RULES = 'nullable|file|mimes:pdf,zip,ppt,pptx,doc,docx,xls,xlsx,txt,png,jpg,jpeg|max:51200'; // 50 MB

    /**
     * Lista as aulas a que o utilizador tem acesso.
     * - Admin: todas
     * - Instrutor: aulas dos seus cursos
     * - Estudante: aulas dos cursos onde tem matrícula activa/concluída
     * Filtro opcional: ?course_id=
     */
    public function index(Request $request)
    {
        $request->validate(['course_id' => 'nullable|integer']);
        $user = Auth::user();

        $query = Lesson::with('course:id,title,slug,instructor_id')
            ->orderBy('course_id')
            ->orderBy('order');

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->course_id);
        }

        if (!$user->isAdmin()) {
            $query->whereHas('course', function ($q) use ($user) {
                $q->where('instructor_id', $user->id)
                    ->orWhereIn('courses.id', Enrollment::select('course_id')
                        ->where('student_id', $user->id)
                        ->whereIn('status', Enrollment::ACTIVE_ACCESS_STATUSES));
            });
        }

        return response()->json($query->get());
    }

    /**
     * Mostra uma aula com os links do vídeo/material.
     * Aulas de amostra (is_preview) de cursos publicados são públicas;
     * as restantes exigem login e acesso ao curso.
     */
    public function show($id)
    {
        $lesson = Lesson::with('course:id,title,slug,instructor_id,status')->find($id);

        if (!$lesson) {
            return response()->json(['message' => 'Aula não encontrada'], 404);
        }

        $isPublicPreview = $lesson->is_preview && $lesson->course->isPublished();

        if (!$isPublicPreview) {
            /** @var User|null $user */
            $user = auth('sanctum')->user();

            if (!$user) {
                return response()->json(['message' => 'Entre na sua conta para ver esta aula.'], 401);
            }

            if (!$user->canAccessCourse($lesson->course)) {
                return response()->json(['message' => 'Precisa de estar inscrito neste curso para ver a aula'], 403);
            }
        }

        return response()->json($this->present($lesson));
    }

    /**
     * Cria uma aula (instrutor dono do curso ou admin). Pedido multipart para enviar ficheiros.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'course_id' => 'required|exists:courses,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:10000',
            'video_url' => 'nullable|url:http,https|max:2048',
            'video' => self::VIDEO_RULES,
            'attachment' => self::ATTACHMENT_RULES,
            'order' => 'nullable|integer|min:1',
            'is_preview' => 'sometimes|boolean',
        ]);

        $course = Course::find($validated['course_id']);

        if (!Auth::user()->canManageCourse($course)) {
            return response()->json(['message' => 'Não tem permissão para adicionar aulas a este curso'], 403);
        }

        $lesson = new Lesson(collect($validated)->only(['course_id', 'title', 'description', 'video_url', 'is_preview'])->all());
        $lesson->order = $validated['order'] ?? ((int) Lesson::where('course_id', $course->id)->max('order') + 1);

        if ($request->hasFile('video')) {
            $lesson->video_path = $this->storeFile($request->file('video'), $course, 'videos');
        }
        if ($request->hasFile('attachment')) {
            $lesson->attachment = $this->storeFile($request->file('attachment'), $course, 'attachments');
        }

        $lesson->save();

        if ($course->isPublished()) {
            Notification::send(Recipients::courseStudents($course), new NewLessonNotification($lesson->setRelation('course', $course)));
        }

        return response()->json([
            'message' => 'Aula criada',
            'lesson' => $this->present($lesson),
        ], 201);
    }

    /**
     * Atualiza uma aula. Com ficheiros: POST multipart com _method=PUT.
     * remove_video=1 / remove_attachment=1 apagam os ficheiros actuais.
     */
    public function update(Request $request, $id)
    {
        $lesson = Lesson::with('course')->find($id);

        if (!$lesson) {
            return response()->json(['message' => 'Aula não encontrada'], 404);
        }

        if (!Auth::user()->canManageCourse($lesson->course)) {
            return response()->json(['message' => 'Não pode editar aulas de outro instrutor'], 403);
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|nullable|string|max:10000',
            'video_url' => 'sometimes|nullable|url:http,https|max:2048',
            'video' => self::VIDEO_RULES,
            'attachment' => self::ATTACHMENT_RULES,
            'order' => 'sometimes|integer|min:1',
            'is_preview' => 'sometimes|boolean',
            'remove_video' => 'sometimes|boolean',
            'remove_attachment' => 'sometimes|boolean',
        ]);

        $lesson->fill(collect($validated)->only(['title', 'description', 'video_url', 'order', 'is_preview'])->all());

        if ($request->hasFile('video') || $request->boolean('remove_video')) {
            $this->deleteFile($lesson->video_path);
            $lesson->video_path = $request->hasFile('video')
                ? $this->storeFile($request->file('video'), $lesson->course, 'videos')
                : null;
        }

        if ($request->hasFile('attachment') || $request->boolean('remove_attachment')) {
            $this->deleteFile($lesson->attachment);
            $lesson->attachment = $request->hasFile('attachment')
                ? $this->storeFile($request->file('attachment'), $lesson->course, 'attachments')
                : null;
        }

        $lesson->save();

        return response()->json([
            'message' => 'Aula atualizada',
            'lesson' => $this->present($lesson),
        ]);
    }

    /**
     * Exclui uma aula (instrutor dono do curso ou admin).
     */
    public function destroy($id)
    {
        $lesson = Lesson::with('course')->find($id);

        if (!$lesson) {
            return response()->json(['message' => 'Aula não encontrada'], 404);
        }

        if (!Auth::user()->canManageCourse($lesson->course)) {
            return response()->json(['message' => 'Sem permissão para apagar esta aula'], 403);
        }

        $this->deleteFile($lesson->video_path);
        $this->deleteFile($lesson->attachment);
        $lesson->delete();

        return response()->json(['message' => 'Aula apagada']);
    }

    /**
     * Entrega o vídeo/material através de um URL assinado e temporário (ver Lesson::mediaUrls).
     * O vídeo é servido com suporte a "Range" para o leitor poder avançar/recuar.
     */
    public function media(Request $request, Lesson $lesson, string $type)
    {
        // link pedido noutra rede (ex.: colado num site de downloads): recusado
        abort_unless(hash_equals(Lesson::viewerKey($request->ip()), (string) $request->query('v')), 403, 'Este link de vídeo já não é válido. Abra a aula outra vez na plataforma.');

        // vídeo incorporado ou aberto a partir de outro site: recusado
        abort_if($this->fromOtherSite($request), 403, 'O vídeo só pode ser visto na plataforma.');

        $path = $type === 'video' ? $lesson->video_path : $lesson->attachment;

        abort_unless($path && Storage::exists($path), 404);

        $headers = [
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'X-Robots-Tag' => 'noindex, nofollow',
        ];

        $response = $type === 'video'
            ? response()->file(Storage::path($path), $headers + ['Content-Disposition' => 'inline'])
            : response()->download(Storage::path($path), basename($path), $headers);

        // o ficheiro não deve ficar guardado em caches intermédias
        $response->setPrivate();

        return $response;
    }

    /** O pedido veio de uma página de outro site? (Referer/Origin de um domínio que não é o da plataforma) */
    private function fromOtherSite(Request $request): bool
    {
        $source = $request->headers->get('Origin') ?: $request->headers->get('Referer');
        if (!$source) {
            return false;
        }

        $host = strtolower((string) parse_url($source, PHP_URL_HOST));
        $allowed = array_filter([
            strtolower($request->getHost()),
            strtolower((string) parse_url((string) config('app.frontend_url'), PHP_URL_HOST)),
            strtolower((string) parse_url((string) config('app.url'), PHP_URL_HOST)),
        ]);
        if (app()->environment('local', 'testing')) {
            $allowed = array_merge($allowed, ['localhost', '127.0.0.1']);
        }

        return $host === '' || !in_array($host, $allowed, true);
    }

    private function present(Lesson $lesson): array
    {
        return $lesson->toArray() + $lesson->mediaUrls();
    }

    private function storeFile(UploadedFile $file, Course $course, string $folder): string
    {
        // Disco por omissão ("local") é privado: storage/app/private
        return $file->store("courses/{$course->id}/{$folder}");
    }

    private function deleteFile(?string $path): void
    {
        if ($path) {
            Storage::delete($path);
        }
    }
}
