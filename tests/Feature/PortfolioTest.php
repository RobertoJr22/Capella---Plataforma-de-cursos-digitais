<?php

namespace Tests\Feature;

use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PortfolioTest extends TestCase
{
    use RefreshDatabase;

    private function project(array $attrs = []): Project
    {
        return Project::create(array_merge([
            'title' => 'Moradia em Talatona',
            'category' => 'residential',
            'is_published' => true,
        ], $attrs));
    }

    public function test_public_list_shows_only_published_projects_with_categories(): void
    {
        $this->project();
        $this->project(['title' => 'Loja no centro', 'category' => 'commercial']);
        $this->project(['title' => 'Rascunho', 'is_published' => false]);

        $res = $this->getJson('/api/portfolio')->assertOk();
        $res->assertJsonCount(2, 'data');
        $this->assertEqualsCanonicalizing(['residential', 'commercial'], collect($res->json('categories'))->pluck('key')->all());

        $this->getJson('/api/portfolio?category=commercial')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Loja no centro');
    }

    public function test_detail_by_slug_with_neighbours_and_unpublished_hidden(): void
    {
        $a = $this->project(['title' => 'Primeiro', 'sort_order' => 1]);
        $b = $this->project(['title' => 'Segundo', 'sort_order' => 2]);
        $draft = $this->project(['title' => 'Escondido', 'is_published' => false]);

        $this->getJson("/api/portfolio/{$a->slug}")->assertOk()
            ->assertJsonPath('title', 'Primeiro')
            ->assertJsonPath('previous', null)
            ->assertJsonPath('next.slug', $b->slug);

        $this->getJson("/api/portfolio/{$draft->slug}")->assertNotFound();

        $this->actingAsRole('admin');
        $this->getJson("/api/portfolio/{$draft->slug}")->assertOk();
    }

    public function test_only_admin_manages_projects(): void
    {
        $this->actingAsRole('instructor');
        $this->postJson('/api/admin/projects', ['title' => 'X', 'category' => 'residential'])->assertForbidden();

        $this->actingAsRole('admin');
        $this->postJson('/api/admin/projects', ['title' => 'Casa', 'category' => 'xpto'])
            ->assertUnprocessable()->assertJsonValidationErrors('category');

        $res = $this->postJson('/api/admin/projects', [
            'title' => 'Casa na Ilha', 'category' => 'residential', 'year' => 2025, 'area_m2' => 240, 'location' => '  ',
        ])->assertCreated();

        $id = $res->json('project.id');
        $this->assertDatabaseHas('projects', ['id' => $id, 'slug' => 'casa-na-ilha', 'location' => null, 'is_published' => false]);

        $this->putJson("/api/admin/projects/{$id}", ['is_published' => true, 'title' => 'Casa na Ilha do Cabo'])->assertOk();
        $this->assertDatabaseHas('projects', ['id' => $id, 'is_published' => true, 'slug' => 'casa-na-ilha']);
    }

    public function test_gallery_upload_cover_order_and_delete(): void
    {
        Storage::fake('public');
        $this->actingAsRole('admin');
        $p = $this->project();

        $this->postJson("/api/admin/projects/{$p->id}/images", [
            'images' => [
                UploadedFile::fake()->image('a.jpg', 2400, 1600),
                UploadedFile::fake()->image('b.png', 800, 600),
                UploadedFile::fake()->image('c.jpg', 800, 600),
            ],
        ])->assertCreated()->assertJsonCount(3, 'project.images');

        $images = $p->images()->get();
        foreach ($images as $img) {
            Storage::disk('public')->assertExists($img->path);
        }
        // a imagem grande foi reduzida para 2000px no lado maior
        [$w] = getimagesizefromstring(Storage::disk('public')->get($images[0]->path));
        $this->assertSame(2000, $w);

        // a terceira passa a capa
        $this->postJson("/api/admin/project-images/{$images[2]->id}/cover")->assertOk();
        $this->assertSame($images[2]->id, $p->fresh()->cover->id);

        // mover a segunda para cima
        $this->postJson("/api/admin/project-images/{$images[1]->id}/move", ['direction' => 'up'])->assertOk();
        $this->assertSame([$images[2]->id, $images[1]->id, $images[0]->id], $p->images()->pluck('id')->all());

        $this->putJson("/api/admin/project-images/{$images[0]->id}", ['caption' => 'Sala'])->assertOk();
        $this->assertDatabaseHas('project_images', ['id' => $images[0]->id, 'caption' => 'Sala']);

        $this->deleteJson("/api/admin/project-images/{$images[0]->id}")->assertOk();
        Storage::disk('public')->assertMissing($images[0]->path);

        $this->deleteJson("/api/admin/projects/{$p->id}")->assertOk();
        $this->assertDatabaseCount('project_images', 0);
        Storage::disk('public')->assertMissing($images[1]->path);
    }

    public function test_upload_rejects_non_images(): void
    {
        Storage::fake('public');
        $this->actingAsRole('admin');
        $p = $this->project();

        $this->postJson("/api/admin/projects/{$p->id}/images", [
            'images' => [UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf')],
        ])->assertUnprocessable();
    }
}
