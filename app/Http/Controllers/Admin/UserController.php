<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\AccountCreatedNotification;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Gestão de contas pelo admin (é aqui que se criam instrutores e outros admins).
 */
class UserController extends Controller
{
    private const ROLES = ['student', 'instructor', 'admin'];

    /**
     * Filtros: ?role=instructor, ?q=nome ou email
     */
    public function index(Request $request)
    {
        $request->validate(['q' => 'nullable|string|max:100', 'role' => 'nullable|string|max:100']);

        return User::query()
            ->when($request->filled('role'), fn ($q) => $q->where('role', $request->role))
            ->when($request->filled('q'), fn ($q) => $q->where(function ($w) use ($request) {
                $w->where('name', 'like', '%' . $request->q . '%')
                    ->orWhere('email', 'like', '%' . $request->q . '%');
            }))
            ->orderBy('name')
            ->paginate(20);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'role' => ['required', Rule::in(self::ROLES)],
        ]);

        $user = User::create($data); // password com cast "hashed"

        $user->notify(new AccountCreatedNotification($user->role));

        return response()->json(['message' => 'Conta criada', 'user' => $user], 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => ['sometimes', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'password' => 'sometimes|string|min:8',
            'role' => ['sometimes', Rule::in(self::ROLES)],
        ]);

        // Evita que o admin retire a si próprio o perfil de admin (ficaria sem acesso)
        if (isset($data['role']) && $user->id === $request->user()->id && $data['role'] !== 'admin') {
            return response()->json(['message' => 'Não pode retirar o seu próprio perfil de admin'], 422);
        }

        $user->update($data);

        // Palavra-passe nova: termina as sessões abertas dessa conta (menos a do admin neste pedido)
        if (isset($data['password'])) {
            $user->tokens()->where('id', '!=', $request->user()->currentAccessToken()?->id)->delete();
        }

        return response()->json(['message' => 'Conta atualizada', 'user' => $user]);
    }
}
