<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LessonController extends Controller
{
    /**
     * 📋 Lista todas as aulas (públicas).
     */
    public function index()
    {
        $lessons = Lesson::with('course:id,title,instructor_id')->get();
        return response()->json($lessons);
    }

    /**
     * 👀 Mostra detalhes de uma aula específica.
     */
    public function show($id)
    {
        $lesson = Lesson::with('course:id,title,instructor_id')->find($id);

        if (!$lesson) {
            return response()->json(['message' => 'Aula não encontrada'], 404);
        }

        return response()->json($lesson);
    }

    /**
     * 🧱 Cria uma nova aula (somente instrutor do curso ou admin).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'video_url' => 'nullable|string',
            'attachment' => 'nullable|string',
            'order' => 'nullable|integer|min:1',
            'course_id' => 'required|exists:courses,id',
        ]);

        $course = Course::find($validated['course_id']);

        // 🔒 Verifica se é instrutor do curso ou admin
        if (Auth::user()->role !== 'admin' && $course->instructor_id !== Auth::id()) {
            return response()->json(['message' => 'Você não tem permissão para adicionar aulas neste curso'], 403);
        }

        $lesson = Lesson::create($validated);

        return response()->json([
            'message' => 'Aula criada com sucesso!',
            'lesson' => $lesson
        ], 201);
    }

    /**
     * ✏️ Atualiza uma aula existente.
     */
    public function update(Request $request, $id)
    {
        $lesson = Lesson::with('course')->find($id);

        if (!$lesson) {
            return response()->json(['message' => 'Aula não encontrada'], 404);
        }

        // 🔒 Permitir apenas admin ou o instrutor dono do curso
        if (Auth::user()->role !== 'admin' && $lesson->course->instructor_id !== Auth::id()) {
            return response()->json(['message' => 'Você não pode editar aulas de outro instrutor'], 403);
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string|nullable',
            'video_url' => 'sometimes|string|nullable',
            'attachment' => 'sometimes|string|nullable',
            'order' => 'sometimes|integer|min:1',
        ]);

        $lesson->update($validated);

        return response()->json([
            'message' => 'Aula atualizada com sucesso!',
            'lesson' => $lesson
        ]);
    }

    /**
     * ❌ Exclui uma aula (somente admin).
     */
    public function destroy($id)
    {
        $lesson = Lesson::find($id);

        if (!$lesson) {
            return response()->json(['message' => 'Aula não encontrada'], 404);
        }

        // 🔒 Apenas admin pode excluir
        if (Auth::user()->role !== 'admin') {
            return response()->json(['message' => 'Sem permissão para excluir aulas'], 403);
        }

        $lesson->delete();

        return response()->json(['message' => 'Aula excluída com sucesso!']);
    }
}
