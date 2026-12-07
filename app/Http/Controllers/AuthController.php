<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Notifications\WelcomeNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    private const LOGIN_MAX_ATTEMPTS = 5;
    private const LOGIN_LOCK_SECONDS = 15 * 60;

    /**
     * Registrar novo usuário
     */
    public function register(RegisterRequest $request)
    {
        $data = $request->validated();

        // Verifica se já existe email
        if (User::where('email', $data['email'])->exists()) {
            return response()->json(['message' => 'Este email já está registado'], 409);
        }

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => 'student', // instrutores/admins são criados pelo admin (/api/admin/users)
        ]);

        $user->notify(new WelcomeNotification);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Conta criada',
            'user' => $user,
            'access_token' => $token,
            'token_type' => 'Bearer',
        ], 201);
    }

    /**
     * Login
     */
    public function login(LoginRequest $request)
    {
        $data = $request->validated();

        // Bloqueio por conta (além do limite por endereço de rede na rota):
        // 5 tentativas erradas seguidas para o mesmo email bloqueiam esse email durante 15 minutos.
        $key = 'login:' . Str::lower($data['email']);

        if (RateLimiter::tooManyAttempts($key, self::LOGIN_MAX_ATTEMPTS)) {
            $minutes = max(1, (int) ceil(RateLimiter::availableIn($key) / 60));

            return response()->json([
                'message' => "Muitas tentativas falhadas nesta conta. Tente outra vez daqui a {$minutes} "
                    . ($minutes === 1 ? 'minuto' : 'minutos') . ' ou recupere a palavra-passe.',
            ], 429);
        }

        $user = User::where('email', $data['email'])->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($key, self::LOGIN_LOCK_SECONDS);

            return response()->json(['message' => 'Email ou palavra-passe incorretos'], 401);
        }

        RateLimiter::clear($key);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Acesso concedido',
            'user' => $user,
            'access_token' => $token,
            'token_type' => 'Bearer',
        ], 200);
    }

    /**
     * Logout
     */
    public function logout(Request $request)
    {
        // Revoga apenas o token usado neste pedido (outras sessões continuam activas)
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Sessão terminada'
        ], 200);
    }

    /**
     * Usuário logado
     */
    public function me(Request $request)
    {
        return response()->json($request->user(), 200);
    }

    /**
     * Atualizar o próprio perfil (nome, email)
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => ['sometimes', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'current_password' => 'nullable|string',
        ]);

        // Mudar o email exige a palavra-passe atual: quem apanhar uma sessão aberta não fica com a conta
        $emailChanges = isset($data['email']) && Str::lower($data['email']) !== Str::lower($user->email);

        if ($emailChanges && !Hash::check((string) ($data['current_password'] ?? ''), $user->password)) {
            return response()->json([
                'message' => 'Para mudar o email, confirme a sua palavra-passe atual.',
                'errors' => ['current_password' => ['Indique a palavra-passe atual para mudar o email.']],
            ], 422);
        }

        $user->update(collect($data)->only(['name', 'email'])->all());

        return response()->json(['message' => 'Perfil atualizado', 'user' => $user]);
    }

    /**
     * Alterar a palavra-passe (exige a actual). Termina as outras sessões.
     */
    public function changePassword(Request $request)
    {
        $user = $request->user();

        $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if (!Hash::check($request->current_password, $user->password)) {
            return response()->json([
                'message' => 'A palavra-passe atual está incorreta',
                'errors' => ['current_password' => ['A palavra-passe atual está incorreta']],
            ], 422);
        }

        $user->update(['password' => $request->password]); // cast "hashed"

        $user->tokens()->where('id', '!=', $user->currentAccessToken()?->id)->delete();

        return response()->json(['message' => 'Palavra-passe alterada']);
    }

    /**
     * "Esqueci-me da palavra-passe": envia email com link para o frontend.
     * A resposta é sempre a mesma, para não revelar que emails existem.
     */
    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        Password::sendResetLink($request->only('email'));

        return response()->json([
            'message' => 'Se o email estiver registado, vai receber um link para redefinir a palavra-passe.',
        ]);
    }

    /**
     * Redefinir a palavra-passe com o token recebido por email.
     */
    public function resetPassword(Request $request)
    {
        $request->validate([
            'token' => 'required|string',
            'email' => 'required|email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password])->save();
                $user->tokens()->delete(); // termina todas as sessões
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'O link é inválido ou expirou. Peça um novo.',
                'errors' => ['token' => ['O link é inválido ou expirou.']],
            ], 422);
        }

        return response()->json(['message' => 'Palavra-passe redefinida. Já pode entrar.']);
    }
}
