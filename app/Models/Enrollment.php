<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Enrollment extends Model
{
    use HasFactory;

    public const STATUS_ACTIVE = 'active';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_REVOKED = 'revoked'; // acesso retirado pelo admin

    public const STATUSES = [self::STATUS_ACTIVE, self::STATUS_COMPLETED, self::STATUS_REVOKED];

    // Estados que dão acesso ao conteúdo do curso
    public const ACTIVE_ACCESS_STATUSES = [self::STATUS_ACTIVE, self::STATUS_COMPLETED];

    protected $table = 'enrollments';

    protected $fillable = [
        'student_id',
        'course_id',
        'order_id',
        'status',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'completed_at' => 'datetime',
        ];
    }

    public function hasAccess(): bool
    {
        return in_array($this->status, self::ACTIVE_ACCESS_STATUSES, true);
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
