<?php

namespace Tests\Feature;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AibTest extends TestCase
{
    use RefreshDatabase;

    private function invoice(bool $unregistered, ?int $rate = null)
    {
        $org = Organization::create(['name' => 'O', 'email' => uniqid() . '@example.test', 'plan' => 'pro', 'country' => 'Bénin', 'adresse' => 'Cotonou', 'phone' => substr(uniqid('+229'), 0, 18), 'is_active' => true, 'plan_expires_at' => now()->addMonth(), 'aib_unregistered' => $unregistered]);
        Sanctum::actingAs(User::create(['fullname' => 'X', 'email' => uniqid() . '@example.test', 'password' => 'motdepasse-long', 'role' => 'admin', 'status' => 'actif', 'organization_id' => $org->id]));

        return $this->postJson('/api/invoices', [
            'due_at' => now()->toDateString(), 'echeance_at' => now()->toDateString(), 'aib_rate' => $rate,
            'items' => [['description' => 'Conseil', 'quantity' => 1, 'unit_price' => 100000, 'vat_rate' => 0.18]],
        ])->assertSuccessful();
    }

    public function test_individual_always_pays_five_percent_excluding_vat(): void
    {
        $data = $this->invoice(true, 1)->json('data');
        $this->assertEquals(5, $data['aib_rate']);
        $this->assertEquals(5000, $data['aib_amount']);
        $this->assertEquals(118000, $data['total_ttc']);

        $updated = $this->putJson("/api/invoices/{$data['id']}", ['aib_rate' => null])->assertOk()->json('data');
        $this->assertEquals(5, $updated['aib_rate']);
    }

    public function test_company_keeps_its_choice(): void
    {
        $this->assertEquals(1000, $this->invoice(false, 1)->json('data.aib_amount'));
        $this->assertNull($this->invoice(false)->json('data.aib_rate'));
    }
}
