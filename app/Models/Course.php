<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Course extends Model
{
    use HasFactory;

    protected $table = 'courses';

    protected $fillable = [
        'title',
        'description',
        'instructor_id',
        'thumbnail',
    ];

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

    // 🔹 Aulas do curso
    public function lessons()
    {
        return $this->hasMany(Lesson::class)->orderBy('order');
    }
}
