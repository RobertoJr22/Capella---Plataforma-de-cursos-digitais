<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactMessage extends Model
{
    // Assuntos do formulário (chave => rótulo mostrado ao admin/nos emails)
    public const SUBJECTS = [
        'architecture_project' => 'Projeto de arquitetura',
        'floor_plans' => 'Plantas e desenho técnico',
        'interior_design' => 'Design de interiores',
        'training' => 'Cursos e formação',
        'other' => 'Outro assunto',
    ];

    public const STATUSES = ['new', 'in_progress', 'closed'];

    protected $fillable = ['name', 'email', 'phone', 'subject', 'message', 'status', 'admin_notes', 'handled_by'];

    protected $appends = ['subject_label'];

    public function getSubjectLabelAttribute(): string
    {
        return self::SUBJECTS[$this->subject] ?? $this->subject;
    }

    public function handler()
    {
        return $this->belongsTo(User::class, 'handled_by');
    }
}
