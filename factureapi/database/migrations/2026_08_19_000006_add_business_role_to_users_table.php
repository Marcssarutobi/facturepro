<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Rôle spécifique au module Stock & Vente (plan Business),
            // indépendant du rôle global existant (member/admin/superAdmin).
            // Fixe et prédéfini : seul l'admin de l'organisation peut
            // l'attribuer, pas de rôles personnalisés.
            $table->enum('business_role', ['gerant', 'vendeur', 'magasinier'])
                ->nullable()
                ->after('role');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('business_role');
        });
    }
};
