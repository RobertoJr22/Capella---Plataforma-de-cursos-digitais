<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectImage extends Model
{
    protected $fillable = ['project_id', 'path', 'caption', 'sort_order'];

    protected $hidden = ['path'];

    protected $appends = ['url'];

    protected function casts(): array
    {
        return ['sort_order' => 'integer'];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /** URL público, segue o domínio do pedido (funciona também atrás do túnel) */
    public function getUrlAttribute(): string
    {
        return url('storage/' . ltrim($this->path, '/'));
    }
}
