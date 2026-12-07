<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\ProjectImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * Portfólio do atelier.
 * Público: lista e detalhe dos trabalhos publicados. Admin: criar, editar, publicar e gerir a galeria.
 */
class ProjectController extends Controller
{
    /** Lado maior máximo guardado (fotografias de telemóvel chegam com 4000px ou mais) */
    private const MAX_SIDE = 2000;

    // ── Público ───────────────────────────────────────────

    public function index(Request $request): JsonResponse
    {
        $request->validate(['category' => 'nullable|string|max:100', 'limit' => 'nullable|integer']);
        $category = $request->query('category');

        $published = Project::published();
        $counts = (clone $published)->select('category', DB::raw('count(*) as total'))->groupBy('category')->pluck('total', 'category');

        $projects = Project::published()
            ->select(['id', 'title', 'slug', 'category', 'location', 'year', 'area_m2', 'summary', 'sort_order'])
            ->when($category && isset(Project::CATEGORIES[$category]), fn ($q) => $q->where('category', $category))
            ->with('cover')
            ->withCount('images')
            ->ordered()
            ->get();

        if ($request->filled('limit')) {
            $projects = $projects->take(max(1, min(12, (int) $request->query('limit'))))->values();
        }

        $categories = collect(Project::CATEGORIES)
            ->map(fn ($label, $key) => ['key' => $key, 'label' => $label, 'count' => (int) ($counts[$key] ?? 0)])
            ->filter(fn ($c) => $c['count'] > 0)
            ->values();

        return response()->json(['data' => $projects, 'categories' => $categories]);
    }

    public function show(string $slug): JsonResponse
    {
        $user = auth('sanctum')->user();
        $isAdmin = $user && $user->role === 'admin';

        $project = Project::where('slug', $slug)
            ->when(!$isAdmin, fn ($q) => $q->published())
            ->with('images')
            ->firstOrFail();

        // trabalho anterior e seguinte (pela mesma ordem da lista)
        $slugs = Project::published()->ordered()->pluck('slug')->values();
        $i = $slugs->search($project->slug);
        $neighbour = function ($slug) {
            return $slug ? Project::where('slug', $slug)->first(['title', 'slug'])?->only(['title', 'slug']) : null;
        };

        return response()->json($project->toArray() + [
            'previous' => $i !== false && $i > 0 ? $neighbour($slugs[$i - 1]) : null,
            'next' => $i !== false && $i < $slugs->count() - 1 ? $neighbour($slugs[$i + 1]) : null,
        ]);
    }

    // ── Administração ─────────────────────────────────────

    public function manage(): JsonResponse
    {
        return response()->json(
            Project::with('cover')->withCount('images')->ordered()->get()
        );
    }

    public function manageShow(Project $project): JsonResponse
    {
        return response()->json($project->load('images'));
    }

    public function store(Request $request): JsonResponse
    {
        $project = Project::create($this->validated($request));

        return response()->json(['message' => 'Trabalho criado', 'project' => $project->load('images')], 201);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $project->update($this->validated($request, partial: true));

        return response()->json(['message' => 'Alterações guardadas', 'project' => $project->load('images')]);
    }

    public function destroy(Project $project): JsonResponse
    {
        Storage::disk('public')->deleteDirectory("portfolio/{$project->id}");
        $project->delete();

        return response()->json(['message' => 'Trabalho apagado']);
    }

    public function uploadImages(Request $request, Project $project): JsonResponse
    {
        $request->validate([
            'images' => 'required|array|min:1|max:12',
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:10240',
        ], [
            'images.*.max' => 'Cada imagem pode ter no máximo 10 MB.',
            'images.*.mimes' => 'Use imagens JPG, PNG ou WEBP.',
            'images.*.image' => 'Use imagens JPG, PNG ou WEBP.',
            'images.max' => 'Envie no máximo 12 imagens de cada vez.',
        ]);

        $order = (int) $project->images()->max('sort_order');

        foreach ($request->file('images') as $file) {
            $project->images()->create([
                'path' => $this->storeImage($file, $project),
                'sort_order' => ++$order,
            ]);
        }

        return response()->json(['message' => 'Imagens adicionadas', 'project' => $project->load('images')], 201);
    }

    public function updateImage(Request $request, ProjectImage $image): JsonResponse
    {
        $data = $request->validate(['caption' => 'nullable|string|max:255']);
        $image->update($data);

        return response()->json(['message' => 'Legenda guardada', 'image' => $image]);
    }

    /** Passa a imagem para o início da galeria (fica como capa) */
    public function makeCover(ProjectImage $image): JsonResponse
    {
        $min = (int) ProjectImage::where('project_id', $image->project_id)->min('sort_order');
        $image->update(['sort_order' => $min - 1]);

        return response()->json(['message' => 'Capa alterada', 'project' => $image->project->load('images')]);
    }

    /** Troca a imagem com a vizinha (up = mais para o início) */
    public function moveImage(Request $request, ProjectImage $image): JsonResponse
    {
        $data = $request->validate(['direction' => 'required|in:up,down']);
        $list = $image->project->images()->get()->values();
        $i = $list->search(fn ($x) => $x->id === $image->id);
        $j = $data['direction'] === 'up' ? $i - 1 : $i + 1;

        if ($j >= 0 && $j < $list->count()) {
            DB::transaction(function () use ($list) {
                // renumera para ordens distintas antes de trocar
                $list->each(fn ($x, $k) => $x->update(['sort_order' => $k]));
            });
            $other = $list[$j];
            [$a, $b] = [$image->fresh()->sort_order, $other->fresh()->sort_order];
            $image->update(['sort_order' => $b]);
            $other->update(['sort_order' => $a]);
        }

        return response()->json(['project' => $image->project->load('images')]);
    }

    public function destroyImage(ProjectImage $image): JsonResponse
    {
        Storage::disk('public')->delete($image->path);
        $project = $image->project;
        $image->delete();

        return response()->json(['message' => 'Imagem apagada', 'project' => $project->load('images')]);
    }

    // ── Auxiliares ────────────────────────────────────────

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        $data = $request->validate([
            'title' => "$req|string|max:255",
            'category' => [$req, Rule::in(array_keys(Project::CATEGORIES))],
            'location' => 'nullable|string|max:255',
            'year' => 'nullable|integer|min:1950|max:' . (date('Y') + 5),
            'area_m2' => 'nullable|integer|min:1|max:1000000',
            'summary' => 'nullable|string|max:300',
            'description' => 'nullable|string|max:10000',
            'is_published' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:-1000|max:1000',
        ]);

        foreach (['location', 'summary', 'description'] as $field) {
            if (array_key_exists($field, $data) && is_string($data[$field])) {
                $data[$field] = trim($data[$field]) === '' ? null : trim($data[$field]);
            }
        }

        return $data;
    }

    /** Guarda a imagem reduzida para no máximo MAX_SIDE px; se o GD falhar, guarda o original */
    private function storeImage(UploadedFile $file, Project $project): string
    {
        $dir = "portfolio/{$project->id}";

        try {
            [$w, $h, $type] = getimagesize($file->getRealPath()) ?: [0, 0, 0];
            $loaders = [IMAGETYPE_JPEG => 'imagecreatefromjpeg', IMAGETYPE_PNG => 'imagecreatefrompng', IMAGETYPE_WEBP => 'imagecreatefromwebp'];

            if ($w && $h && isset($loaders[$type]) && function_exists($loaders[$type]) && max($w, $h) > self::MAX_SIDE) {
                $src = $loaders[$type]($file->getRealPath());
                $scale = self::MAX_SIDE / max($w, $h);
                $dst = imagescale($src, (int) round($w * $scale), (int) round($h * $scale), IMG_BICUBIC);

                ob_start();
                if ($type === IMAGETYPE_PNG) {
                    imagesavealpha($dst, true);
                    imagepng($dst, null, 7);
                    $ext = 'png';
                } else {
                    imagejpeg($dst, null, 84);
                    $ext = 'jpg';
                }
                $bytes = ob_get_clean();
                imagedestroy($src);
                imagedestroy($dst);

                $path = $dir . '/' . bin2hex(random_bytes(12)) . '.' . $ext;
                Storage::disk('public')->put($path, $bytes);

                return $path;
            }
        } catch (\Throwable $e) {
            // continua com o ficheiro original
        }

        return $file->store($dir, 'public');
    }
}
