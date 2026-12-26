<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            // Particulier sans entreprise : AIB de 5 % sur toutes ses factures
            $table->boolean('aib_unregistered')->default(false);
        });

        // L'AIB se calcule hors TVA : corrige les brouillons calculés sur le TTC
        DB::table('invoices')->whereNotNull('aib_rate')->where('is_normalized', false)
            ->update(['aib_amount' => DB::raw('ROUND(total_ht * aib_rate / 100, 2)')]);
    }

    public function down(): void
    {
        Schema::table('organizations', fn (Blueprint $table) => $table->dropColumn('aib_unregistered'));
    }
};
