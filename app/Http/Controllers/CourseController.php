<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Course;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class CourseController extends Controller
{
    /**
     * Relações carregadas nas rotas públicas: só o "índice" das aulas,
     * sem video_url/attachment (conteúdo reservado a matriculados).
     */
    private const PUBLIC_RELATIONS = [
        'instructor:id,name',
        'lessons:id,course_id,title,order',
    ];

    /**
     * Listar todos os cursos (público)
     */
    public function index()
    {
        return Course::with(self::PUBLIC_RELATIONS)->get();
    }

    /**
     * Criar novo curso (somente instrutor ou admin)
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        // 🔹 Validação (admin tem de indicar um instrutor válido; para instrutor o campo é ignorado)
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'thumbnail' => 'nullable|string',
            'instructor_id' => $user->role === 'admin'
                ? ['required', Rule::exists('users', 'id')->whereIn('role', ['instructor', 'admin'])]
                : ['nullable'],
        ]);

        // 🔹 Apenas instrutor ou admin pode criar
        if (!in_array($user->role, ['instructor', 'admin'])) {
            return response()->json(['error' => 'Sem permissão para criar cursos'], 403);
        }

        // 🔹 Se for admin, ele pode escolher o instrutor. Se for instrutor, é ele mesmo.
        $instructorId = $user->role === 'admin'
            ? $request->instructor_id // admin define o instrutor
            : $user->id; // instrutor comum cria o próprio curso

        // 🔹 Criar o curso
        $course = Course::create([
            'title' => $request->title,
            'description' => $request->description,
            'thumbnail' => $request->thumbnail,
            'instructor_id' => $instructorId,
        ]);

        return response()->json([
            'message' => 'Curso criado com sucesso',
            'course' => $course
        ], 201);
    }


    /**
     * Detalhes de um curso (público)
     */
    public function show(string $id)
    {
        $course = Course::with(self::PUBLIC_RELATIONS)->findOrFail($id);
        return $course;
    }

    /**
     * Atualizar curso (somente instrutor dono ou admin)
     */
    public function update(Request $request, string $id)
    {
        $course = Course::findOrFail($id);

        // apenas dono (instrutor criador) ou admin pode editar
        if ($course->instructor_id !== Auth::id() && Auth::user()->role !== 'admin') {
            return response()->json(['error' => 'Sem permissão'], 403);
        }

        $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'thumbnail' => 'nullable|string',
        ]);

        $course->update($request->only(['title', 'description', 'thumbnail']));

        return $course;
    }

    /**
     * Remover curso (somente admin)
     */
public function destroy(string $id)
{
    $course = Course::findOrFail($id);

    // Apenas admin pode excluir curso
    if (Auth::user()->role !== 'admin') {
        return response()->json(['error' => 'Sem permissão'], 403);
    }

    // Impedir exclusão se houver matrículas ativas (pending, enrolled, completed)
    $hasActiveEnrollments = $course->students()
        ->wherePivotIn('status', ['pending', 'enrolled', 'completed'])
        ->exists();

        if ($hasActiveEnrollments) {
            return response()->json([
                'message' => 'Não é possível excluir este curso pois há alunos matriculados ou pendentes.'
            ], 400);
        }

        $course->delete();

        return response()->json(['message' => 'Curso removido com sucesso']);
    }

}
