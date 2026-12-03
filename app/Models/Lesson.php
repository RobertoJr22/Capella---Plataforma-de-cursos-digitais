<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\URL;

class Lesson extends Model
{
    use HasFactory;

    protected $table = 'lessons';

    protected $fillable = [
        'title',
        'description',
        'course_id',
        'video_url',
        'video_path',
        'attachment',
        'order',
        'is_preview',
    ];

    // Caminhos internos dos ficheiros nunca saem na API; usa-se mediaUrls()
    protected $hidden = ['video_path', 'attachment'];

    // O painel do instrutor precisa de saber se já há ficheiros, sem expor os caminhos
    protected $appends = ['has_video_file', 'has_attachment'];

    public function getHasVideoFileAttribute(): bool
    {
        return !empty($this->attributes['video_path'] ?? null);
    }

    public function getHasAttachmentAttribute(): bool
    {
        return !empty($this->attributes['attachment'] ?? null);
    }

    protected function casts(): array
    {
        return [
            'is_preview' => 'boolean',
            'order' => 'integer',
        ];
    }

    /**
     * Links temporários (assinados) para o vídeo e o material carregados.
     * O <video> do browser não envia o token Bearer, por isso usa-se URL assinado.
     */
    public function mediaUrls(?string $viewerIp = null, int $minutes = 120): array
    {
        // o link fica ligado à rede de quem o pediu: copiado para outro sítio (site de downloads, outra pessoa) é recusado
        $sign = fn (string $type) => URL::temporarySignedRoute(
            'lessons.media',
            now()->addMinutes($minutes),
            ['lesson' => $this->id, 'type' => $type, 'v' => self::viewerKey($viewerIp ?? request()->ip())]
        );

        return [
            'video_file_url' => $this->video_path ? $sign('video') : null,
            'attachment_url' => $this->attachment ? $sign('attachment') : null,
        ];
    }

    // 🔹 Pertence a um curso
    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function questions()
    {
        return $this->hasMany(Question::class);
    }

    /**
     * Identificador curto e não reversível da rede do utilizador.
     * Em IPv6 usa-se o prefixo /64, porque o telemóvel muda os últimos blocos do endereço com frequência.
     */
    public static function viewerKey(?string $ip): string
    {
        $ip = (string) $ip;
        if (str_contains($ip, ':') && ($packed = @inet_pton($ip)) !== false) {
            $ip = bin2hex(substr($packed, 0, 8));
        }

        return substr(hash_hmac('sha256', $ip, (string) config('app.key')), 0, 16);
    }
}
