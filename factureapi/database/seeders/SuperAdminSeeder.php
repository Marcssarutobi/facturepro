<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $password = config('services.super_admin.password');
        if (!$password || strlen($password) < 12) {
            $this->command?->warn('Super admin non créé : définissez SUPER_ADMIN_PASSWORD (12 caractères minimum).');
            return;
        }

        User::firstOrCreate(
            ['email' => mb_strtolower((string) config('services.super_admin.email'))],
            [
                'fullname' => config('services.super_admin.name'),
                'password' => Hash::make($password),
                'organization_id' => null,
                'role' => 'superAdmin',
                'status' => 'actif',
                'invited_by' => null,
            ]
        );
    }
}
