<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $adminEmail = env('ADMIN_EMAIL', 'admin@botaniq.com');
        $adminPassword = env('ADMIN_PASSWORD', 'Admin@123456');

        User::updateOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'Botaniq Administrator',
                'phone' => '+85512345678',
                'password' => Hash::make($adminPassword),
                'role' => 'admin',
                'email_verified_at' => now(),
            ]
        );
    }
}
