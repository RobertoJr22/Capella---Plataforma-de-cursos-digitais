<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\EnrollmentController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\LessonProgressController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\QuestionController;

/*
|--------------------------------------------------------------------------
| API Routes — KAPELLA (plataforma de venda de cursos)
|--------------------------------------------------------------------------
| Papéis:
|  - student:    compra/inscreve-se em cursos, assiste às aulas, faz perguntas
|  - instructor: cria cursos (rascunho), aulas e materiais, responde a dúvidas, publica avisos
|  - admin:      publica cursos e define preços, confirma pagamentos, gere contas
|--------------------------------------------------------------------------
*/

// 🔐 Autenticação pública (o registo cria sempre estudantes)
// throttle: limita tentativas por minuto (protege contra força bruta e spam de emails)
Route::middleware('throttle:20,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

// 🛒 Loja (público; com token mostra também a matrícula/encomenda do utilizador)
Route::get('courses', [CourseController::class, 'index']);
Route::get('courses/{course}', [CourseController::class, 'show']); // id ou slug
Route::get('lessons/{id}', [LessonController::class, 'show']);     // amostras são públicas
Route::get('payment-methods', [OrderController::class, 'paymentMethods']);

// 🏛️ Portfólio do atelier (público)
Route::get('portfolio', [ProjectController::class, 'index']);
Route::get('portfolio/{slug}', [ProjectController::class, 'show']);

// ✉️ Fale connosco (público)
Route::get('contact/subjects', [ContactController::class, 'subjects']);
Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:5,1');

// 🎬 Vídeos/materiais através de URL assinado e temporário (gerado em lessons/{id})
Route::get('lessons/{lesson}/media/{type}', [LessonController::class, 'media'])
    ->whereIn('type', ['video', 'attachment'])
    ->middleware('signed')
    ->name('lessons.media');

// 🔒 Rotas protegidas por autenticação
Route::middleware('auth:sanctum')->group(function () {

    // 👤 Sessão do usuário
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [AuthController::class, 'updateProfile']);
    Route::put('/me/password', [AuthController::class, 'changePassword']);

    // 🔔 Notificações
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::get('notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('notifications/read-all', [NotificationController::class, 'markAllAsRead']);
    Route::post('notifications/{id}/read', [NotificationController::class, 'markAsRead']);
    Route::delete('notifications/{id}', [NotificationController::class, 'destroy']);

    // 🎓 Gestão de cursos (instrutor: os seus; admin: todos)
    Route::middleware('role:instructor,admin')->group(function () {
        Route::get('manage/courses', [CourseController::class, 'manage']);
        Route::post('courses', [CourseController::class, 'store']);
        Route::put('courses/{id}', [CourseController::class, 'update']);
        Route::post('courses/{id}/submit', [CourseController::class, 'submit']);
        Route::get('manage/questions', [QuestionController::class, 'manage']);
    });

    Route::middleware('role:admin')->group(function () {
        Route::post('courses/{id}/publish', [CourseController::class, 'publish']);
        Route::post('courses/{id}/unpublish', [CourseController::class, 'unpublish']);
        Route::delete('courses/{id}', [CourseController::class, 'destroy']);
    });

    // 🎥 Aulas
    Route::get('lessons', [LessonController::class, 'index']);
    Route::middleware('role:instructor,admin')->group(function () {
        Route::post('lessons', [LessonController::class, 'store']);
        Route::put('lessons/{id}', [LessonController::class, 'update']);
        Route::delete('lessons/{id}', [LessonController::class, 'destroy']);
    });

    // ✔️ Progresso
    Route::get('courses/{course}/progress', [LessonProgressController::class, 'show']);
    Route::post('lessons/{id}/complete', [LessonProgressController::class, 'complete']);
    Route::delete('lessons/{id}/complete', [LessonProgressController::class, 'uncomplete']);

    // ❓ Dúvidas
    Route::get('lessons/{id}/questions', [QuestionController::class, 'index']);
    Route::post('lessons/{id}/questions', [QuestionController::class, 'store']);
    Route::post('questions/{id}/answers', [QuestionController::class, 'answer']);
    Route::delete('questions/{id}', [QuestionController::class, 'destroy']);
    Route::delete('answers/{id}', [QuestionController::class, 'destroyAnswer']);

    // 📢 Avisos
    Route::get('courses/{course}/announcements', [AnnouncementController::class, 'index']);
    Route::post('courses/{course}/announcements', [AnnouncementController::class, 'store'])->middleware('role:instructor,admin');
    Route::delete('announcements/{id}', [AnnouncementController::class, 'destroy'])->middleware('role:instructor,admin');

    // 🧾 Matrículas
    Route::get('enrollments', [EnrollmentController::class, 'index']);
    Route::post('courses/{course}/enroll', [EnrollmentController::class, 'enrollFree'])->middleware('role:student');
    Route::put('enrollments/{id}/status', [EnrollmentController::class, 'updateStatus'])->middleware('role:admin');
    Route::delete('enrollments/{id}', [EnrollmentController::class, 'destroy'])->middleware('role:admin');

    // 💳 Encomendas (compra de cursos pagos)
    Route::get('orders', [OrderController::class, 'index']);
    Route::post('orders', [OrderController::class, 'store'])->middleware('role:student');
    Route::get('orders/{id}', [OrderController::class, 'show']);
    Route::post('orders/{id}/proof', [OrderController::class, 'uploadProof'])->middleware('role:student');
    Route::get('orders/{id}/proof', [OrderController::class, 'proof']);
    Route::post('orders/{id}/cancel', [OrderController::class, 'cancel']);
    Route::get('orders/{id}/invoice', [OrderController::class, 'invoice']);
    Route::middleware('role:admin')->group(function () {
        Route::post('orders/{id}/approve', [OrderController::class, 'approve']);
        Route::post('orders/{id}/reject', [OrderController::class, 'reject']);
        Route::post('orders/{id}/invoice', [OrderController::class, 'attachInvoice']);
    });

    // 👥 Administração de contas
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('stats', AdminDashboardController::class);
        Route::get('contact-messages', [ContactController::class, 'index']);
        Route::get('contact-messages/{contactMessage}', [ContactController::class, 'show']);
        Route::put('contact-messages/{contactMessage}', [ContactController::class, 'update']);
        Route::get('users', [AdminUserController::class, 'index']);
        Route::post('users', [AdminUserController::class, 'store']);
        Route::put('users/{user}', [AdminUserController::class, 'update']);

        Route::get('projects', [ProjectController::class, 'manage']);
        Route::post('projects', [ProjectController::class, 'store']);
        Route::get('projects/{project}', [ProjectController::class, 'manageShow']);
        Route::put('projects/{project}', [ProjectController::class, 'update']);
        Route::delete('projects/{project}', [ProjectController::class, 'destroy']);
        Route::post('projects/{project}/images', [ProjectController::class, 'uploadImages']);
        Route::put('project-images/{image}', [ProjectController::class, 'updateImage']);
        Route::post('project-images/{image}/cover', [ProjectController::class, 'makeCover']);
        Route::post('project-images/{image}/move', [ProjectController::class, 'moveImage']);
        Route::delete('project-images/{image}', [ProjectController::class, 'destroyImage']);
    });
});
