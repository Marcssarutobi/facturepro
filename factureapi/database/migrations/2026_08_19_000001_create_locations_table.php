<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            // 'boutique' : point de vente visible par les clients.
            // 'magasin'  : réserve/entrepôt, non exposé à la vente directe.
            $table->enum('type', ['boutique', 'magasin'])->default('boutique');
            $table->string('address')->nullable();
            // Un seul emplacement par défaut par organisation : utilisé
            // automatiquement pour les organisations qui ne gèrent qu'un
            // seul point de vente/stock, sans avoir à choisir explicitement.
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('locations');
    }
};
