<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\Question;
use App\Models\User;

/**
 * 📊 Números para o painel do admin.
 */
class DashboardController extends Controller
{
    public function __invoke()
    {
        $paid = Order::where('status', Order::STATUS_PAID);

        return response()->json([
            'currency' => config('payment.currency'),
            'users' => User::selectRaw('role, count(*) as total')->groupBy('role')->pluck('total', 'role'),
            'courses' => Course::selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'orders' => [
                'awaiting_payment' => Order::where('status', Order::STATUS_AWAITING_PAYMENT)->count(),
                'under_review' => Order::where('status', Order::STATUS_UNDER_REVIEW)->count(), // por confirmar
                'paid' => (clone $paid)->count(),
                'paid_without_invoice' => (clone $paid)->whereNull('invoice_number')->count(),
            ],
            'revenue' => [
                'total' => (float) (clone $paid)->sum('amount'),
                'this_month' => (float) (clone $paid)->where('paid_at', '>=', now()->startOfMonth())->sum('amount'),
            ],
            'enrollments' => [
                'active' => Enrollment::where('status', Enrollment::STATUS_ACTIVE)->count(),
                'completed' => Enrollment::where('status', Enrollment::STATUS_COMPLETED)->count(),
            ],
            'unanswered_questions' => Question::doesntHave('answers')->count(),
            'new_contact_messages' => ContactMessage::where('status', 'new')->count(),
        ]);
    }
}
