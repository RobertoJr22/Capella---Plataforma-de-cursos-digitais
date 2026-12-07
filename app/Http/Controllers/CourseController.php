<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\User;
use App\Notifications\CourseStatusChangedNotification;
use App\Notifications\CourseSubmittedNotification;
use App\Notifications\Recipients;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class CourseController extends Controller
{
    /**
     * Relações carregadas nas rotas públicas: só o "índice" das aulas,
     * sem video_url/ficheiros (conteúdo reservado a quem tem acesso).
     */
    private const PUBLIC_RELATIONS = [
        'instructor:id,name',
        'lessons:id,course_id,title,order,is_preview',
    ];

    /**
     * Loja: cursos publicados (público). Filtros: ?q=texto, ?free=1, ?per_page=
     */
    public function index(Request $request)
    {
        $request->validate(['q' => 'nullable|string|max:100', 'free' => 'nullable|boolean', 'per_page' => 'nullable|integer']);

        return Course::published()
            ->with(self::PUBLIC_RELATIONS)
            ->withCount('lessons')
            ->when($request->filled('q'), fn ($q) => $q->where('title', 'like', '%' . $request->q . '%'))
            ->when($request->boolean('free'), fn ($q) => $q->where('price', '<=', 0))
            ->latest('published_at')
            ->paginate(min(max((int) $request->query('per_page', 12), 1), 50));
    }

    /**
     * Detalhes de um curso por id ou slug (público).
     * Rascunhos só são visíveis para o instrutor dono e para o admin.
     * Se o pedido trouxer token, inclui a matrícula e a encomenda em aberto do utilizador.
     */
    public function show(string $idOrSlug)
    {
        $course = Course::with(self::PUBLIC_RELATIONS)
            ->withCount('lessons')
            ->where(ctype_digit($idOrSlug) ? 'id' : 'slug', $idOrSlug)
            ->firstOrFail();

        /** @var User|null $user */
        $user = auth('sanctum')->user();

        if (!$course->isPublished() && !($user && $user->canManageCourse($course))) {
            abort(404);
        }

        $data = $course->toArray();

        if ($user) {
            $data['enrollment'] = Enrollment::where('student_id', $user->id)
                ->where('course_id', $course->id)
                ->first(['id', 'status', 'completed_at']);

            $data['open_order'] = Order::where('user_id', $user->id)
                ->where('course_id', $course->id)
                ->whereIn('status', Order::OPEN_STATUSES)
                ->first(['id', 'reference', 'status', 'amount', 'payment_method']);
        }

        return response()->json($data);
    }

    /**
     * Painel: cursos que o utilizador gere (instrutor: os seus; admin: todos). Filtro ?status=
     */
    public function manage(Request $request)
    {
        $request->validate(['status' => 'nullable|string|max:100']);
        $user = Auth::user();

        return Course::with('instructor:id,name')
            ->withCount(['lessons', 'enrollments'])
            ->when(!$user->isAdmin(), fn ($q) => $q->where('instructor_id', $user->id))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->status))
            ->latest()
            ->paginate(20);
    }

    /**
     * Criar curso (instrutor ou admin). Começa sempre como rascunho.
     * Só o admin pode definir o preço e escolher o instrutor.
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        $rules = [
            'title' => 'required|string|max:255',
            'description' => 'required|string|max:10000',
            'thumbnail' => 'nullable|image|max:2048',
        ];

        if ($user->isAdmin()) {
            $rules['instructor_id'] = ['required', Rule::exists('users', 'id')->whereIn('role', ['instructor', 'admin'])];
            $rules['price'] = 'nullable|numeric|min:0|max:100000000';
        }

        $data = $request->validate($rules);

        $course = new Course([
            'title' => $data['title'],
            'description' => $data['description'],
        ]);
        $course->instructor_id = $user->isAdmin() ? $data['instructor_id'] : $user->id;
        $course->price = $user->isAdmin() ? ($data['price'] ?? 0) : 0;
        $course->status = Course::STATUS_DRAFT;

        if ($request->hasFile('thumbnail')) {
            $course->thumbnail = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $course->save();

        return response()->json([
            'message' => 'Curso criado como rascunho',
            'course' => $course,
        ], 201);
    }

    /**
     * Atualizar curso. Instrutor dono: título, descrição, imagem. Admin: também preço e instrutor.
     * Nota: com upload de imagem, o frontend deve enviar POST com _method=PUT (multipart).
     */
    public function update(Request $request, string $id)
    {
        $course = Course::findOrFail($id);
        $user = Auth::user();

        if (!$user->canManageCourse($course)) {
            return response()->json(['error' => 'Sem permissão'], 403);
        }

        $rules = [
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string|max:10000',
            'thumbnail' => 'nullable|image|max:2048',
        ];

        if ($user->isAdmin()) {
            $rules['price'] = 'sometimes|numeric|min:0|max:100000000';
            $rules['instructor_id'] = ['sometimes', Rule::exists('users', 'id')->whereIn('role', ['instructor', 'admin'])];
        }

        $data = $request->validate($rules);

        $course->fill(collect($data)->only(['title', 'description'])->all());

        if ($user->isAdmin()) {
            if (array_key_exists('price', $data)) {
                $course->price = $data['price'];
            }
            if (array_key_exists('instructor_id', $data)) {
                $course->instructor_id = $data['instructor_id'];
            }
        }

        if ($request->hasFile('thumbnail')) {
            if ($course->thumbnail) {
                Storage::disk('public')->delete($course->thumbnail);
            }
            $course->thumbnail = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $course->save();

        return response()->json($course);
    }

    /**
     * Instrutor envia o rascunho para revisão do admin.
     */
    public function submit(string $id)
    {
        $course = Course::withCount('lessons')->findOrFail($id);

        if (!Auth::user()->canManageCourse($course)) {
            return response()->json(['error' => 'Sem permissão'], 403);
        }

        if ($course->status !== Course::STATUS_DRAFT) {
            return response()->json(['message' => 'Só cursos em rascunho podem ser enviados para revisão'], 400);
        }

        if ($course->lessons_count === 0) {
            return response()->json(['message' => 'Adicione pelo menos uma aula antes de enviar para revisão'], 400);
        }

        $course->update(['status' => Course::STATUS_IN_REVIEW]);

        Notification::send(
            Recipients::admins(except: Auth::user()),
            new CourseSubmittedNotification($course->load('instructor'))
        );

        return response()->json(['message' => 'Curso enviado para revisão', 'course' => $course]);
    }

    /**
     * Admin publica o curso (fica visível e à venda). Pode definir o preço no mesmo pedido.
     */
    public function publish(Request $request, string $id)
    {
        $course = Course::withCount('lessons')->findOrFail($id);

        $data = $request->validate(['price' => 'sometimes|numeric|min:0|max:100000000']);

        if ($course->lessons_count === 0) {
            return response()->json(['message' => 'O curso não tem aulas'], 400);
        }

        if (array_key_exists('price', $data)) {
            $course->price = $data['price'];
        }

        $course->status = Course::STATUS_PUBLISHED;
        $course->published_at ??= now();
        $course->save();

        Notification::send(Recipients::courseInstructor($course, except: Auth::user()), new CourseStatusChangedNotification($course));

        return response()->json(['message' => 'Curso publicado', 'course' => $course]);
    }

    /**
     * Admin retira o curso da loja (volta a rascunho). Quem já comprou mantém o acesso.
     */
    public function unpublish(string $id)
    {
        $course = Course::findOrFail($id);
        $wasDraft = $course->status === Course::STATUS_DRAFT;
        $course->update(['status' => Course::STATUS_DRAFT]);

        if (!$wasDraft) {
            Notification::send(Recipients::courseInstructor($course, except: Auth::user()), new CourseStatusChangedNotification($course));
        }

        return response()->json(['message' => 'Curso retirado da loja (rascunho)', 'course' => $course]);
    }

    /**
     * Remover curso (somente admin), apenas se nunca teve matrículas nem encomendas.
     */
    public function destroy(string $id)
    {
        $course = Course::findOrFail($id);

        if ($course->enrollments()->exists() || $course->orders()->exists()) {
            return response()->json([
                'message' => 'Não é possível apagar este curso porque tem matrículas ou encomendas. Retire-o da loja em vez disso.',
            ], 400);
        }

        if ($course->thumbnail) {
            Storage::disk('public')->delete($course->thumbnail);
        }

        $course->delete(); // aulas apagadas em cascata

        Storage::deleteDirectory("courses/{$course->id}"); // vídeos e materiais das aulas

        return response()->json(['message' => 'Curso apagado']);
    }
}
