<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class Course extends Model
{
    use HasFactory;

    public const STATUS_DRAFT = 'draft';         // em edição pelo instrutor
    public const STATUS_IN_REVIEW = 'in_review'; // enviado ao admin para revisão
    public const STATUS_PUBLISHED = 'published'; // visível e à venda na loja

    public const STATUSES = [self::STATUS_DRAFT, self::STATUS_IN_REVIEW, self::STATUS_PUBLISHED];

    protected $table = 'courses';

    protected $fillable = [
        'title',
        'description',
        'instructor_id',
        'thumbnail',
        'slug',
        'price',
        'status',
        'published_at',
    ];

    protected $appends = ['is_free', 'thumbnail_url'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'published_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        // Slug gerado uma única vez (mudar o título não parte os links já partilhados)
        static::creating(function (Course $course) {
            if (empty($course->slug)) {
                $course->slug = static::uniqueSlug($course->title);
            }
        });
    }

    public static function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'curso';
        $slug = $base;
        $i = 2;

        while (static::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }

    // ── Estado ────────────────────────────────────────────

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PUBLISHED);
    }

    public function isPublished(): bool
    {
        return $this->status === self::STATUS_PUBLISHED;
    }

    protected function isFree(): Attribute
    {
        return Attribute::get(fn () => (float) $this->price <= 0);
    }

    protected function thumbnailUrl(): Attribute
    {
        // url() usa o endereço do pedido atual: funciona em localhost, atrás de proxy e em produção
        return Attribute::get(fn () => $this->thumbnail ? url('storage/' . ltrim($this->thumbnail, '/')) : null);
    }

    // ── Relações ──────────────────────────────────────────

    // 🔹 O formador do curso
    public function instructor()
    {
        return $this->belongsTo(User::class, 'instructor_id');
    }

    // 🔹 Estudantes matriculados neste curso
    public function students()
    {
        return $this->belongsToMany(User::class, 'enrollments', 'course_id', 'student_id')
                    ->withPivot('status')
                    ->withTimestamps();
    }

    public function enrollments()
    {
        return $this->hasMany(Enrollment::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function announcements()
    {
        return $this->hasMany(Announcement::class);
    }

    // 🔹 Aulas do curso
    public function lessons()
    {
        return $this->hasMany(Lesson::class)->orderBy('order');
    }
}
