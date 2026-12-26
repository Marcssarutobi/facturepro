<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class PasswordResetController extends Controller
{
    public function forgot(Request $request): JsonResponse
    {
        $request->validate(['email' => 'required|email']);
        $user = User::where('email', $request->email)->first();

        if ($user) {
            $code = Str::upper(Str::random(8));
            $user->forceFill([
                'reset_code' => Hash::make($code),
                'reset_code_expires_at' => now()->addMinutes(15),
                'reset_code_attempts' => 0,
            ])->save();

            try {
                Mail::send('emails.password_reset_code', ['user' => $user, 'code' => $code], function ($mail) use ($user) {
                    $mail->to($user->email, $user->fullname)->subject('Réinitialisation de votre mot de passe');
                });
            } catch (\Throwable $e) {
                report($e);
            }
        }

        // Même réponse que le compte existe ou non
        return response()->json(['success' => true, 'message' => 'Si ce compte existe, un code vient de lui être envoyé.']);
    }

    public function reset(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'code' => 'required|string|max:20',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::where('email', $request->email)->first();
        $usable = $user
            && $user->reset_code
            && $user->reset_code_expires_at
            && now()->lt($user->reset_code_expires_at)
            && $user->reset_code_attempts < 5;

        if (!$usable || !Hash::check(Str::upper($request->code), $user->reset_code)) {
            $user?->increment('reset_code_attempts');

            return response()->json(['success' => false, 'message' => 'Code invalide ou expiré. Demandez un nouveau code.'], 422);
        }

        $user->forceFill([
            'password' => Hash::make($request->password),
            'reset_code' => null,
            'reset_code_expires_at' => null,
            'reset_code_attempts' => 0,
        ]);
        if ($user->invited_at) {
            $user->forceFill(['status' => 'actif', 'invited_at' => null]);
        }
        $user->save();
        $user->tokens()->delete();

        return response()->json(['success' => true, 'message' => 'Mot de passe mis à jour avec succès.']);
    }
}
