<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExportInvoiceCreationBugTest extends TestCase
{
    use RefreshDatabase;

    private function makeOrganization(): Organization
    {
        return Organization::create([
            'name' => 'Acme Export SARL',
            'adresse' => 'Cotonou',
            'email' => 'acme@example.com',
            'phone' => '+22997000000',
            'plan' => 'business',
            'is_active' => true,
            'ifu' => '9999900000015',
            'emcef_token' => 'fake-token',
            'emcef_active' => true,
        ]);
    }

    private function actingAsOrgUser(Organization $organization): User
    {
        $user = User::create([
            'fullname' => 'Org Admin',
            'email' => 'admin@' . uniqid() . '.test',
            'password' => 'password',
            'organization_id' => $organization->id,
            'role' => 'admin',
            'status' => 'actif',
        ]);

        Sanctum::actingAs($user);

        return $user;
    }

    // Reproduit exactement le scénario signalé : coche "Facture à
    // l'exportation" (is_export=true) + "Normaliser automatiquement"
    // (auto_normalize=true) à la création, et vérifie ce qui est réellement
    // envoyé à e-MCF.
    public function test_export_checkbox_at_creation_is_reflected_in_normalization(): void
    {
        $organization = $this->makeOrganization();
        $this->actingAsOrgUser($organization);

        $capturedPayload = null;

        Http::fake(function ($request) use (&$capturedPayload) {
            if ($request->method() === 'GET') {
                return Http::response(['status' => true], 200);
            }
            if (str_contains($request->url(), '/confirm')) {
                return Http::response([
                    'codeMECeFDGI' => 'CODE-XYZ',
                    'qrCode' => 'QR-DATA',
                    'nim' => 'TS01000021',
                    'counters' => '1/1',
                ], 200);
            }
            $capturedPayload = $request->data();
            return Http::response(['uid' => 'uid-123'], 200);
        });

        $response = $this->postJson('/api/invoices', [
            'invoice_number' => 'EXP-BUG-001',
            'is_export' => true,
            'auto_normalize' => true,
            'payment_type' => 'ESPECES',
            'due_at' => now()->toDateString(),
            'echeance_at' => now()->addDays(30)->toDateString(),
            'items' => [
                [
                    'description' => 'Prestation export',
                    'quantity' => 1,
                    'unit_price' => 100000,
                    'vat_rate' => 0,
                ],
            ],
        ]);

        $response->assertCreated();

        // 1. La facture est bien enregistrée en base avec type EV
        $response->assertJsonPath('data.type', 'EV');
        $this->assertDatabaseHas('invoices', [
            'invoice_number' => 'EXP-BUG-001',
            'type' => 'EV',
        ]);

        // 2. La normalisation a bien été tentée et a réussi
        $response->assertJsonPath('normalization.attempted', true);
        $response->assertJsonPath('normalization.success', true);

        // 3. Le VRAI type envoyé à e-MCF doit être EV, pas FV
        $this->assertNotNull($capturedPayload, "Le payload envoyé à e-MCF n'a pas été capturé.");
        $this->assertSame('EV', $capturedPayload['type'], "e-MCF a reçu '{$capturedPayload['type']}' au lieu de 'EV' malgré is_export=true.");
    }

    // Même test sans auto_normalize, pour vérifier que le type EV est déjà
    // correct EN BASE dès la création (avant toute normalisation manuelle).
    public function test_export_checkbox_sets_type_even_without_auto_normalize(): void
    {
        $organization = $this->makeOrganization();
        $this->actingAsOrgUser($organization);

        $response = $this->postJson('/api/invoices', [
            'invoice_number' => 'EXP-BUG-002',
            'is_export' => true,
            'due_at' => now()->toDateString(),
            'echeance_at' => now()->addDays(30)->toDateString(),
            'items' => [
                ['description' => 'Prestation export', 'quantity' => 1, 'unit_price' => 100000, 'vat_rate' => 0],
            ],
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.type', 'EV');
        $response->assertJsonPath('normalization', null); // pas de normalisation tentée
    }

    // Normalisation MANUELLE (bouton "Normaliser" séparé, après création) sur
    // une facture déjà créée avec is_export=true : doit aussi envoyer EV.
    public function test_manual_normalize_button_sends_ev_for_export_invoice(): void
    {
        $organization = $this->makeOrganization();
        $this->actingAsOrgUser($organization);

        $create = $this->postJson('/api/invoices', [
            'invoice_number' => 'EXP-BUG-003',
            'is_export' => true,
            'due_at' => now()->toDateString(),
            'echeance_at' => now()->addDays(30)->toDateString(),
            'items' => [
                ['description' => 'Prestation export', 'quantity' => 1, 'unit_price' => 100000, 'vat_rate' => 0],
            ],
        ]);

        $invoiceId = $create->json('data.id');
        Invoice::whereKey($invoiceId)->update(['status' => 'paid']);

        $capturedPayload = null;

        Http::fake(function ($request) use (&$capturedPayload) {
            if ($request->method() === 'GET') {
                return Http::response(['status' => true], 200);
            }
            if (str_contains($request->url(), '/confirm')) {
                return Http::response([
                    'codeMECeFDGI' => 'CODE-XYZ',
                    'qrCode' => 'QR-DATA',
                    'nim' => 'TS01000021',
                    'counters' => '1/1',
                ], 200);
            }
            $capturedPayload = $request->data();
            return Http::response(['uid' => 'uid-123'], 200);
        });

        $response = $this->postJson("/api/invoices/{$invoiceId}/normalize", [
            'payment_type' => 'ESPECES',
        ]);

        $response->assertOk();
        $this->assertNotNull($capturedPayload);
        $this->assertSame('EV', $capturedPayload['type']);
    }

    // Reproduit le nouveau flux demandé : la facture est créée SANS avoir
    // coché "export" (donc FV par défaut), mais au moment de cliquer sur
    // "Normaliser", l'utilisateur choisit finalement EV dans le dialog — ce
    // choix, fait juste avant l'envoi à la DGI, doit prévaloir.
    public function test_choosing_export_at_normalize_time_overrides_initial_type(): void
    {
        $organization = $this->makeOrganization();
        $this->actingAsOrgUser($organization);

        $create = $this->postJson('/api/invoices', [
            'invoice_number' => 'EXP-BUG-004',
            'due_at' => now()->toDateString(),
            'echeance_at' => now()->addDays(30)->toDateString(),
            'items' => [
                ['description' => 'Prestation', 'quantity' => 1, 'unit_price' => 100000, 'vat_rate' => 0],
            ],
        ]);

        $create->assertJsonPath('data.type', 'FV');
        $invoiceId = $create->json('data.id');

        $this->putJson("/api/invoices/{$invoiceId}", ['is_export' => true])
            ->assertOk()
            ->assertJsonPath('data.type', 'EV');

        Invoice::whereKey($invoiceId)->update(['status' => 'paid']);

        $capturedPayload = null;
        Http::fake(function ($request) use (&$capturedPayload) {
            if ($request->method() === 'GET') {
                return Http::response(['status' => true], 200);
            }
            if (str_contains($request->url(), '/confirm')) {
                return Http::response([
                    'codeMECeFDGI' => 'CODE-XYZ', 'qrCode' => 'QR', 'nim' => 'TS01000021', 'counters' => '1/1',
                ], 200);
            }
            $capturedPayload = $request->data();
            return Http::response(['uid' => 'uid-123'], 200);
        });

        $response = $this->postJson("/api/invoices/{$invoiceId}/normalize");

        $response->assertOk();
        $this->assertSame('EV', $capturedPayload['type']);
    }
}
