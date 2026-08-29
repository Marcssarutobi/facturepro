<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();

            // 'transfer'  : déplacement entre deux emplacements (from + to renseignés)
            // 'stock_in'  : réapprovisionnement (to renseigné seulement)
            // 'stock_out' : perte/casse/ajustement (from renseigné seulement)
            // 'sale'      : décrémentation automatique suite à une vente (from renseigné)
            $table->enum('type', ['transfer', 'stock_in', 'stock_out', 'sale']);

            $table->foreignId('from_location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->foreignId('to_location_id')->nullable()->constrained('locations')->nullOnDelete();

            $table->integer('quantity');
            $table->string('note')->nullable();

            // Renseigné uniquement pour un mouvement de type 'sale', pour
            // remonter jusqu'à la facture à l'origine de la décrémentation.
            $table->foreignId('invoice_item_id')->nullable()->constrained('invoice_items')->nullOnDelete();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
    }
};
