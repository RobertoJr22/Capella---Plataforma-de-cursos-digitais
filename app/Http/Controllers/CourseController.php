<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Course;
use Illuminate\Support\Facades\Auth;

class CourseController extends Controller
{
    /**
     * Listar todos os cursos (público)
     */
    public function index()
    {
        return Course::with('lessons')->get();
    }

    /**
     * Criar novo curso (somente instrutor ou admin)
     */
    public function store(Request $request)
    {
        // Validação
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'thumbnail' => 'nullable|string',
        ]);

        // Apenas instrutor ou admin pode criar
        if (!in_array(Auth::user()->role, ['instructor', 'admin'])) {
            return response()->json(['error' => 'Sem permissão para criar cursos'], 403);
        }

        // Criar curso
        $course = Course::create([
            'title' => $request->title,
            'description' => $request->description,
            'thumbnail' => $request->thumbnail,
            'instructor_id' => Auth::id(), // 🔹 campo correto
        ]);

        return response()->json($course, 201);
    }

    /**
     * Detalhes de um curso (público)
     */
    public function show(string $id)
    {
        $course = Course::with('lessons')->findOrFail($id);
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

        if (Auth::user()->role !== 'admin') {
            return response()->json(['error' => 'Apenas administradores podem excluir cursos'], 403);
        }

        $course->delete();

        return response()->json(['message' => 'Curso removido com sucesso']);
    }
}
