<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Organization;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\ProductStock;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HardeningTest extends TestCase
{
    use RefreshDatabase;

    private Organization $org;
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->org = $this->makeOrg('a');
        $this->admin = $this->makeUser('admin');
        Sanctum::actingAs($this->admin);
    }

    private function makeOrg(string $k): Organization
    {
        return Organization::create(['name' => "Org $k", 'adresse' => 'Cotonou', 'email' => "$k@org.test", 'phone' => "+229$k", 'plan' => 'business', 'is_active' => true, 'max_users' => null]);
    }

    private function makeUser(string $role, ?Organization $org = null, array $extra = []): User
    {
        return User::create(array_merge(['fullname' => 'U', 'email' => uniqid() . '@t.test', 'password' => 'password123', 'organization_id' => ($org ?? $this->org)->id, 'role' => $role, 'status' => 'actif'], $extra));
    }

    private function stocked(int $qty, array $batch = []): array
    {
        $location = $this->org->locations()->create(['name' => 'Comptoir', 'type' => 'boutique', 'is_default' => true]);
        $product = Product::create(['organization_id' => $this->org->id, 'name' => 'Paracétamol', 'unit_price' => 500, 'tracks_expiry' => (bool) $batch]);
        $this->postJson('/api/stock/in', ['product_id' => $product->id, 'location_id' => $location->id, 'quantity' => $qty] + $batch)->assertCreated();

        return [$product, $location];
    }

    private function sell(Product $p, $l, int $qty, array $extra = [])
    {
        return $this->postJson('/api/invoices', $extra + [
            'status' => 'paid', 'due_at' => now()->toDateString(), 'echeance_at' => now()->toDateString(),
            'items' => [['description' => $p->name, 'quantity' => $qty, 'unit_price' => 500, 'product_id' => $p->id, 'location_id' => $l->id]],
        ]);
    }

    private function stock(Product $p): int
    {
        return (int) ProductStock::where('product_id', $p->id)->sum('quantity');
    }

    public function test_registration_uses_the_chosen_password_and_never_returns_it(): void
    {
        $data = ['name' => 'Pharma', 'email' => 'p@p.test', 'phone' => '+22901', 'plan' => 'free', 'adresse' => 'x', 'country' => 'Bénin'];
        $this->postJson('/api/organizations', $data)->assertJsonValidationErrors('password');
        $res = $this->postJson('/api/organizations', $data + ['password' => 'un-bon-secret', 'password_confirmation' => 'un-bon-secret'])->assertCreated();
        $this->assertStringNotContainsString('un-bon-secret', $res->getContent());
        $this->assertTrue(Hash::check('un-bon-secret', User::where('email', 'p@p.test')->first()->password));
    }

    public function test_member_cannot_manage_accounts(): void
    {
        $member = $this->makeUser('member');
        Sanctum::actingAs($member);
        $this->putJson("/api/users/{$member->id}", ['role' => 'admin'])->assertForbidden();
        $this->deleteJson("/api/users/{$this->admin->id}")->assertForbidden();
        $this->postJson('/api/users/invite', [])->assertForbidden();
    }

    public function test_last_admin_is_protected_and_suspended_user_is_locked_out(): void
    {
        $this->putJson("/api/users/{$this->admin->id}", ['role' => 'member'])->assertStatus(422);
        Sanctum::actingAs($this->makeUser('member', null, ['status' => 'suspendu']));
        $this->getJson('/api/invoices')->assertUnauthorized();
    }

    public function test_sale_return_and_over_credit(): void
    {
        [$p, $l] = $this->stocked(10);
        $id = $this->sell($p, $l, 4)->assertCreated()->assertJsonPath('data.invoice_number', 'FAC-' . now()->year . '-00001')->json('data.id');
        $this->assertSame(6, $this->stock($p));
        $this->assertDatabaseHas('invoices', ['id' => $id, 'status' => 'paid']);

        Invoice::whereKey($id)->update(['is_normalized' => true, 'emcef_code' => 'X']);
        $this->deleteJson("/api/invoices/$id")->assertStatus(422);
        $this->putJson("/api/invoices/$id", ['due_at' => now()->toDateString()])->assertStatus(422);
        $this->putJson("/api/invoices/$id/status", ['status' => 'cancelled'])->assertStatus(422);

        $item = Invoice::find($id)->items()->first()->id;
        $credit = fn ($q) => $this->postJson("/api/invoices/$id/credit-note", ['scope' => 'partiel', 'item_id' => $item, 'quantity' => $q]);
        $credit(3)->assertCreated();
        $this->assertSame(9, $this->stock($p));
        $credit(2)->assertStatus(422);
        $credit(1)->assertCreated();
        $credit(1)->assertStatus(422);
        $this->assertSame(10, $this->stock($p));
    }

    public function test_cancel_and_edit_keep_stock_right(): void
    {
        [$p, $l] = $this->stocked(10);
        $id = $this->sell($p, $l, 4)->json('data.id');
        $this->putJson("/api/invoices/$id", ['items' => [['description' => $p->name, 'quantity' => 1, 'unit_price' => 500]]])->assertOk();
        $this->assertSame(9, $this->stock($p));
        $this->putJson("/api/invoices/$id/status", ['status' => 'cancelled'])->assertOk();
        $this->assertSame(10, $this->stock($p));
        $this->putJson("/api/invoices/$id", ['items' => [['description' => $p->name, 'quantity' => 1, 'unit_price' => 500]]])->assertStatus(422);
        $this->assertSame(10, $this->stock($p));
        $this->deleteJson("/api/invoices/$id")->assertOk();
        $this->assertSame(10, $this->stock($p));
    }

    public function test_oversale_is_refused_and_creates_nothing(): void
    {
        [$p, $l] = $this->stocked(2);
        $this->sell($p, $l, 3)->assertStatus(422);
        $this->assertSame(0, Invoice::count());
        $this->assertSame(2, $this->stock($p));
    }

    public function test_batches_are_sold_first_expiry_first_and_expired_stock_is_blocked(): void
    {
        [$p, $l] = $this->stocked(5, ['batch_number' => 'LATE', 'expiry_date' => now()->addYear()->toDateString()]);
        $this->postJson('/api/stock/in', ['product_id' => $p->id, 'location_id' => $l->id, 'quantity' => 3])->assertJsonValidationErrors('expiry_date');
        $this->postJson('/api/stock/in', ['product_id' => $p->id, 'location_id' => $l->id, 'quantity' => 3, 'batch_number' => 'SOON', 'expiry_date' => now()->addDays(10)->toDateString()])->assertCreated();

        $id = $this->sell($p, $l, 4)->assertCreated()->json('data.id');
        $this->assertSame(0, (int) ProductBatch::where('batch_number', 'SOON')->value('quantity'));
        $this->assertSame(4, (int) ProductBatch::where('batch_number', 'LATE')->value('quantity'));
        $this->getJson('/api/stock/alerts')->assertOk();

        $this->putJson("/api/invoices/$id/status", ['status' => 'cancelled'])->assertOk();
        $this->assertSame(3, (int) ProductBatch::where('batch_number', 'SOON')->value('quantity'));

        $this->travel(30)->days();
        $this->sell($p, $l, 6)->assertStatus(422);
        $this->sell($p, $l, 5)->assertCreated();
    }

    public function test_invoice_numbers_are_per_organization_and_print_is_scoped(): void
    {
        [$p, $l] = $this->stocked(5);
        $id = $this->sell($p, $l, 1, ['invoice_number' => 'F-1'])->assertCreated()->json('data.id');
        $this->getJson("/api/invoices/$id/print-ticket")->assertOk();

        $other = $this->makeOrg('b');
        Sanctum::actingAs($this->makeUser('admin', $other));
        $this->getJson("/api/invoices/$id/print-ticket")->assertNotFound();
        $this->postJson('/api/invoices', ['invoice_number' => 'F-1', 'due_at' => now(), 'echeance_at' => now(), 'items' => [['description' => 'x', 'quantity' => 1, 'unit_price' => 1]]])->assertCreated();
    }

    public function test_anonymous_invoice_cannot_be_emailed_without_crashing(): void
    {
        [$p, $l] = $this->stocked(5);
        $id = $this->sell($p, $l, 1)->json('data.id');
        $this->postJson("/api/invoices/$id/send")->assertStatus(422);
    }

    public function test_invited_member_activates_through_the_code_once(): void
    {
        $this->postJson('/api/users/invite', ['fullname' => 'V', 'email' => 'v@t.test', 'role' => 'member'])->assertCreated()->assertJsonMissingPath('password');
        $user = User::where('email', 'v@t.test')->first();
        $user->forceFill(['reset_code' => Hash::make('ABCD1234')])->save();
        $data = ['email' => 'v@t.test', 'code' => 'abcd1234', 'password' => 'nouveau-secret', 'password_confirmation' => 'nouveau-secret'];
        $this->postJson('/api/password/reset', $data)->assertOk();
        $this->assertSame('actif', $user->fresh()->status);
        $this->postJson('/api/password/reset', $data)->assertStatus(422);
    }

    public function test_edit_without_stock_change_and_credit_note_rules(): void
    {
        [$p, $l] = $this->stocked(10, ['batch_number' => 'A', 'expiry_date' => now()->addDays(5)->toDateString()]);
        $id = $this->sell($p, $l, 4, ['status' => 'sent'])->json('data.id');
        $this->travel(10)->days();
        $line = ['description' => $p->name, 'quantity' => 4, 'unit_price' => 600];
        $this->putJson("/api/invoices/$id", ['items' => [$line]])->assertOk();
        $this->assertSame(6, $this->stock($p));
        Invoice::whereKey($id)->update(['is_normalized' => true, 'emcef_code' => 'X']);
        $note = $this->postJson("/api/invoices/$id/credit-note", ['scope' => 'total'])->assertCreated()->json('data.id');
        $this->putJson("/api/invoices/$note/status", ['status' => 'cancelled'])->assertStatus(422);
        $this->assertSame(10, $this->stock($p));
    }

    public function test_expired_batches_are_not_transferred_or_offered(): void
    {
        [$p, $l] = $this->stocked(3, ['batch_number' => 'OLD', 'expiry_date' => now()->addDay()->toDateString()]);
        $shop = $this->org->locations()->create(['name' => 'Rayon', 'type' => 'boutique']);
        $this->travel(3)->days();
        $this->postJson('/api/stock/transfer', ['product_id' => $p->id, 'from_location_id' => $l->id, 'to_location_id' => $shop->id, 'quantity' => 1])->assertStatus(422);
        $this->getJson('/api/products')->assertOk()->assertJsonFragment(['sellable' => 0]);
    }

    public function test_default_passwords_are_revoked(): void
    {
        $user = $this->makeUser('admin', null, ['password' => 'Admin@123']);
        (require database_path('migrations/2026_12_25_000002_revoke_default_passwords.php'))->up();
        $this->assertFalse(Hash::check('Admin@123', $user->fresh()->password));
        (require database_path('migrations/2026_12_25_000001_hardening_and_pharmacy.php'))->up();
    }

    public function test_email_case_does_not_matter_at_login(): void
    {
        $this->makeUser('admin', null, ['email' => 'casse@example.test', 'password' => 'motdepasse-long']);
        $this->postJson('/api/login', ['email' => 'Casse@Example.test', 'password' => 'motdepasse-long'])->assertOk();
    }
}
