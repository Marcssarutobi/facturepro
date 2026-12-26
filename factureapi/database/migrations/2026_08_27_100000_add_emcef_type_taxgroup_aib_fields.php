<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Aligne le modèle de données sur le manuel d'utilisation e-MECeF (SyGMEF) :
 *
 * - Type de facture : le manuel décrit 4 types (« Emmètre une facture de
 *   vente / d'avoir / de vente à l'exportation / d'avoir à l'exportation »),
 *   confirmés par les colonnes FV / FA / EV / EA du rapport e-SFE. On ajoute
 *   donc EV et EA à l'énumération `invoices.type`, qui ne gérait que FV/FA.
 *
 * - Groupe de taxation par article : le manuel montre un article programmé
 *   avec le groupe « B - TAXABLE 18% », impliquant l'existence d'un groupe
 *   « A - EXONÉRÉ ». On stocke donc désormais ce code (A ou B) par ligne de
 *   facture plutôt que de le déduire uniquement du taux de TVA.
 *
 * - Taxe spécifique (T.S.) : champ optionnel par article, montant total pour
 *   la quantité entière (cf. section « Gestion des articles sur la facture »
 *   du manuel).
 *
 * - AIB (Acompte sur Impôt sur le Bénéfice) : le manuel décrit un choix
 *   N/A, 1% ou 5% au niveau de la facture. On stocke le taux choisi et le
 *   montant calculé pour affichage/impression, à titre informatif.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'sqlite') {
            // SQLite (dev/tests) : pas d'ALTER COLUMN, on recrée la colonne.
            Schema::table('invoices', function (Blueprint $table) {
                $table->string('type_new')->default('FV')->after('type');
            });
            DB::statement('UPDATE invoices SET type_new = type');
            Schema::table('invoices', function (Blueprint $table) {
                $table->dropColumn('type');
            });
            Schema::table('invoices', function (Blueprint $table) {
                $table->renameColumn('type_new', 'type');
            });
        } elseif (DB::getDriverName() === 'pgsql') {
            // PostgreSQL : Laravel crée l'ENUM sous forme de contrainte CHECK.
            DB::statement('ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_type_check');
            DB::statement("ALTER TABLE invoices ADD CONSTRAINT invoices_type_check CHECK (type IN ('FV','FA','EV','EA'))");
        } else {
            // MySQL (prod) ne permet pas d'ajouter une valeur à un ENUM via le
            // Schema builder : on passe par une instruction MODIFY brute.
            DB::statement("ALTER TABLE invoices MODIFY COLUMN type ENUM('FV','FA','EV','EA') NOT NULL DEFAULT 'FV'");
        }

        Schema::table('invoices', function (Blueprint $table) {
            // Taux d'AIB sélectionné : null (non applicable), 1 ou 5 (en %).
            $table->decimal('aib_rate', 5, 2)->nullable()->after('payment_type');
            // Montant d'AIB calculé (total TTC x aib_rate), à titre informatif.
            $table->decimal('aib_amount', 12, 2)->nullable()->default(0)->after('aib_rate');
        });

        Schema::table('invoice_items', function (Blueprint $table) {
            // Groupe de taxation DGI : A = Exonéré, B = Taxable 18%.
            $table->string('tax_group', 1)->default('B')->after('vat_rate');
            // Taxe spécifique (T.S.) : montant total pour la quantité entière.
            $table->decimal('specific_tax', 12, 2)->nullable()->default(0)->after('tax_group');
        });
    }

    public function down(): void
    {
        Schema::table('invoice_items', function (Blueprint $table) {
            $table->dropColumn(['tax_group', 'specific_tax']);
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn(['aib_rate', 'aib_amount']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_type_check');
            DB::statement("ALTER TABLE invoices ADD CONSTRAINT invoices_type_check CHECK (type IN ('FV','FA'))");
        } elseif (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE invoices MODIFY COLUMN type ENUM('FV','FA') NOT NULL DEFAULT 'FV'");
        }
    }
};
