<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Enrollment extends Model
{
    use HasFactory;

    protected $table = 'enrollments';

    // Estados que dão acesso ao conteúdo do curso
    public const ACTIVE_ACCESS_STATUSES = ['enrolled', 'completed'];

    protected $fillable = [
        'student_id',
        'course_id',
        'status',
    ];

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function course()
    {
        return $this->belongsTo(Course::class);
    }
}
