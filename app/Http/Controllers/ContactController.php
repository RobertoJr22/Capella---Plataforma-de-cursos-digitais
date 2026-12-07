<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use App\Notifications\NewContactMessageNotification;
use App\Notifications\Recipients;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

/**
 * "Fale connosco": formulário público + caixa de pedidos no painel do admin.
 */
class ContactController extends Controller
{
    /** Assuntos disponíveis no formulário (público) */
    public function subjects()
    {
        return response()->json(
            collect(ContactMessage::SUBJECTS)->map(fn ($label, $key) => ['key' => $key, 'label' => $label])->values()
        );
    }

    /** Enviar um pedido (público, com limite de envios por minuto) */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'nullable|string|max:40',
            'subject' => ['required', Rule::in(array_keys(ContactMessage::SUBJECTS))],
            'message' => 'required|string|min:10|max:5000',
            'website' => 'prohibited', // campo-armadilha anti-spam (escondido no formulário)
        ]);

        $contact = ContactMessage::create($data);

        Notification::send(Recipients::admins(), new NewContactMessageNotification($contact));

        return response()->json([
            'message' => 'Obrigado. Recebemos a sua mensagem e vamos responder em breve.',
        ], 201);
    }

    /** Admin: lista de pedidos. ?status=new */
    public function index(Request $request)
    {
        $request->validate(['status' => 'nullable|string|max:100']);

        return ContactMessage::with('handler:id,name')
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->status))
            ->latest()
            ->paginate(20);
    }

    public function show(ContactMessage $contactMessage)
    {
        return response()->json($contactMessage->load('handler:id,name'));
    }

    /** Admin: mudar estado e notas internas */
    public function update(Request $request, ContactMessage $contactMessage)
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(ContactMessage::STATUSES)],
            'admin_notes' => 'sometimes|nullable|string|max:5000',
        ]);

        $contactMessage->update($data + ['handled_by' => Auth::id()]);

        return response()->json($contactMessage->load('handler:id,name'));
    }
}
