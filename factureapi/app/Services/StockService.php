<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\ProductBatch;
use App\Models\ProductStock;
use App\Models\StockMovement;
use App\Models\User;

/**
 * Toute variation de stock passe par ici, à l'intérieur d'une transaction.
 * product_stocks porte le total ; product_batches détaille la partie suivie
 * par lot. Les sorties consomment les lots qui périment le plus tôt (FEFO)
 * et un lot périmé ne peut pas être vendu.
 */
class StockService
{
    public function transfer(int $organizationId, int $productId, int $fromLocationId, int $toLocationId, int $quantity, ?int $userId = null, ?string $note = null): StockMovement
    {
        $from = $this->stockRowForUpdate($productId, $fromLocationId);
        $this->ensureAvailable($from, $quantity, true);
        $to = $this->stockRowForUpdate($productId, $toLocationId);

        $batches = $this->consumeBatches($from, $quantity, true);
        $from->decrement('quantity', $quantity);
        $to->increment('quantity', $quantity);
        $this->addBatches($productId, $toLocationId, $batches);

        return $this->record($organizationId, $productId, $userId, 'transfer', $quantity, $note, null, $fromLocationId, $toLocationId, $batches);
    }

    public function increase(int $organizationId, int $productId, int $locationId, int $quantity, ?int $userId = null, ?string $note = null, ?int $invoiceItemId = null, array $batches = []): StockMovement
    {
        $this->stockRowForUpdate($productId, $locationId)->increment('quantity', $quantity);
        $this->addBatches($productId, $locationId, $batches);

        return $this->record($organizationId, $productId, $userId, 'stock_in', $quantity, $note, $invoiceItemId, null, $locationId, $batches);
    }

    public function decrease(int $organizationId, int $productId, int $locationId, int $quantity, ?int $userId = null, string $type = 'stock_out', ?string $note = null, ?int $invoiceItemId = null): StockMovement
    {
        $stock = $this->stockRowForUpdate($productId, $locationId);
        $isSale = $type === 'sale';
        $this->ensureAvailable($stock, $quantity, $isSale);

        $batches = $this->consumeBatches($stock, $quantity, $isSale);
        $stock->decrement('quantity', $quantity);

        return $this->record($organizationId, $productId, $userId, $type, $quantity, $note, $invoiceItemId, $locationId, null, $batches);
    }

    public function restoreInvoiceStock(Invoice $invoice, ?User $user = null, string $reason = 'Retour stock facture'): void
    {
        foreach ($invoice->items()->get() as $item) {
            $returned = $this->returnedQuantity($item->id);
            $this->returnSaleItem($invoice, $item, $item->quantity - $returned, $returned, $user, $reason);
        }
    }

    // Remet en stock $quantity unités d'une ligne vendue, en sautant les
    // $offset unités déjà retournées, avec les mêmes lots qu'à la sortie.
    public function returnSaleItem(Invoice $invoice, $item, int $quantity, int $offset = 0, ?User $user = null, string $reason = 'Retour client'): void
    {
        if (!$item->product_id || !$item->location_id || $quantity < 1) {
            return;
        }

        $sale = StockMovement::where('invoice_item_id', $item->id)->where('type', 'sale')->latest('id')->first();
        $batches = [];
        $skip = $offset;
        $left = $quantity;

        foreach ($sale?->batches ?? [] as $batch) {
            $skipped = min($skip, $batch['quantity']);
            $skip -= $skipped;
            $take = min($left, $batch['quantity'] - $skipped);

            if ($take > 0) {
                $batches[] = ['quantity' => $take] + $batch;
                $left -= $take;
            }
        }

        $this->increase($invoice->organization_id, $item->product_id, $item->location_id, $quantity, $user?->id, "{$reason} {$invoice->invoice_number}", $item->id, $batches);
    }

    // Unités d'une ligne de vente déjà reprises par des avoirs
    public function returnedQuantity(int $invoiceItemId): int
    {
        return (int) \App\Models\InvoiceItems::where('original_item_id', $invoiceItemId)->sum('quantity');
    }

    private function ensureAvailable(ProductStock $stock, int $quantity, bool $excludeExpired): void
    {
        $expired = $excludeExpired
            ? (int) ProductBatch::where('product_id', $stock->product_id)
                ->where('location_id', $stock->location_id)
                ->whereDate('expiry_date', '<', now()->toDateString())
                ->sum('quantity')
            : 0;
        $available = max(0, $stock->quantity - $expired);

        if ($available < $quantity) {
            $detail = $expired > 0 ? " {$expired} unité(s) périmée(s) sont exclues de la vente." : '';
            abort(422, "Stock insuffisant à cet emplacement ({$available} disponible).{$detail}");
        }
    }

    private function consumeBatches(ProductStock $stock, int $quantity, bool $excludeExpired): array
    {
        $query = ProductBatch::where('product_id', $stock->product_id)
            ->where('location_id', $stock->location_id)
            ->where('quantity', '>', 0)
            ->orderByRaw('expiry_date IS NULL')
            ->orderBy('expiry_date')
            ->orderBy('id')
            ->lockForUpdate();

        if ($excludeExpired) {
            $query->where(fn ($q) => $q->whereNull('expiry_date')->orWhereDate('expiry_date', '>=', now()->toDateString()));
        }

        $used = [];
        foreach ($query->get() as $batch) {
            if ($quantity < 1) {
                break;
            }

            $take = min($quantity, $batch->quantity);
            $batch->decrement('quantity', $take);
            $quantity -= $take;
            $used[] = [
                'batch_number' => $batch->batch_number,
                'expiry_date' => $batch->expiry_date?->toDateString(),
                'quantity' => $take,
            ];
        }

        return $used;
    }

    private function addBatches(int $productId, int $locationId, array $batches): void
    {
        foreach ($batches as $data) {
            $number = $data['batch_number'] ?? '';
            $expiry = $data['expiry_date'] ?? null;

            $query = ProductBatch::where('product_id', $productId)
                ->where('location_id', $locationId)
                ->where('batch_number', $number);
            $expiry ? $query->whereDate('expiry_date', $expiry) : $query->whereNull('expiry_date');

            $batch = $query->lockForUpdate()->first() ?? ProductBatch::create([
                'product_id' => $productId,
                'location_id' => $locationId,
                'batch_number' => $number,
                'expiry_date' => $expiry,
                'quantity' => 0,
            ]);
            $batch->increment('quantity', $data['quantity']);
        }
    }

    private function record(int $organizationId, int $productId, ?int $userId, string $type, int $quantity, ?string $note, ?int $invoiceItemId, ?int $from, ?int $to, array $batches): StockMovement
    {
        return StockMovement::create([
            'organization_id' => $organizationId,
            'product_id' => $productId,
            'user_id' => $userId,
            'type' => $type,
            'from_location_id' => $from,
            'to_location_id' => $to,
            'quantity' => $quantity,
            'note' => $note,
            'invoice_item_id' => $invoiceItemId,
            'batches' => $batches ?: null,
        ]);
    }

    private function stockRowForUpdate(int $productId, int $locationId): ProductStock
    {
        ProductStock::firstOrCreate(['product_id' => $productId, 'location_id' => $locationId], ['quantity' => 0]);

        return ProductStock::where('product_id', $productId)
            ->where('location_id', $locationId)
            ->lockForUpdate()
            ->firstOrFail();
    }
}
