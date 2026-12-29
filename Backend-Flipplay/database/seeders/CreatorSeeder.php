<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        if (User::where('email', 'creator@flipplay.com')->exists()) {
            return;
        }

        $user = new User([
            'name' => 'FlipPlay Creator',
            'email' => 'creator@flipplay.com',
            'password' => 'Creator123!',
        ]);
        $user->role = 'creator';
        $user->save();
    }
}
