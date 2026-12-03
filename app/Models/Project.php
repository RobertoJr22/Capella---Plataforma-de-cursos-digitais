<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

/**
 * Trabalho do portfólio. A capa é a primeira imagem da galeria (ordem mais baixa).
 */
class Project extends Model
{
    public const CATEGORIES = [
        'residential' => 'Residencial',
        'commercial' => 'Comercial',
        'interior' => 'Interiores',
        'plans' => 'Plantas e licenciamento',
    ];

    protected $fillable = [
        'title',
        'category',
        'location',
        'year',
        'area_m2',
        'summary',
        'description',
        'is_published',
        'sort_order',
    ];

    protected $appends = ['category_label'];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'year' => 'integer',
            'area_m2' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        // Slug gerado uma vez: mudar o título não parte links já partilhados
        static::creating(function (Project $project) {
            if (empty($project->slug)) {
                $project->slug = static::uniqueSlug($project->title);
            }
        });
    }

    public static function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'trabalho';
        $slug = $base;
        $i = 2;

        while (static::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    /** Ordem de apresentação: manual primeiro, depois os mais recentes */
    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderByDesc('year')->orderByDesc('id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProjectImage::class)->orderBy('sort_order')->orderBy('id');
    }

    public function cover(): HasOne
    {
        return $this->hasOne(ProjectImage::class)->ofMany(['sort_order' => 'min', 'id' => 'min']);
    }

    public function getCategoryLabelAttribute(): ?string
    {
        return $this->category ? (self::CATEGORIES[$this->category] ?? $this->category) : null;
    }
}
