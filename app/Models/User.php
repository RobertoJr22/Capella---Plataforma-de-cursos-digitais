<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory,HasApiTokens, Notifiable;

    protected $table = 'users';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role', // student, instructor, admin
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // helpers
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isInstructor(): bool
    {
        return $this->role === 'instructor';
    }

    public function isStudent(): bool
    {
        return $this->role === 'student';
    }

    /**
     * Pode gerir o curso (editar conteúdo, aulas, avisos)?
     * Admin ou o instrutor dono do curso.
     */
    public function canManageCourse(Course $course): bool
    {
        return $this->isAdmin() || (int) $course->instructor_id === (int) $this->id;
    }

    /**
     * Pode ver o conteúdo (aulas) do curso?
     * Admin, o instrutor dono do curso, ou estudante com matrícula active/completed.
     */
    public function canAccessCourse(Course $course): bool
    {
        if ($this->canManageCourse($course)) {
            return true;
        }

        return Enrollment::where('student_id', $this->id)
            ->where('course_id', $course->id)
            ->whereIn('status', Enrollment::ACTIVE_ACCESS_STATUSES)
            ->exists();
    }


    // 🔹 Se for formador: cursos que ele ministra
    public function courses()
    {
        return $this->hasMany(Course::class, 'instructor_id');
    }


    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function enrollments()
    {
        return $this->hasMany(Enrollment::class, 'student_id');
    }

    // 🔹 Se for aluno: cursos nos quais está matriculado
    public function enrolledCourses()
    {
        return $this->belongsToMany(Course::class, 'enrollments', 'student_id', 'course_id')
                    ->withPivot('status')
                    ->withTimestamps();
    }
}
