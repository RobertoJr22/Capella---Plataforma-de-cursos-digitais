<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Notifications\InvoiceAvailableNotification;
use App\Notifications\NewEnrollmentNotification;
use App\Notifications\OrderApprovedNotification;
use App\Notifications\OrderCanceledNotification;
use App\Notifications\OrderCreatedNotification;
use App\Notifications\OrderRejectedNotification;
use App\Notifications\PaymentProofUploadedNotification;
use App\Notifications\Recipients;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

/**
 * Encomendas de cursos pagos (fase 1: confirmação manual pelo admin).
 * Ver o fluxo de estados em App\Models\Order.
 */
class OrderController extends Controller
{
    /**
     * Métodos de pagamento disponíveis e respectivos dados (público, para o checkout).
     */
    public function paymentMethods()
    {
        return response()->json([
            'currency' => config('payment.currency'),
            'methods' => collect(config('payment.methods'))
                ->only(Order::availableMethods())
                ->map(fn ($m, $key) => ['key' => $key, 'label' => $m['label'], 'details' => $m['details']])
                ->values(),
        ]);
    }

    /**
     * Listar encomendas. Admin: todas (filtro ?status=under_review). Estudante: as suas.
     */
    public function index(Request $request)
    {
        $request->validate(['status' => 'nullable|string|max:100']);
        $user = Auth::user();

        return Order::with(['course:id,title,slug', 'user:id,name,email'])
            ->when(!$user->isAdmin(), fn ($q) => $q->where('user_id', $user->id))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->status))
            ->latest()
            ->paginate(20);
    }

    /**
     * Estudante inicia a compra de um curso pago.
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        $data = $request->validate([
            'course_id' => 'required|exists:courses,id',
            'payment_method' => 'required|in:' . implode(',', Order::availableMethods()),
        ]);

        $course = Course::published()->find($data['course_id']);

        if (!$course) {
            return response()->json(['message' => 'Este curso não está disponível para compra'], 404);
        }

        if ($course->is_free) {
            return response()->json(['message' => 'Este curso é gratuito. Use a inscrição gratuita.'], 422);
        }

        $enrollment = Enrollment::where('student_id', $user->id)->where('course_id', $course->id)->first();

        if ($enrollment?->hasAccess()) {
            return response()->json(['message' => 'Já tem acesso a este curso'], 400);
        }

        if ($enrollment) { // revoked
            return response()->json(['message' => 'O seu acesso a este curso foi retirado. Contacte a organização.'], 403);
        }

        $open = Order::where('user_id', $user->id)
            ->where('course_id', $course->id)
            ->whereIn('status', Order::OPEN_STATUSES)
            ->first();

        if ($open) {
            return response()->json([
                'message' => 'Já tem uma encomenda em aberto para este curso',
                'order' => $open,
                'payment_instructions' => $open->paymentInstructions(),
            ], 409);
        }

        $order = Order::create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'amount' => $course->price,
            'payment_method' => $data['payment_method'],
            'status' => Order::STATUS_AWAITING_PAYMENT,
        ]);
        $order->refresh()->setRelation('course', $course);

        $user->notify(new OrderCreatedNotification($order));

        return response()->json([
            'message' => 'Encomenda criada. Faça o pagamento e envie o comprovativo.',
            'order' => $order->withoutRelations(),
            'payment_instructions' => $order->paymentInstructions(),
        ], 201);
    }

    /**
     * Detalhes de uma encomenda (dono ou admin).
     */
    public function show($id)
    {
        $order = Order::with(['course:id,title,slug', 'user:id,name,email', 'reviewer:id,name'])->findOrFail($id);
        $this->authorizeOwnerOrAdmin($order);

        return response()->json($order->toArray() + [
            'payment_instructions' => $order->isOpen() ? $order->paymentInstructions() : null,
        ]);
    }

    /**
     * Estudante envia o comprovativo de pagamento (multipart: proof).
     */
    public function uploadProof(Request $request, $id)
    {
        $order = Order::findOrFail($id);

        if ((int) $order->user_id !== (int) Auth::id()) {
            return response()->json(['message' => 'Sem permissão'], 403);
        }

        if (!$order->isOpen()) {
            return response()->json(['message' => 'Esta encomenda já não aceita comprovativos'], 400);
        }

        $request->validate(['proof' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120']);

        if ($order->proof_path) {
            Storage::delete($order->proof_path);
        }

        $order->update([
            'proof_path' => $request->file('proof')->store('orders/proofs'),
            'proof_uploaded_at' => now(),
            'status' => Order::STATUS_UNDER_REVIEW,
            'rejection_reason' => null,
        ]);

        Notification::send(Recipients::admins(), new PaymentProofUploadedNotification($order->load(['user', 'course'])));

        return response()->json(['message' => 'Comprovativo enviado. Aguarde a confirmação.', 'order' => $order->withoutRelations()]);
    }

    /**
     * Ver/descarregar o comprovativo (dono ou admin).
     */
    public function proof($id)
    {
        $order = Order::findOrFail($id);
        $this->authorizeOwnerOrAdmin($order);

        abort_unless($order->proof_path && Storage::exists($order->proof_path), 404);

        return response()->file(Storage::path($order->proof_path));
    }

    /**
     * Estudante cancela uma encomenda em aberto.
     */
    public function cancel($id)
    {
        $order = Order::findOrFail($id);
        $this->authorizeOwnerOrAdmin($order);

        if (!$order->isOpen()) {
            return response()->json(['message' => 'Esta encomenda não pode ser cancelada'], 400);
        }

        $order->update(['status' => Order::STATUS_CANCELED]);

        // Cancelada pela organização (admin) → avisar o estudante
        if ((int) $order->user_id !== (int) Auth::id()) {
            $order->user->notify(new OrderCanceledNotification($order->load('course')));
        }

        return response()->json(['message' => 'Encomenda cancelada', 'order' => $order->withoutRelations()]);
    }

    /**
     * Admin confirma o pagamento → matrícula activa.
     */
    public function approve($id)
    {
        $order = Order::findOrFail($id);

        if (!in_array($order->status, [Order::STATUS_AWAITING_PAYMENT, Order::STATUS_UNDER_REVIEW], true)) {
            return response()->json(['message' => 'Só encomendas pendentes podem ser confirmadas'], 400);
        }

        $enrollment = DB::transaction(function () use ($order) {
            $order->update([
                'status' => Order::STATUS_PAID,
                'paid_at' => now(),
                'reviewed_by' => Auth::id(),
                'reviewed_at' => now(),
                'rejection_reason' => null,
            ]);

            return Enrollment::updateOrCreate(
                ['student_id' => $order->user_id, 'course_id' => $order->course_id],
                ['status' => Enrollment::STATUS_ACTIVE, 'order_id' => $order->id, 'completed_at' => null]
            );
        });

        $order->load(['user', 'course']);
        $order->user->notify(new OrderApprovedNotification($order));
        Notification::send(
            Recipients::courseInstructor($order->course),
            new NewEnrollmentNotification($enrollment->setRelations(['course' => $order->course, 'student' => $order->user]))
        );
        $order->unsetRelations();
        $enrollment->unsetRelations();

        return response()->json([
            'message' => 'Pagamento confirmado. O estudante já tem acesso ao curso.',
            'order' => $order,
            'enrollment' => $enrollment,
        ]);
    }

    /**
     * Admin rejeita o comprovativo (o estudante pode enviar outro).
     */
    public function reject(Request $request, $id)
    {
        $order = Order::findOrFail($id);

        $data = $request->validate(['reason' => 'required|string|max:500']);

        if (!in_array($order->status, [Order::STATUS_AWAITING_PAYMENT, Order::STATUS_UNDER_REVIEW], true)) {
            return response()->json(['message' => 'Só encomendas pendentes podem ser rejeitadas'], 400);
        }

        $order->update([
            'status' => Order::STATUS_REJECTED,
            'rejection_reason' => $data['reason'],
            'reviewed_by' => Auth::id(),
            'reviewed_at' => now(),
        ]);

        $order->user->notify(new OrderRejectedNotification($order->load('course')));

        return response()->json(['message' => 'Pagamento rejeitado', 'order' => $order->withoutRelations()]);
    }

    /**
     * Admin regista a fatura oficial (emitida em software certificado), com PDF opcional.
     */
    public function attachInvoice(Request $request, $id)
    {
        $order = Order::findOrFail($id);

        if ($order->status !== Order::STATUS_PAID) {
            return response()->json(['message' => 'Só encomendas pagas podem ter fatura'], 400);
        }

        $data = $request->validate([
            'invoice_number' => 'required|string|max:100',
            'invoice' => 'nullable|file|mimes:pdf|max:5120',
        ]);

        $order->invoice_number = $data['invoice_number'];

        if ($request->hasFile('invoice')) {
            if ($order->invoice_path) {
                Storage::delete($order->invoice_path);
            }
            $order->invoice_path = $request->file('invoice')->store('orders/invoices');
        }

        $order->save();

        $order->user->notify(new InvoiceAvailableNotification($order->load('course')));

        return response()->json(['message' => 'Fatura registada', 'order' => $order->withoutRelations()]);
    }

    /**
     * Descarregar a fatura (dono ou admin).
     */
    public function invoice($id)
    {
        $order = Order::findOrFail($id);
        $this->authorizeOwnerOrAdmin($order);

        abort_unless($order->invoice_path && Storage::exists($order->invoice_path), 404);

        return response()->download(Storage::path($order->invoice_path), "fatura-{$order->reference}.pdf");
    }

    private function authorizeOwnerOrAdmin(Order $order): void
    {
        $user = Auth::user();

        abort_unless($user->isAdmin() || (int) $order->user_id === (int) $user->id, 403, 'Sem permissão');
    }
}
