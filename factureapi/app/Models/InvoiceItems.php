<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvoiceItems extends Model
{
    use HasFactory;

    protected $fillable = [ 'description', 'quantity', 'unit_price', 'vat_rate', 'invoice_id', 'original_item_id', 'product_id', 'location_id', 'tax_group', 'specific_tax' ];
    protected $casts = [ 'unit_price' => 'decimal:2', 'vat_rate' => 'decimal:2', 'specific_tax' => 'decimal:2', ];

    // Groupes de taxation e-MECeF reconnus (cf. manuel SyGMEF) :
    // A = Exonéré, B = Taxable 18%.
    public const TAX_GROUPS = ['A', 'B', 'C', 'D', 'E', 'F'];

    // Déduit le groupe de taxation par défaut à partir du taux de TVA,
    // pour les lignes créées avant l'introduction du champ tax_group.
    public static function resolveTaxGroup(?string $taxGroup, float $vatRate): string
    {
        if (in_array($taxGroup, self::TAX_GROUPS, true)) {
            return $taxGroup;
        }

        return $vatRate > 0 ? 'B' : 'A';
    }

    // Appartient à une facture
    public function invoice(): BelongsTo { return $this->belongsTo(Invoice::class); }
    // Calcul du total HT de la ligne
    public function getTotalHtAttribute(): float { return $this->quantity * $this->unit_price; }
    // Calcul du montant TVA de la ligne
    public function getTvaAttribute(): float { return $this->getTotalHtAttribute() * $this->vat_rate; }
    // Ligne de la facture de vente d'origine créditée par cette ligne d'avoir
    public function originalItem(): BelongsTo { return $this->belongsTo(InvoiceItems::class, 'original_item_id'); }
    // Produit du catalogue sélectionné pour cette ligne (module Stock & Vente), nul si saisie libre
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    // Emplacement (boutique/magasin) sur lequel la vente a été décrémentée
    public function location(): BelongsTo { return $this->belongsTo(Location::class); }
}
