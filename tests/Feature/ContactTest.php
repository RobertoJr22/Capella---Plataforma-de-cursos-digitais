<?php

namespace Tests\Feature;

use App\Models\ContactMessage;
use App\Notifications\NewContactMessageNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ContactTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Marta Silva',
            'email' => 'marta@example.com',
            'phone' => '+244 923 000 000',
            'subject' => 'architecture_project',
            'message' => 'Gostaria de um orçamento para uma moradia T3 em Luanda.',
        ], $overrides);
    }

    public function test_visitor_sends_message_and_admins_are_notified(): void
    {
        Notification::fake();
        $admins = [$this->makeUser('admin'), $this->makeUser('admin')];

        $this->postJson('/api/contact', $this->payload())->assertCreated();

        $this->assertDatabaseHas('contact_messages', ['email' => 'marta@example.com', 'status' => 'new']);
        Notification::assertSentTo($admins, NewContactMessageNotification::class);
    }

    public function test_validation_and_honeypot(): void
    {
        $this->postJson('/api/contact', $this->payload(['subject' => 'xpto', 'message' => 'curta']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['subject', 'message']);

        $this->postJson('/api/contact', $this->payload(['website' => 'http://spam.example']))
            ->assertUnprocessable();

        $this->assertSame(0, ContactMessage::count());
    }

    public function test_subjects_are_public(): void
    {
        $this->getJson('/api/contact/subjects')->assertOk()->assertJsonCount(count(ContactMessage::SUBJECTS));
    }

    public function test_contact_form_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/contact', $this->payload())->assertCreated();
        }

        $this->postJson('/api/contact', $this->payload())->assertStatus(429);
    }

    public function test_admin_manages_messages(): void
    {
        $msg = ContactMessage::create($this->payload());
        $admin = $this->actingAsRole('admin');

        $this->getJson('/api/admin/contact-messages?status=new')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/admin/contact-messages/{$msg->id}")->assertOk()->assertJsonPath('subject_label', 'Projeto de arquitetura');
        $this->putJson("/api/admin/contact-messages/{$msg->id}", ['status' => 'in_progress', 'admin_notes' => 'Ligar amanhã'])
            ->assertOk()
            ->assertJsonPath('status', 'in_progress')
            ->assertJsonPath('handler.id', $admin->id);
        $this->getJson('/api/admin/stats')->assertJsonPath('new_contact_messages', 0);

        $this->actingAsRole('instructor');
        $this->getJson('/api/admin/contact-messages')->assertForbidden();
    }
}
