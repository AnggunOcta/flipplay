<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        if (User::where('email', 'user@flipplay.com')->exists()) {
            return;
        }

        $user = new User([
            'name' => 'FlipPlay User',
            'email' => 'user@flipplay.com',
            'password' => 'User1234!',
        ]);
        $user->role = 'user';
        $user->save();
    }
}
