<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'organization_id', 'category_id', 'name', 'description', 'barcode', 'sku',
        'purchase_price', 'unit_price', 'vat_rate', 'low_stock_threshold', 'is_active', 'tracks_expiry', 'requires_prescription',
    ];

    protected $casts = [
        'purchase_price' => 'decimal:2',
        'unit_price' => 'decimal:2',
        'vat_rate' => 'decimal:2',
        'is_active' => 'boolean',
        'tracks_expiry' => 'boolean',
        'requires_prescription' => 'boolean',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ProductCategory::class, 'category_id');
    }

    public function stocks(): HasMany
    {
        return $this->hasMany(ProductStock::class);
    }

    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function invoiceItems(): HasMany
    {
        return $this->hasMany(InvoiceItems::class);
    }

    // Quantité totale du produit, tous emplacements confondus
    public function getTotalStockAttribute(): int
    {
        return $this->stocks()->sum('quantity');
    }

    // Quantité disponible sur un emplacement précis (0 si aucune ligne de stock encore créée)
    public function stockAt(int $locationId): int
    {
        return $this->stocks()->where('location_id', $locationId)->value('quantity') ?? 0;
    }
}
