<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

// Les anciens mots de passe par défaut sont publics : on les invalide.
// Les comptes concernés passent par « Mot de passe oublié ».
return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->select('id', 'password')->orderBy('id')->chunkById(100, function ($users) {
            foreach ($users as $user) {
                if (!Hash::check('Admin@123', $user->password) && !Hash::check('SuperAdmin@123', $user->password)) {
                    continue;
                }

                DB::table('users')->where('id', $user->id)->update(['password' => Hash::make(Str::random(40))]);
                DB::table('personal_access_tokens')
                    ->where('tokenable_type', \App\Models\User::class)
                    ->where('tokenable_id', $user->id)
                    ->delete();
            }
        });
    }

    public function down(): void
    {
    }
};
