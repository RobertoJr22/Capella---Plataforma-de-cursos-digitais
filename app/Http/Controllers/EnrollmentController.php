<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Enrollment;
use App\Models\Course;
use Illuminate\Support\Facades\Auth;

class EnrollmentController extends Controller
{
    /**
     * Listar matrículas
     * - Admin e instrutor: todas as matrículas
     * - Estudante: apenas as dele
     */
    public function index()
    {
        $user = Auth::user();

        if ($user->role === 'admin') {
            $enrollments = Enrollment::with(['student', 'course'])->get();
        } elseif ($user->role === 'instructor') {
            $enrollments = Enrollment::with(['student', 'course'])
                ->whereHas('course', function ($query) use ($user) {
                    $query->where('instructor_id', $user->id);
                })->get();
        } else {
            // estudante
            $enrollments = Enrollment::with('course')
                ->where('student_id', $user->id)
                ->get();
        }

        return response()->json($enrollments);
    }

    /**
     * Criar uma matrícula (estudante se inscreve em curso)
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        if ($user->role !== 'student') {
            return response()->json(['message' => 'Apenas estudantes podem se matricular'], 403);
        }

        $request->validate([
            'course_id' => 'required|exists:courses,id',
        ]);

        // Verifica se já existe matrícula (a tabela tem unique student_id+course_id)
        $existing = Enrollment::where('student_id', $user->id)
            ->where('course_id', $request->course_id)
            ->first();

        if ($existing && $existing->status !== 'canceled') {
            return response()->json(['message' => 'Já está matriculado neste curso'], 400);
        }

        if ($existing) {
            // Matrícula cancelada anteriormente: reactiva como pendente
            $existing->update(['status' => 'pending']);
            $enrollment = $existing;
        } else {
            $enrollment = Enrollment::create([
                'student_id' => $user->id,
                'course_id' => $request->course_id,
                'status' => 'pending',
            ]);
        }

        return response()->json([
            'message' => 'Matrícula criada com sucesso!',
            'enrollment' => $enrollment
        ], 201);
    }

    /**
     * Cancelar matrícula (apenas se estiver pendente)
     */
    public function cancel($id)
    {
        $user = Auth::user();
        $enrollment = Enrollment::findOrFail($id);

        if ($user->id !== $enrollment->student_id && $user->role !== 'admin') {
            return response()->json(['message' => 'Sem permissão'], 403);
        }

        if ($enrollment->status !== 'pending') {
            return response()->json(['message' => 'Não é possível cancelar uma matrícula já confirmada'], 400);
        }

        // 🔹 Apenas marca como cancelada, não apaga
        $enrollment->update(['status' => 'canceled']);

        return response()->json(['message' => 'Matrícula cancelada com sucesso']);
    }


    /**
     * Atualizar status (admin ou instrutor)
     */
    public function updateStatus(Request $request, $id)
    {
        $user = Auth::user();
        $enrollment = Enrollment::findOrFail($id);

        if (!in_array($user->role, ['admin', 'instructor'])) {
            return response()->json(['message' => 'Sem permissão para alterar status'], 403);
        }

        $request->validate([
            'status' => 'required|in:pending,enrolled,completed',
        ]);

        // Se for instrutor, só pode alterar status dos cursos dele
        if ($user->role === 'instructor') {
            if ($enrollment->course->instructor_id !== $user->id) {
                return response()->json(['message' => 'Você não pode alterar matrículas de outro instrutor'], 403);
            }
        }

        $enrollment->update(['status' => $request->status]);

        return response()->json(['message' => 'Status atualizado com sucesso', 'enrollment' => $enrollment]);
    }

    /**
     * Excluir matrícula (apenas admin)
     */
    public function destroy($id)
    {
        $user = Auth::user();

        if ($user->role !== 'admin') {
            return response()->json(['message' => 'Apenas administradores podem remover matrículas'], 403);
        }

        $enrollment = Enrollment::findOrFail($id);
        $enrollment->delete();

        return response()->json(['message' => 'Matrícula excluída com sucesso']);
    }
}
