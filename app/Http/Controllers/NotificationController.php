<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

/**
 * 🔔 Sininho de notificações do utilizador autenticado.
 * Cada notificação: { id, type, data: { type, title, message, action_url, ...ids }, read_at, created_at }
 */
class NotificationController extends Controller
{
    /**
     * Lista paginada (mais recentes primeiro). ?unread=1 para só as não lidas.
     */
    public function index(Request $request)
    {
        $query = $request->boolean('unread')
            ? $request->user()->unreadNotifications()
            : $request->user()->notifications();

        return $query->paginate(min(max((int) $request->query('per_page', 20), 1), 50));
    }

    /**
     * Número de não lidas (para o contador do sininho).
     */
    public function unreadCount(Request $request)
    {
        return response()->json(['unread' => $request->user()->unreadNotifications()->count()]);
    }

    public function markAsRead(Request $request, string $id)
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->markAsRead();

        return response()->json($notification);
    }

    public function markAllAsRead(Request $request)
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json(['message' => 'Todas as notificações marcadas como lidas']);
    }

    public function destroy(Request $request, string $id)
    {
        $request->user()->notifications()->findOrFail($id)->delete();

        return response()->json(['message' => 'Notificação removida']);
    }
}
