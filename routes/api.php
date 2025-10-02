<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\EnrollmentController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Rotas públicas de cursos
Route::get('courses', [CourseController::class, 'index']);
Route::get('courses/{id}', [CourseController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {

    // Autenticação
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Cursos (restritos)
    Route::post('courses', [CourseController::class, 'store'])->middleware('role:instructor,admin');
    Route::put('courses/{id}', [CourseController::class, 'update'])->middleware('role:instructor,admin');
    Route::delete('courses/{id}', [CourseController::class, 'destroy'])->middleware('role:admin');

    // Aulas
    Route::apiResource('lessons', LessonController::class);

    // Matrículas
    Route::post('enrollments', [EnrollmentController::class, 'store']); // inscrever aluno
    Route::get('enrollments', [EnrollmentController::class, 'index']);  // listar minhas inscrições
});
