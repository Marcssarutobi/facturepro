<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // MySQL n'annule pas le DDL : chaque étape doit pouvoir être rejouée.
    public function up(): void
    {
        $this->addColumn('organizations', 'business_type', fn (Blueprint $t) => $t->string('business_type', 20)->default('boutique'));
        $this->addColumn('users', 'reset_code_expires_at', fn (Blueprint $t) => $t->timestamp('reset_code_expires_at')->nullable());
        $this->addColumn('users', 'reset_code_attempts', fn (Blueprint $t) => $t->unsignedTinyInteger('reset_code_attempts')->default(0));
        $this->addColumn('users', 'invited_at', fn (Blueprint $t) => $t->timestamp('invited_at')->nullable());
        $this->addColumn('payements', 'transaction_id', fn (Blueprint $t) => $t->string('transaction_id')->nullable()->unique());

        $this->renameDuplicateNumbers();
        try {
            $index = fn () => Schema::table('invoices', fn (Blueprint $t) => $t->unique(['organization_id', 'invoice_number']));
            // PostgreSQL abandonne toute la transaction après une erreur : on isole l'essai.
            DB::getDriverName() === 'pgsql' ? DB::transaction($index) : $index();
        } catch (\Illuminate\Database\QueryException $e) {
            if (!str_contains($e->getMessage(), 'already exists') && !str_contains($e->getMessage(), 'Duplicate key name')) {
                throw $e;
            }
        }

        $this->addColumn('products', 'tracks_expiry', fn (Blueprint $t) => $t->boolean('tracks_expiry')->default(false));
        $this->addColumn('products', 'requires_prescription', fn (Blueprint $t) => $t->boolean('requires_prescription')->default(false));

        // Détail par lot d'une partie du stock. product_stocks reste le total.
        if (!Schema::hasTable('product_batches')) {
            Schema::create('product_batches', function (Blueprint $table) {
                $table->id();
                $table->foreignId('product_id')->constrained()->cascadeOnDelete();
                $table->foreignId('location_id')->constrained()->cascadeOnDelete();
                $table->string('batch_number', 100)->default('');
                $table->date('expiry_date')->nullable();
                $table->unsignedInteger('quantity')->default(0);
                $table->timestamps();
                $table->index(['product_id', 'location_id', 'expiry_date']);
            });
        }

        $this->addColumn('stock_movements', 'batches', fn (Blueprint $t) => $t->json('batches')->nullable());
    }

    private function addColumn(string $table, string $column, \Closure $definition): void
    {
        if (!Schema::hasColumn($table, $column)) {
            Schema::table($table, $definition);
        }
    }

    private function renameDuplicateNumbers(): void
    {
        $duplicates = DB::table('invoices')
            ->select('organization_id', 'invoice_number')
            ->groupBy('organization_id', 'invoice_number')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($duplicates as $duplicate) {
            DB::table('invoices')
                ->where('organization_id', $duplicate->organization_id)
                ->where('invoice_number', $duplicate->invoice_number)
                ->orderBy('id')
                ->pluck('id')
                ->slice(1)
                ->each(fn ($id) => DB::table('invoices')->where('id', $id)->update(['invoice_number' => "{$duplicate->invoice_number}-{$id}"]));
        }
    }

    public function down(): void
    {
        Schema::table('stock_movements', fn (Blueprint $t) => $t->dropColumn('batches'));
        Schema::dropIfExists('product_batches');
        Schema::table('products', fn (Blueprint $t) => $t->dropColumn(['tracks_expiry', 'requires_prescription']));
        Schema::table('invoices', fn (Blueprint $t) => $t->dropUnique(['organization_id', 'invoice_number']));
        Schema::table('payements', function (Blueprint $t) {
            $t->dropUnique(['transaction_id']);
            $t->dropColumn('transaction_id');
        });
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['reset_code_expires_at', 'reset_code_attempts', 'invited_at']));
        Schema::table('organizations', fn (Blueprint $t) => $t->dropColumn('business_type'));
    }
};
