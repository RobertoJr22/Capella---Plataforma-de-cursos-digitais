<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        config(['payment.methods.bank_transfer.details.iban' => 'AO06 0000 0000 0000 0000 0000 0']);
    }

    private function buy(Course $course, string $method = 'bank_transfer')
    {
        return $this->postJson('/api/orders', ['course_id' => $course->id, 'payment_method' => $method]);
    }

    private function uploadProof(int $orderId)
    {
        return $this->post("/api/orders/{$orderId}/proof", [
            'proof' => UploadedFile::fake()->create('comprovativo.pdf', 200, 'application/pdf'),
        ], ['Accept' => 'application/json']);
    }

    public function test_full_purchase_flow(): void
    {
        $course = Course::factory()->paid(25000)->create();
        $lesson = Lesson::factory()->create(['course_id' => $course->id]);
        $student = $this->actingAsRole('student');

        // 1. Compra → encomenda com referência e dados de pagamento
        $order = $this->buy($course)
            ->assertCreated()
            ->assertJsonPath('order.status', 'awaiting_payment')
            ->assertJsonPath('order.amount', '25000.00')
            ->assertJsonPath('payment_instructions.details.iban', 'AO06 0000 0000 0000 0000 0000 0')
            ->json('order');
        $this->assertSame(sprintf('CAP-%06d', $order['id']), $order['reference']);

        // ainda sem acesso
        $this->getJson("/api/lessons/{$lesson->id}")->assertForbidden();

        // 2. Comprovativo → em análise
        $this->uploadProof($order['id'])->assertOk()->assertJsonPath('order.status', 'under_review');
        Storage::disk('local')->assertExists(Order::find($order['id'])->proof_path);

        // 3. Admin vê a fila e confirma
        $this->actingAsRole('admin');
        $this->getJson('/api/orders?status=under_review')->assertJsonCount(1, 'data');
        $this->get("/api/orders/{$order['id']}/proof")->assertOk();
        $this->postJson("/api/orders/{$order['id']}/approve")
            ->assertOk()
            ->assertJsonPath('order.status', 'paid')
            ->assertJsonPath('enrollment.status', 'active');

        // 4. Estudante tem acesso
        $this->actingAsRole($student);
        $this->getJson("/api/lessons/{$lesson->id}")->assertOk();
        $this->assertSame($order['id'], Enrollment::first()->order_id);
    }

    public function test_free_course_cannot_be_ordered(): void
    {
        $course = Course::factory()->create();
        $this->actingAsRole('student');

        $this->buy($course)->assertUnprocessable();
    }

    public function test_draft_course_cannot_be_ordered(): void
    {
        $course = Course::factory()->paid()->draft()->create();
        $this->actingAsRole('student');

        $this->buy($course)->assertNotFound();
    }

    public function test_invalid_payment_method_is_rejected(): void
    {
        $course = Course::factory()->paid()->create();
        $this->actingAsRole('student');

        $this->buy($course, 'bitcoin')->assertUnprocessable()->assertJsonValidationErrors('payment_method');
    }

    public function test_second_open_order_returns_the_existing_one(): void
    {
        $course = Course::factory()->paid()->create();
        $this->actingAsRole('student');

        $id = $this->buy($course)->json('order.id');
        $this->buy($course)->assertStatus(409)->assertJsonPath('order.id', $id);
    }

    public function test_cannot_order_a_course_already_owned(): void
    {
        $course = Course::factory()->paid()->create();
        $student = $this->actingAsRole('student');
        Enrollment::create(['student_id' => $student->id, 'course_id' => $course->id, 'status' => 'active']);

        $this->buy($course)->assertStatus(400);
    }

    public function test_rejected_proof_can_be_resent(): void
    {
        $course = Course::factory()->paid()->create();
        $student = $this->actingAsRole('student');
        $id = $this->buy($course)->json('order.id');
        $this->uploadProof($id);

        $this->actingAsRole('admin');
        $this->postJson("/api/orders/{$id}/reject")->assertUnprocessable(); // motivo obrigatório
        $this->postJson("/api/orders/{$id}/reject", ['reason' => 'Valor incorrecto'])
            ->assertOk()
            ->assertJsonPath('order.status', 'rejected');

        $this->actingAsRole($student);
        $this->getJson("/api/orders/{$id}")->assertJsonPath('rejection_reason', 'Valor incorrecto');
        $this->uploadProof($id)->assertOk()->assertJsonPath('order.status', 'under_review');
        $this->assertNull(Order::find($id)->rejection_reason);
    }

    public function test_student_can_cancel_open_order(): void
    {
        $course = Course::factory()->paid()->create();
        $this->actingAsRole('student');
        $id = $this->buy($course)->json('order.id');

        $this->postJson("/api/orders/{$id}/cancel")->assertOk()->assertJsonPath('order.status', 'canceled');
        $this->uploadProof($id)->assertStatus(400);

        // pode voltar a comprar
        $this->buy($course)->assertCreated();
    }

    public function test_student_cannot_approve_and_others_cannot_see_the_order(): void
    {
        $course = Course::factory()->paid()->create();
        $this->actingAsRole('student');
        $id = $this->buy($course)->json('order.id');
        $this->uploadProof($id);

        $this->postJson("/api/orders/{$id}/approve")->assertForbidden();

        $this->actingAsRole('student'); // outro estudante
        $this->getJson("/api/orders/{$id}")->assertForbidden();
        $this->get("/api/orders/{$id}/proof", ['Accept' => 'application/json'])->assertForbidden();
        $this->post("/api/orders/{$id}/proof", ['proof' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])
            ->assertForbidden();
        $this->getJson('/api/orders')->assertJsonCount(0, 'data');
    }

    public function test_paid_order_cannot_be_approved_twice_or_cancelled(): void
    {
        $course = Course::factory()->paid()->create();
        $student = $this->actingAsRole('student');
        $id = $this->buy($course)->json('order.id');

        $this->actingAsRole('admin');
        $this->postJson("/api/orders/{$id}/approve")->assertOk(); // admin pode confirmar sem comprovativo
        $this->postJson("/api/orders/{$id}/approve")->assertStatus(400);

        $this->actingAsRole($student);
        $this->postJson("/api/orders/{$id}/cancel")->assertStatus(400);
    }

    public function test_admin_attaches_invoice_and_student_downloads_it(): void
    {
        $course = Course::factory()->paid()->create();
        $student = $this->actingAsRole('student');
        $id = $this->buy($course)->json('order.id');

        $this->actingAsRole('admin');
        $this->post("/api/orders/{$id}/invoice", ['invoice_number' => 'FT 2026/1'], ['Accept' => 'application/json'])
            ->assertStatus(400); // ainda não paga
        $this->postJson("/api/orders/{$id}/approve");
        $this->post("/api/orders/{$id}/invoice", [
            'invoice_number' => 'FT 2026/1',
            'invoice' => UploadedFile::fake()->create('fatura.pdf', 50, 'application/pdf'),
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('order.invoice_number', 'FT 2026/1')
            ->assertJsonPath('order.has_invoice_file', true);

        $this->actingAsRole($student);
        $this->get("/api/orders/{$id}/invoice")->assertOk()->assertDownload("fatura-CAP-" . sprintf('%06d', $id) . ".pdf");
    }

    public function test_payment_methods_are_public(): void
    {
        config(['payment.methods.multicaixa_express.details.phone' => '900 000 000', 'payment.methods.paypay.details.phone' => '900 000 001']);

        $this->getJson('/api/payment-methods')
            ->assertOk()
            ->assertJsonPath('currency', 'AOA')
            ->assertJsonCount(3, 'methods');
    }

    public function test_methods_without_details_are_hidden_and_rejected(): void
    {
        config(['payment.methods.multicaixa_express.details.phone' => null, 'payment.methods.paypay.details.phone' => '']);

        $this->getJson('/api/payment-methods')
            ->assertOk()
            ->assertJsonCount(1, 'methods')
            ->assertJsonPath('methods.0.key', 'bank_transfer');

        $course = Course::factory()->paid()->create();
        $this->actingAsRole('student');
        $this->buy($course, 'paypay')->assertStatus(422)->assertJsonValidationErrors('payment_method');
    }
}
