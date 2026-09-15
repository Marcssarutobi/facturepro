<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\InvoiceItems;
use App\Models\ProductStock;
use App\Models\StockMovement;
use App\Models\User;

class StockService
{
    public function transfer(
        int $organizationId,
        int $productId,
        int $fromLocationId,
        int $toLocationId,
        int $quantity,
        ?int $userId = null,
        ?string $note = null
    ): StockMovement {
        $fromStock = $this->stockRowForUpdate($productId, $fromLocationId);

        if ($fromStock->quantity < $quantity) {
            abort(422, "Stock insuffisant a l'emplacement source ({$fromStock->quantity} disponible).");
        }

        $toStock = $this->stockRowForUpdate($productId, $toLocationId);

        $fromStock->decrement('quantity', $quantity);
        $toStock->increment('quantity', $quantity);

        return StockMovement::create([
            'organization_id' => $organizationId,
            'product_id' => $productId,
            'user_id' => $userId,
            'type' => 'transfer',
            'from_location_id' => $fromLocationId,
            'to_location_id' => $toLocationId,
            'quantity' => $quantity,
            'note' => $note,
        ]);
    }

    public function increase(
        int $organizationId,
        int $productId,
        int $locationId,
        int $quantity,
        ?int $userId = null,
        ?string $note = null,
        ?int $invoiceItemId = null
    ): StockMovement {
        $stock = $this->stockRowForUpdate($productId, $locationId);
        $stock->increment('quantity', $quantity);

        return StockMovement::create([
            'organization_id' => $organizationId,
            'product_id' => $productId,
            'user_id' => $userId,
            'type' => 'stock_in',
            'to_location_id' => $locationId,
            'quantity' => $quantity,
            'note' => $note,
            'invoice_item_id' => $invoiceItemId,
        ]);
    }

    public function decrease(
        int $organizationId,
        int $productId,
        int $locationId,
        int $quantity,
        ?int $userId = null,
        string $type = 'stock_out',
        ?string $note = null,
        ?int $invoiceItemId = null
    ): StockMovement {
        $stock = $this->stockRowForUpdate($productId, $locationId);

        if ($stock->quantity < $quantity) {
            abort(422, "Stock insuffisant a cet emplacement ({$stock->quantity} disponible).");
        }

        $stock->decrement('quantity', $quantity);

        return StockMovement::create([
            'organization_id' => $organizationId,
            'product_id' => $productId,
            'user_id' => $userId,
            'type' => $type,
            'from_location_id' => $locationId,
            'quantity' => $quantity,
            'note' => $note,
            'invoice_item_id' => $invoiceItemId,
        ]);
    }

    public function recordSale(InvoiceItems $invoiceItem, array $item, User $user): void
    {
        $this->decrease(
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

    public function restoreInvoiceStock(Invoice $invoice, ?User $user = null, string $reason = 'Retour stock facture'): void
    {
        $invoice->loadMissing('items');

        foreach ($invoice->items as $item) {
            if (!$item->product_id || !$item->location_id || $item->quantity < 1) {
                continue;
            }

            $this->increase(
                $invoice->organization_id,
                (int) $item->product_id,
                (int) $item->location_id,
                (int) $item->quantity,
                $user?->id,
                "{$reason} {$invoice->invoice_number}",
                $item->id
            );
        }
    }

    private function stockRowForUpdate(int $productId, int $locationId): ProductStock
    {
        $stock = ProductStock::where('product_id', $productId)
            ->where('location_id', $locationId)
            ->lockForUpdate()
            ->first();

        if ($stock) {
            return $stock;
        }

        return ProductStock::create([
            'product_id' => $productId,
            'location_id' => $locationId,
            'quantity' => 0,
        ]);
    }
}
