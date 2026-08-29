<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('product_categories')->nullOnDelete();

            $table->string('name');
            $table->text('description')->nullable();

            // Code-barres scanné (douchette ou caméra). Unique par organisation
            // pour permettre de retrouver un produit instantanément au scan.
            $table->string('barcode')->nullable();
            $table->string('sku')->nullable();

            $table->decimal('purchase_price', 12, 2)->nullable();
            $table->decimal('unit_price', 12, 2);
            $table->decimal('vat_rate', 4, 2)->default(0);

            // Seuil sous lequel une alerte de stock bas est déclenchée,
            // par emplacement (voir ProductStock).
            $table->unsignedInteger('low_stock_threshold')->default(5);

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->unique(['organization_id', 'barcode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
