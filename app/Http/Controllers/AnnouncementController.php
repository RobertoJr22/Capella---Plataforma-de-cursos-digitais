<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * 📢 Avisos do instrutor/admin para os alunos de um curso.
 */
class AnnouncementController extends Controller
{
    public function index(string $courseId)
    {
        $course = Course::findOrFail($courseId);

        abort_unless(Auth::user()->canAccessCourse($course), 403, 'Precisa de estar inscrito neste curso');

        return response()->json(
            $course->announcements()->with('user:id,name')->latest()->get()
        );
    }

    public function store(Request $request, string $courseId)
    {
        $course = Course::findOrFail($courseId);

        abort_unless(Auth::user()->canManageCourse($course), 403, 'Sem permissão');

        $data = $request->validate([
            'title' => 'required|string|max:255',
            'body' => 'required|string|max:10000',
        ]);

        $announcement = $course->announcements()->create($data + ['user_id' => Auth::id()]);

        return response()->json($announcement->load('user:id,name'), 201);
    }

    public function destroy(string $id)
    {
        $announcement = Announcement::with('course')->findOrFail($id);

        abort_unless(Auth::user()->canManageCourse($announcement->course), 403, 'Sem permissão');

        $announcement->delete();

        return response()->json(['message' => 'Aviso removido']);
    }
}
