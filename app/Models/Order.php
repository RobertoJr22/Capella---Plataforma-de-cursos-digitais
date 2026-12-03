<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Encomenda de um curso pago.
 *
 * Fluxo (fase 1, confirmação manual):
 *   awaiting_payment → (estudante envia comprovativo) → under_review
 *   under_review/awaiting_payment → (admin confirma) → paid  ⇒ matrícula activa
 *   under_review/awaiting_payment → (admin rejeita) → rejected → (novo comprovativo) → under_review
 *   awaiting_payment/under_review/rejected → (estudante cancela) → canceled
 */
class Order extends Model
{
    use HasFactory;

    public const STATUS_AWAITING_PAYMENT = 'awaiting_payment';
    public const STATUS_UNDER_REVIEW = 'under_review';
    public const STATUS_PAID = 'paid';
    public const STATUS_REJECTED = 'rejected';
    public const STATUS_CANCELED = 'canceled';

    public const STATUSES = [
        self::STATUS_AWAITING_PAYMENT,
        self::STATUS_UNDER_REVIEW,
        self::STATUS_PAID,
        self::STATUS_REJECTED,
        self::STATUS_CANCELED,
    ];

    // Encomendas "em aberto": bloqueiam uma nova encomenda do mesmo curso
    public const OPEN_STATUSES = [self::STATUS_AWAITING_PAYMENT, self::STATUS_UNDER_REVIEW, self::STATUS_REJECTED];

    public const METHODS = ['bank_transfer', 'multicaixa_express', 'paypay'];

    /**
     * Métodos que a organização já configurou (IBAN ou número preenchido no .env).
     * Os restantes ficam escondidos no checkout até terem dados.
     */
    public static function availableMethods(): array
    {
        return array_values(array_filter(self::METHODS, function ($method) {
            $details = config("payment.methods.{$method}.details", []);
            $key = $method === 'bank_transfer' ? 'iban' : 'phone';

            return filled($details[$key] ?? null);
        }));
    }

    protected $fillable = [
        'user_id',
        'course_id',
        'amount',
        'payment_method',
        'status',
        'proof_path',
        'proof_uploaded_at',
        'reviewed_by',
        'reviewed_at',
        'rejection_reason',
        'paid_at',
        'invoice_number',
        'invoice_path',
    ];

    protected $hidden = ['proof_path', 'invoice_path'];

    protected $appends = ['has_proof', 'has_invoice_file'];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'proof_uploaded_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        // Referência legível para o descritivo da transferência: CAP-000123
        static::created(function (Order $order) {
            $order->reference = sprintf('CAP-%06d', $order->id);
            $order->saveQuietly();
        });
    }

    protected function hasProof(): Attribute
    {
        return Attribute::get(fn () => !empty($this->proof_path));
    }

    protected function hasInvoiceFile(): Attribute
    {
        return Attribute::get(fn () => !empty($this->invoice_path));
    }

    public function isOpen(): bool
    {
        return in_array($this->status, self::OPEN_STATUSES, true);
    }

    /**
     * Dados para o estudante efectuar o pagamento (vêm de config/payment.php / .env).
     */
    public function paymentInstructions(): array
    {
        return [
            'reference' => $this->reference,
            'amount' => $this->amount,
            'currency' => config('payment.currency'),
            'method' => $this->payment_method,
            'details' => config("payment.methods.{$this->payment_method}.details", []),
            'note' => "Indique a referência {$this->reference} no descritivo do pagamento e envie o comprovativo.",
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function enrollment()
    {
        return $this->hasOne(Enrollment::class);
    }
}
