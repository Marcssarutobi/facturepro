<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('invoice_items', function (Blueprint $table) {
            // Renseignés uniquement pour une ligne créée via le module Stock
            // & Vente (sélection d'un produit du catalogue). Restent nuls
            // pour une ligne en saisie libre à l'ancienne (ItemTemplate) —
            // les deux modes coexistent, comme demandé.
            $table->foreignId('product_id')->nullable()->after('original_item_id')
                ->constrained('products')->nullOnDelete();
            $table->foreignId('location_id')->nullable()->after('product_id')
                ->constrained('locations')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('invoice_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('product_id');
            $table->dropConstrainedForeignId('location_id');
        });
    }
};
