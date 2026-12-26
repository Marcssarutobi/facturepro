<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\InvoiceItems;
use App\Models\ItemTemplate;
use App\Models\Organization;
use App\Models\StockMovement;
use App\Services\StockService;
use App\Services\EmcefNormalizationService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Illuminate\Support\Facades\Mail;
use SimpleSoftwareIO\QrCode\Facades\QrCode;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;

class InvoiceController extends Controller
{
    public function __construct(private readonly EmcefNormalizationService $normalizationService, private readonly StockService $stockService)
    {
    }

    // GET /api/invoices
    public function index(Request $request): JsonResponse
    {
        $query = Invoice::where('organization_id', $request->user()->organization_id)
            ->with(['customer', 'user', 'items']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }

        $invoices = $query->latest()->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $invoices,
        ]);
    }

    // POST /api/invoices
    public function store(Request $request): JsonResponse
    {

        // ✅ Vérification limite factures
        if (!$request->user()->organization->canCreateInvoice()) {
            return response()->json([
                'success' => false,
                'message' => 'Limite de 3 factures par mois atteinte. Passez au plan Pro.',
            ], 403);
        }

        // ✅ Vérification abonnement expiré
        if ($request->user()->organization->isExpired()) {
            return response()->json([
                'success' => false,
                'message' => 'Votre abonnement est expiré. Renouvelez votre plan.',
            ], 403);
        }

        $validated = $request->validate([
            'customer_id' => [
                'nullable',
                Rule::exists('customers', 'id')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
            'anonymous_customer_name' => 'nullable|string|max:255',
            'invoice_number' => [
                'nullable', 'string', 'max:60',
                Rule::unique('invoices', 'invoice_number')->where('organization_id', $request->user()->organization_id),
            ],
            'status' => 'nullable|in:draft,sent,paid',
            'due_at' => 'required|date',
            'echeance_at' => 'required|date',
            'total_tva' => 'nullable|numeric|min:0',
            'items' => 'required|array|min:1',
            'items.*.description' => 'required|string',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.vat_rate' => 'nullable|numeric|min:0|max:1',
            // Module Stock & Vente (plan Business) : une ligne peut référencer
            // un produit du catalogue au lieu d'une simple saisie libre.
            // Reste facultatif — les deux modes coexistent sur une même facture.
            'items.*.product_id' => [
                'nullable',
                Rule::exists('products', 'id')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
            'items.*.location_id' => [
                'nullable',
                'required_with:items.*.product_id',
                Rule::exists('locations', 'id')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
            // ✅ Groupe de taxation e-MECeF (A = Exonéré, B = Taxable 18%)
            'items.*.tax_group' => 'nullable|in:A,B',
            // ✅ Taxe spécifique (T.S.), montant total pour la quantité entière
            'items.*.specific_tax' => 'nullable|numeric|min:0',
            // ✅ Normalisation automatique à la création
            'auto_normalize' => 'sometimes|boolean',
            'payment_type' => 'nullable|in:ESPECES,MOBILEMONEY,CARTEBANCAIRE,VIREMENT,CHEQUES,CREDIT,AUTRE',
            // ✅ Facture de vente à l'exportation (client hors du Bénin) -> type EV au lieu de FV
            'is_export' => 'sometimes|boolean',
            // ✅ AIB (Acompte sur Impôt sur le Bénéfice) : N/A (null), 1% ou 5%
            'aib_rate' => 'nullable|in:1,5',
        ]);

        $invoice = DB::transaction(function () use ($validated, $request) {
            // Verrou sur l'organisation : quota et numérotation sans doublon.
            $organization = Organization::whereKey($request->user()->organization_id)->lockForUpdate()->first();
            abort_unless($organization->canCreateInvoice(), 403, 'Limite mensuelle de factures atteinte. Passez au plan Pro.');

            $totalHt = collect($validated['items'])->sum(
                fn ($item) => $item['quantity'] * $item['unit_price']
            );

            $totalTva = collect($validated['items'])->sum(
                fn ($item) => $item['quantity'] * $item['unit_price'] * ($item['vat_rate'] ?? 0)
            );

            $totalTtc = $totalHt + $totalTva;

            // ✅ Générer nom client anonyme si pas de customer_id
            $anonymousName = null;

            if (empty($validated['customer_id'])) {
                $anonymousName = $validated['anonymous_customer_name']
                    ?? 'Client comptant';
            }

            // ✅ Type e-MECeF : FV (vente locale) ou EV (vente à l'exportation)
            $type = Invoice::resolveType(false, (bool) ($validated['is_export'] ?? false));

            // ✅ AIB : calculée hors TVA. Imposée à 5 % pour un particulier
            // sans entreprise ; le total TTC de la facture ne change pas.
            $aibRate = $organization->aib_unregistered
                ? Organization::AIB_UNREGISTERED_RATE
                : (isset($validated['aib_rate']) ? (float) $validated['aib_rate'] : null);
            $aibAmount = $this->aibAmount($totalHt, $aibRate);

            $invoice = Invoice::create([
                'customer_id' => $validated['customer_id'] ?? null,
                'anonymous_customer_name' => $anonymousName, // ✅ ICI
                'invoice_number' => $validated['invoice_number'] ?? $this->nextInvoiceNumber($organization->id),
                'status' => $validated['status'] ?? 'draft',
                'payment_type' => $validated['payment_type'] ?? null,
                'due_at' => $validated['due_at'],
                'echeance_at' => $validated['echeance_at'],
                'total_tva' => $totalTva,
                'total_ht' => $totalHt,
                'total_ttc' => $totalTtc,
                'user_id' => $request->user()->id,
                'organization_id' => $request->user()->organization_id,
                'type' => $type,
                'aib_rate' => $aibRate,
                'aib_amount' => $aibAmount,
            ]);

            foreach ($validated['items'] as $item) {
                $item['tax_group'] = InvoiceItems::resolveTaxGroup(
                    $item['tax_group'] ?? null,
                    (float) ($item['vat_rate'] ?? 0)
                );

                $invoiceItem = $invoice->items()->create($item);

                // Si la ligne référence un produit du catalogue (module Stock
                // & Vente), on décrémente le stock de l'emplacement choisi et
                // on journalise le mouvement, comme une vente classique.
                $this->sellFromStock($invoiceItem, $item, $request->user());
            }

            // On ne mémorise dans les suggestions de saisie libre (ItemTemplate)
            // que les lignes qui n'utilisent pas le catalogue produit — comme
            // demandé, les deux mécanismes restent bien séparés.
            $freeTextItems = collect($validated['items'])
                ->reject(fn ($item) => !empty($item['product_id']))
                ->all();
            $this->upsertItemTemplates($request->user()->organization_id, $freeTextItems);

            return $invoice;
        });

        // ✅ Normalisation automatique (hors transaction : appel HTTP externe vers e-MCF)
        $normalization = $this->maybeAutoNormalize($invoice, $request, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Facture créée avec succès',
            'data' => $invoice->load(['customer', 'items']),
            'normalization' => $normalization,
        ], 201);
    }

    // Si `auto_normalize` est demandé : passe la facture en "payée" puis tente
    // de la normaliser auprès d'e-MCF. La facture reste enregistrée même si la
    // normalisation échoue (l'utilisateur pourra réessayer manuellement).
    private function maybeAutoNormalize(Invoice $invoice, Request $request, array $validated): ?array
    {
        if (empty($validated['auto_normalize'])) {
            return null;
        }

        // Un avoir garde son statut : il ne devient "payé" que si la vente l'était
        if (!$invoice->isCreditNote()) {
            $invoice->update(['status' => 'paid']);
        }

        $result = $this->normalizationService->normalize(
            $invoice,
            $request->user(),
            $validated['payment_type'] ?? null
        );

        if ($result['success']) {
            $invoice->setRawAttributes($result['invoice']->getAttributes());
        }

        return [
            'attempted' => true,
            'success' => $result['success'],
            'message' => $result['message'],
        ];
    }

    // Sort du stock une ligne liée à un produit du catalogue
    private function sellFromStock($invoiceItem, array $item, $user): void
    {
        if (empty($item['product_id']) || empty($item['location_id'])) {
            return;
        }

        $this->stockService->decrease(
            $user->organization_id,
            (int) $item['product_id'],
            (int) $item['location_id'],
            (int) $item['quantity'],
            $user->id,
            'sale',
            null,
            $invoiceItem->id
        );
    }

    private function nextInvoiceNumber(int $organizationId): string
    {
        $prefix = 'FAC-' . now()->year . '-';
        $last = Invoice::where('organization_id', $organizationId)
            ->where('invoice_number', 'like', $prefix . '%')
            ->pluck('invoice_number')
            ->map(fn ($n) => (int) substr($n, strlen($prefix)))
            ->max() ?? 0;

        return $prefix . str_pad((string) ($last + 1), 5, '0', STR_PAD_LEFT);
    }

    // Enregistre/actualise le "catalogue" de descriptions utilisées par l'organisation,
    // pour l'autocomplétion (ItemTemplateController::index). Le prix (et la TVA) est
    // toujours écrasé par la dernière valeur saisie pour cette description.
    private function upsertItemTemplates(int $organizationId, array $items): void
    {
        foreach ($items as $item) {
            $description = trim($item['description']);

            if ($description === '') {
                continue;
            }

            ItemTemplate::updateOrCreate(
                [
                    'organization_id' => $organizationId,
                    'description' => $description,
                ],
                [
                    'unit_price' => $item['unit_price'],
                    'vat_rate' => $item['vat_rate'] ?? 0,
                ]
            );
        }
    }

    // POST /api/invoices/{invoice}/credit-note
    // Crée une facture d'avoir (FA) à partir d'une facture de vente normalisée :
    // - scope = "total"   -> reprend toutes les lignes de la facture d'origine
    // - scope = "partiel" -> reprend une seule ligne (article), avec une quantité <= quantité facturée
    public function storeCreditNote(Request $request, Invoice $invoice): JsonResponse
    {
        $this->ensureSameOrganization($request, $invoice);

        if ($invoice->isCreditNote()) {
            return response()->json([
                'success' => false,
                'message' => "Impossible de créer un avoir à partir d'une facture d'avoir.",
            ], 422);
        }

        if (!$invoice->is_normalized || empty($invoice->emcef_code)) {
            return response()->json([
                'success' => false,
                'message' => "La facture de vente d'origine doit d'abord être normalisée avant de pouvoir émettre un avoir.",
            ], 422);
        }

        $validated = $request->validate([
            'scope' => 'required|in:total,partiel',
            'item_id' => 'required_if:scope,partiel|nullable|integer',
            'quantity' => 'nullable|integer|min:1',
            // ✅ Normalisation automatique à la création de l'avoir
            'auto_normalize' => 'sometimes|boolean',
            // Faux si la marchandise n'est pas revendable (cassée, périmée)
            'restock' => 'sometimes|boolean',
            'payment_type' => 'nullable|in:ESPECES,MOBILEMONEY,CARTEBANCAIRE,VIREMENT,CHEQUES,CREDIT,AUTRE',
        ]);

        $invoice->load('items');

        if ($invoice->items->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Cette facture n'a aucune ligne à créditer.",
            ], 422);
        }

        $creditNote = DB::transaction(function () use ($invoice, $validated, $request) {
            // Le verrou empêche deux avoirs simultanés de dépasser la facture
            Invoice::whereKey($invoice->id)->lockForUpdate()->first();

            $wanted = $validated['scope'] === 'partiel'
                ? $invoice->items->where('id', (int) $validated['item_id'])
                : $invoice->items;
            abort_if($wanted->isEmpty(), 422, "Cet article n'appartient pas à la facture d'origine.");

            $itemsPayload = [];
            $returns = [];
            foreach ($wanted as $item) {
                $returned = $this->stockService->returnedQuantity($item->id);
                $remaining = $item->quantity - $returned;
                $quantity = $validated['scope'] === 'partiel'
                    ? (int) ($validated['quantity'] ?? $remaining)
                    : $remaining;

                abort_if($quantity > $remaining, 422, "Il ne reste que {$remaining} unité(s) à créditer sur cette ligne.");
                if ($quantity < 1) {
                    continue;
                }

                $returns[] = [$item, $quantity, $returned];
                $itemsPayload[] = [
                    'description' => $item->description,
                    'quantity' => $quantity,
                    'unit_price' => $item->unit_price,
                    'vat_rate' => $item->vat_rate,
                    'tax_group' => $item->tax_group,
                    'specific_tax' => round((float) $item->specific_tax * $quantity / $item->quantity, 2),
                    'original_item_id' => $item->id,
                ];
            }
            abort_if(!$itemsPayload, 422, 'Cette facture a déjà été entièrement créditée.');

            $totalHt = collect($itemsPayload)->sum(
                fn ($item) => $item['quantity'] * $item['unit_price']
            );

            $totalTva = collect($itemsPayload)->sum(
                fn ($item) => $item['quantity'] * $item['unit_price'] * ($item['vat_rate'] ?? 0)
            );

            $totalTtc = $totalHt + $totalTva;

            $creditNote = Invoice::create([
                'invoice_number' => $this->generateCreditNoteNumber($invoice),
                // L'avoir d'une vente encaissée se déduit du chiffre d'affaires
                'status' => $invoice->status === 'paid' ? 'paid' : 'sent',
                // ✅ FA pour un avoir local, EA si la facture de vente d'origine
                // était une facture d'exportation (EV).
                'type' => Invoice::resolveType(true, $invoice->isExport()),
                'original_invoice_id' => $invoice->id,
                'credit_scope' => $validated['scope'],
                'customer_id' => $invoice->customer_id,
                'anonymous_customer_name' => $invoice->anonymous_customer_name,
                'due_at' => now()->toDateString(),
                'echeance_at' => now()->toDateString(),
                'total_ht' => $totalHt,
                'total_tva' => $totalTva,
                'total_ttc' => $totalTtc,
                'aib_rate' => $invoice->aib_rate,
                'aib_amount' => $this->aibAmount($totalHt, $invoice->aib_rate),
                'user_id' => $request->user()->id,
                'organization_id' => $request->user()->organization_id,
            ]);

            foreach ($itemsPayload as $item) {
                $creditNote->items()->create($item);
            }

            if ($validated['restock'] ?? true) {
                foreach ($returns as [$item, $quantity, $offset]) {
                    $this->stockService->returnSaleItem($invoice, $item, $quantity, $offset, $request->user());
                }
            }

            return $creditNote;
        });

        // ✅ Normalisation automatique (hors transaction : appel HTTP externe vers e-MCF)
        $normalization = $this->maybeAutoNormalize($creditNote, $request, $validated);

        $message = $normalization && $normalization['success']
            ? "Avoir créé et normalisé avec succès."
            : 'Avoir créé avec succès. Vous pouvez maintenant le normaliser.';

        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $creditNote->load(['customer', 'items', 'originalInvoice']),
            'normalization' => $normalization,
        ], 201);
    }

    private function aibAmount($totalHt, $rate): float
    {
        return $rate ? round((float) $totalHt * (float) $rate / 100, 2) : 0;
    }

    // Génère un numéro de facture unique pour un avoir, dérivé du numéro d'origine.
    private function generateCreditNoteNumber(Invoice $invoice): string
    {
        $base = 'AV-' . $invoice->invoice_number;
        $number = $base;
        $suffix = 1;

        while (Invoice::where('organization_id', $invoice->organization_id)->where('invoice_number', $number)->exists()) {
            $suffix++;
            $number = $base . '-' . $suffix;
        }

        return $number;
    }

    // GET /api/invoices/{id}
    public function show(Request $request, Invoice $invoice): JsonResponse
    {
        $this->ensureSameOrganization($request, $invoice);

        $invoice->load(['customer', 'user', 'items', 'organization', 'originalInvoice']);

        // ✅ Générer QR code si facture normalisée
        if ($invoice->is_normalized && $invoice->emcef_qr_code) {

            $renderer = new ImageRenderer(
                new RendererStyle(300),
                new SvgImageBackEnd() // ✅ PAS Imagick
            );

            $writer = new Writer($renderer);

            $qrCode = $writer->writeString($invoice->emcef_qr_code);

            $invoice->qr_code_base64 = 'data:image/svg+xml;base64,' . base64_encode($qrCode);
        }

        return response()->json([
            'success' => true,
            'data' => $invoice,
        ]);
    }

    // GET /api/invoices/{id}/pdf
    public function downloadPdf(Request $request, Invoice $invoice): BinaryFileResponse
    {
        $this->ensureSameOrganization($request, $invoice);

        $invoice->load(['customer', 'user', 'items', 'organization', 'originalInvoice']);

        $this->prepareForPdf($invoice);

        $pdf = Pdf::loadView($invoice->organization->invoicePdfView(), [
            'invoice' => $invoice,
        ])->setPaper('a4');

        $safeNumber    = preg_replace('/[^A-Za-z0-9\-_]/', '-', $invoice->invoice_number) ?: 'facture';
        $fileName      = $safeNumber . '.pdf';
        $relativePath  = 'temp/invoices/' . uniqid($safeNumber . '-', true) . '.pdf';

        Storage::disk('local')->put($relativePath, $pdf->output());

        return response()
            ->download(storage_path('app/' . $relativePath), $fileName, [
                'Content-Type' => 'application/pdf',
            ])
            ->deleteFileAfterSend(true);
    }

    // PUT /api/invoices/{id}/status
    public function updateStatus(Request $request, Invoice $invoice): JsonResponse
    {
        $this->ensureSameOrganization($request, $invoice);

        $request->validate([
            'status' => 'required|in:draft,sent,paid,overdue,cancelled',
        ]);

        DB::transaction(fn () => $this->changeStatus($request, $invoice, $request->status));

        return response()->json([
            'success' => true,
            'message' => 'Statut mis à jour',
            'data' => $invoice,
        ]);
    }

    private function changeStatus(Request $request, Invoice $invoice, string $status): void
    {
        $current = Invoice::whereKey($invoice->id)->lockForUpdate()->value('status');

        if ($status === $current) {
            return;
        }

        abort_if($invoice->isCreditNote() && $status === 'cancelled', 422, 'Un avoir ne peut pas être annulé.');
        abort_if($current === 'cancelled', 422, 'Une facture annulée ne peut pas être réactivée. Créez-en une nouvelle.');

        if ($invoice->is_normalized) {
            abort_if(in_array($status, ['draft', 'cancelled'], true), 422, 'Facture normalisée : émettez un avoir pour l\'annuler.');
        }

        if ($status === 'cancelled' && !$invoice->isCreditNote()) {
            $this->stockService->restoreInvoiceStock($invoice, $request->user(), 'Annulation facture');
        }

        $invoice->update(['status' => $status]);
    }

    // PUT /api/invoices/{id}
    public function update(Request $request, Invoice $invoice): JsonResponse
    {
        $this->ensureSameOrganization($request, $invoice);
        $this->ensureEditable($invoice);
        abort_if($invoice->status === 'cancelled', 422, 'Une facture annulée ne peut plus être modifiée.');

        $validated = $request->validate([
            'customer_id' => [
                'nullable',
                Rule::exists('customers', 'id')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
            'anonymous_customer_name' => 'nullable|string|max:255',
            'invoice_number' => [
                'sometimes',
                'string',
                Rule::unique('invoices', 'invoice_number')->where('organization_id', $invoice->organization_id)->ignore($invoice->id),
            ],
            'due_at' => 'sometimes|date',
            'echeance_at' => 'sometimes|date',
            'status' => 'sometimes|in:draft,sent,paid,overdue,cancelled',
            'total_tva' => 'nullable|numeric|min:0',
            'items' => 'sometimes|array|min:1',
            'items.*.description' => 'required_with:items|string',
            'items.*.quantity' => 'required_with:items|integer|min:1',
            'items.*.unit_price' => 'required_with:items|numeric|min:0',
            'items.*.vat_rate' => 'nullable|numeric|min:0|max:1',
            'items.*.tax_group' => 'nullable|in:A,B',
            'items.*.specific_tax' => 'nullable|numeric|min:0',
            'items.*.product_id' => [
                'nullable',
                Rule::exists('products', 'id')->where('organization_id', $invoice->organization_id),
            ],
            'items.*.location_id' => [
                'nullable',
                'required_with:items.*.product_id',
                Rule::exists('locations', 'id')->where('organization_id', $invoice->organization_id),
            ],
            // ✅ Facture de vente à l'exportation (client hors du Bénin) -> type EV au lieu de FV
            'is_export' => 'sometimes|boolean',
            // ✅ AIB (Acompte sur Impôt sur le Bénéfice) : N/A (null), 1% ou 5%
            'aib_rate' => 'nullable|in:1,5',
        ]);

        return DB::transaction(function () use ($invoice, $validated, $request) {
            $this->lockAndRecheck($invoice);
            // ✅ Une facture de vente ne peut basculer qu'entre FV et EV
            // (le type avoir FA/EA est déterminé à la création de l'avoir).
            if (array_key_exists('is_export', $validated) && !$invoice->isCreditNote()) {
                $invoice->type = Invoice::resolveType(false, (bool) $validated['is_export']);
            }

            if (array_key_exists('aib_rate', $validated)) {
                $invoice->aib_rate = $validated['aib_rate'] ?? null;
            }
            if ($request->user()->organization->aib_unregistered && !$invoice->isCreditNote()) {
                $invoice->aib_rate = Organization::AIB_UNREGISTERED_RATE;
            }
            // Le validateur ne doit pas écraser le taux imposé ci-dessus
            unset($validated['aib_rate']);
            $invoice->aib_amount = $this->aibAmount($invoice->total_ht, $invoice->aib_rate);

            if (isset($validated['items'])) {
                // Rendre l'ancien stock avant de vendre les nouvelles lignes.
                // Un client ancien qui ne renvoie pas product_id le conserve.
                $previous = $invoice->items()->get();
                foreach ($validated['items'] as $i => $item) {
                    $old = $previous->firstWhere('description', $item['description']);
                    if (!array_key_exists('product_id', $item) && $old?->product_id) {
                        $validated['items'][$i]['product_id'] = $old->product_id;
                        $validated['items'][$i]['location_id'] = $old->location_id;
                    }
                }
                // Mêmes produits et quantités : le stock ne bouge pas (un lot
                // périmé depuis la vente ne doit pas bloquer la correction)
                $stockKey = fn ($i) => data_get($i, 'product_id') ? data_get($i, 'product_id') . ':' . data_get($i, 'location_id') . ':' . (int) data_get($i, 'quantity') : null;
                $sameStock = $previous->map($stockKey)->filter()->sort()->values()->all()
                    === collect($validated['items'])->map($stockKey)->filter()->sort()->values()->all();
                if (!$sameStock) {
                    $this->stockService->restoreInvoiceStock($invoice, $request->user(), 'Modification facture');
                }
                $invoice->items()->delete();

                $totalHt = collect($validated['items'])->sum(
                    fn ($item) => $item['quantity'] * $item['unit_price']
                );
                $totalTva = collect($validated['items'])->sum(
                    fn ($item) => $item['quantity'] * $item['unit_price'] * ($item['vat_rate'] ?? 0)
                );
                $totalTtc = $totalHt + $totalTva;

                $invoice->aib_amount = $this->aibAmount($totalHt, $invoice->aib_rate);

                foreach ($validated['items'] as $item) {
                    $item['tax_group'] = InvoiceItems::resolveTaxGroup(
                        $item['tax_group'] ?? null,
                        (float) ($item['vat_rate'] ?? 0)
                    );

                    $created = $invoice->items()->create($item);
                    if (!$sameStock) {
                        $this->sellFromStock($created, $item, $request->user());
                    } elseif ($key = $stockKey($created)) {
                        $old = $previous->first(fn ($p) => $stockKey($p) === $key);
                        StockMovement::where('invoice_item_id', $old->id)->update(['invoice_item_id' => $created->id]);
                        $previous = $previous->reject(fn ($p) => $p->id === $old->id);
                    }
                }

                $this->upsertItemTemplates($invoice->organization_id, collect($validated['items'])->reject(fn ($i) => !empty($i['product_id']))->all());

                $validated['total_ht'] = $totalHt;
                $validated['total_tva'] = $totalTva;
                $validated['total_ttc'] = $totalTtc;
                unset($validated['items']);
            }

            $status = $validated['status'] ?? null;
            unset($validated['status'], $validated['is_export']);
            $invoice->update($validated);
            if ($status) {
                $this->changeStatus($request, $invoice, $status);
            }

            return response()->json([
                'success' => true,
                'message' => 'Facture mise à jour',
                'data' => $invoice->load(['customer', 'items']),
            ]);
        });
    }

    // DELETE /api/invoices/{id}
    public function destroy(Request $request, Invoice $invoice): JsonResponse
    {
        $this->ensureSameOrganization($request, $invoice);
        $this->ensureEditable($invoice);

        DB::transaction(function () use ($request, $invoice) {
            $this->lockAndRecheck($invoice);
            if ($invoice->status !== 'cancelled') {
                $this->stockService->restoreInvoiceStock($invoice, $request->user(), 'Suppression facture');
            }
            $invoice->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Facture supprimée',
        ]);
    }

    // POST /api/invoices/{invoice}/send
    public function send(Request $request, Invoice $invoice): JsonResponse
    {

        // ✅ Vérifier le plan
        if (!$request->user()->organization->hasFeature('email_invoices')) {
            return response()->json([
                'success' => false,
                'message' => 'L\'envoi de factures par email nécessite le plan Pro ou Business.',
            ], 403);
        }

        $request->validate([
            'message' => 'nullable|string|max:1000',
        ]);

        $invoice->load(['customer', 'items', 'organization', 'user', 'originalInvoice']);

        $this->prepareForPdf($invoice);

        // Vérifier que le client a un email
        if (!$invoice->customer?->email) {
            return response()->json([
                'success' => false,
                'message' => 'Ce client n\'a pas d\'adresse email.',
            ], 422);
        }

        $pdfPath = null;

        try {
            // ── 1. Générer le PDF ──────────────────────────
            $statusLabels = [
                'draft'     => 'Brouillon',
                'sent'      => 'Envoyée',
                'paid'      => 'Payée',
                'overdue'   => 'En retard',
                'cancelled' => 'Annulée',
            ];

            $pdf = Pdf::loadView($invoice->organization->invoicePdfView(), [
                'invoice'      => $invoice,
                'organization' => $invoice->organization,
                'statusLabels' => $statusLabels,
            ])->setPaper('a4', 'portrait');

            // ── 2. Stocker temporairement ──────────────────
            $filename = 'invoice_' . $invoice->invoice_number . '_' . now()->timestamp . '.pdf';
            $pdfPath  = 'invoices_temp/' . $filename;

            Storage::put($pdfPath, $pdf->output());
            $fullPath = Storage::path($pdfPath);

            // ── 3. Envoyer l'email ─────────────────────────
            $customMessage = $request->message ?? "Veuillez trouver ci-joint votre facture {$invoice->invoice_number}.";

            Mail::send('emails.invoice', [
                'invoice'       => $invoice,
                'customer'      => $invoice->customer,
                'organization'  => $invoice->organization,
                'customMessage' => $customMessage,
                'statusLabels'  => $statusLabels,
            ], function ($mail) use ($invoice, $fullPath, $filename) {
                $mail->to($invoice->customer->email, $invoice->customer->fullname)
                    ->subject(($invoice->isCreditNote() ? 'Avoir' : 'Facture') . " {$invoice->invoice_number} — {$invoice->organization->name}")
                    ->attach($fullPath, [
                        'as'   => $filename,
                        'mime' => 'application/pdf',
                    ]);
            });

            // ── 4. Supprimer le PDF du storage ─────────────
            Storage::delete($pdfPath);

            // ── 5. Mettre à jour le statut en "sent" ───────
            if ($invoice->status === 'draft') {
                $invoice->update(['status' => 'sent']);
            }

            return response()->json([
                'success' => true,
                'message' => "Facture envoyée avec succès à {$invoice->customer->email}",
                'data'    => $invoice->fresh(),
            ]);

        } catch (\Exception $e) {

            report($e);

            // Nettoyer le PDF si erreur
            if ($pdfPath && Storage::exists($pdfPath)) {
                Storage::delete($pdfPath);
            }

            return response()->json([
                'success' => false,
                'message' => "L'envoi a échoué. Vérifiez la configuration e-mail puis réessayez.",
            ], 500);
        }
    }

    // Deux requêtes simultanées ne doivent pas rendre le stock deux fois
    private function lockAndRecheck(Invoice $invoice): void
    {
        $fresh = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
        $invoice->setRawAttributes($fresh->getAttributes(), true);
        $this->ensureEditable($invoice);
    }

    private function ensureEditable(Invoice $invoice): void
    {
        abort_if($invoice->is_normalized, 422, 'Cette facture est normalisée : elle ne peut plus être modifiée ni supprimée. Émettez un avoir.');
        abort_if($invoice->isCreditNote(), 422, 'Un avoir ne peut pas être modifié ni supprimé.');
        abort_if($invoice->creditNotes()->exists(), 422, 'Cette facture a des avoirs : elle est verrouillée.');
    }

    private function prepareForPdf(Invoice $invoice): void
    {
        if ($invoice->organization->logo) {
            $path = str_replace(url('/storage'), storage_path('app/public'), $invoice->organization->logo);
            $mime = match (strtolower(pathinfo($path, PATHINFO_EXTENSION))) {
                'jpg', 'jpeg' => 'image/jpeg',
                default => 'image/png',
            };
            $invoice->organization->logo_base64 = is_file($path)
                ? 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($path))
                : null;
        }

        if ($invoice->is_normalized && $invoice->emcef_qr_code) {
            $writer = new Writer(new ImageRenderer(new RendererStyle(300), new SvgImageBackEnd()));
            $invoice->qr_code_base64 = 'data:image/svg+xml;base64,' . base64_encode($writer->writeString($invoice->emcef_qr_code));
        }
    }

    private function ensureSameOrganization(Request $request, Invoice $invoice): void
    {
        abort_unless($invoice->organization_id === $request->user()->organization_id, 404);
    }
}
