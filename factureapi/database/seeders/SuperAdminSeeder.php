<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    // Accès initiaux, visibles dans le dépôt : à changer dès la première connexion
    // (page « Mon profil »).
    private const EMAIL = 'superadmin@facturepro.local';
    private const PASSWORD = 'Fp-Admin-9er7vn3ugy';

    public function run(): void
    {
        // Le seeder tourne à chaque démarrage : un super admin déjà créé n'est
        // jamais modifié, sinon le mot de passe changé serait écrasé.
        if (User::where('role', 'superAdmin')->where('email', '!=', 'superadmin@facturapro.com')->exists()) {
            return;
        }

        User::create([
            'email' => self::EMAIL,
            'fullname' => 'Super Admin',
            'password' => Hash::make(self::PASSWORD),
            'organization_id' => null,
            'role' => 'superAdmin',
            'status' => 'actif',
            'invited_by' => null,
        ]);

        $this->command?->info('Super admin créé : ' . self::EMAIL);
    }
}
