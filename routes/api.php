<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\EnrollmentController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| Aqui estão todas as rotas da API do sistema de cursos.
| Algumas são públicas e outras exigem autenticação via Sanctum.
|--------------------------------------------------------------------------
*/

// 🔐 Autenticação pública
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// 📚 Cursos públicos
Route::get('courses', [CourseController::class, 'index']);
Route::get('courses/{id}', [CourseController::class, 'show']);

// 🔒 Rotas protegidas por autenticação
Route::middleware('auth:sanctum')->group(function () {

    // 👤 Sessão do usuário
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // 🎓 Cursos (restritos a instrutor/admin)
    Route::post('courses', [CourseController::class, 'store'])->middleware('role:instructor,admin');
    Route::put('courses/{id}', [CourseController::class, 'update'])->middleware('role:instructor,admin');
    Route::delete('courses/{id}', [CourseController::class, 'destroy'])->middleware('role:admin');

    // 🎥 Aulas (lessons)
    Route::get('lessons', [LessonController::class, 'index']);
    Route::get('lessons/{id}', [LessonController::class, 'show']);
    Route::post('lessons', [LessonController::class, 'store'])->middleware('role:instructor,admin');
    Route::put('lessons/{id}', [LessonController::class, 'update'])->middleware('role:instructor,admin');
    Route::delete('lessons/{id}', [LessonController::class, 'destroy'])->middleware('role:admin');

    // 🧾 Matrículas (enrollments)
    Route::get('enrollments', [EnrollmentController::class, 'index']); // listar matrículas
    Route::post('enrollments', [EnrollmentController::class, 'store']); // estudante se inscreve

    // Cancelar matrícula (estudante) - apenas se status = pending
    Route::delete('enrollments/{id}/cancel', [EnrollmentController::class, 'cancel'])
        ->middleware('role:student,admin');

    // Atualizar status da matrícula (instrutor/admin)
    Route::put('enrollments/{id}/status', [EnrollmentController::class, 'updateStatus'])
        ->middleware('role:instructor,admin');

    // Excluir matrícula (somente admin)
    Route::delete('enrollments/{id}', [EnrollmentController::class, 'destroy'])
        ->middleware('role:admin');
});
