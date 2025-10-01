<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Lesson extends Model
{
    use HasFactory;

    protected $table = 'lessons';

    protected $fillable = [
        'title',
        'description',
        'course_id',
        'video_url',
        'attachment',
        'order',
    ];

    // 🔹 Pertence a um curso
    public function course()
    {
        return $this->belongsTo(Course::class);
    }
}


