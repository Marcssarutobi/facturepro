<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    // GET /api/users
    public function index(Request $request): JsonResponse
    {
        $users = User::where('organization_id', $request->user()->organization_id)
            ->with('invitedBy')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $users,
        ]);
    }

    // POST /api/users/invite
    public function invite(Request $request): JsonResponse
    {
        if (!$request->user()->organization->canAddUser()) {
            return response()->json([
                'success' => false,
                'message' => 'Limite d\'utilisateurs atteinte. Passez au plan superieur.',
            ], 403);
        }

        $validated = $request->validate([
            'fullname' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'role' => 'required|in:member,admin',
            // Rôle spécifique au module Stock & Vente (plan Business
            // uniquement) : fixe, attribué par l'admin de l'organisation.
            'business_role' => 'nullable|in:gerant,vendeur,magasinier',
            'location_ids' => 'nullable|array',
            'location_ids.*' => [
                Rule::exists('locations', 'id')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
        ]);

        $code = Str::upper(Str::random(8));

        $user = User::create([
            ...collect($validated)->except('location_ids')->all(),
            'password' => Hash::make(Str::random(40)),
            'organization_id' => $request->user()->organization_id,
            'invited_by' => $request->user()->id,
            'status' => 'inactif',
        ]);
        $user->forceFill([
            'invited_at' => now(),
            'reset_code' => Hash::make($code),
            'reset_code_expires_at' => now()->addDays(3),
        ])->save();

        if (!empty($validated['location_ids'])) {
            $user->locations()->sync($validated['location_ids']);
        }

        $link = rtrim(config('app.frontend_url'), '/') . '/reset-password?' . http_build_query(['email' => $user->email, 'code' => $code]);
        $emailSent = true;

        try {
            Mail::raw(
                "Bonjour {$user->fullname},\n\nVous êtes invité(e) à rejoindre {$request->user()->organization->name} sur FacturePro.\n"
                . "Choisissez votre mot de passe (lien valable 3 jours) :\n{$link}\n",
                fn ($mail) => $mail->to($user->email, $user->fullname)->subject('Votre invitation FacturePro')
            );
        } catch (\Throwable $e) {
            report($e);
            $emailSent = false;
        }

        return response()->json([
            'success' => true,
            'message' => $emailSent ? 'Invitation envoyée par e-mail.' : "L'e-mail n'a pas pu partir : transmettez le lien vous-même.",
            'data' => $user,
            'invitation_link' => $emailSent ? null : $link,
        ], 201);
    }

    // GET /api/users/{id}
    public function show(Request $request, User $user): JsonResponse
    {
        $this->ensureUserAccess($request, $user);

        $user->load(['organization', 'invitedBy', 'invoices']);

        return response()->json([
            'success' => true,
            'data' => $user,
        ]);
    }

    // PUT /api/users/{id}
    public function update(Request $request, User $user): JsonResponse
    {
        $this->ensureUserAccess($request, $user);

        $validated = $request->validate([
            'fullname' => 'sometimes|string|max:255',
            'role' => 'sometimes|in:member,admin',
            'status' => 'sometimes|in:actif,suspendu,inactif',
            'business_role' => 'nullable|in:gerant,vendeur,magasinier',
            'location_ids' => 'nullable|array',
            'location_ids.*' => [
                Rule::exists('locations', 'id')->where(
                    fn ($query) => $query->where('organization_id', $request->user()->organization_id)
                ),
            ],
        ]);

        $losesAdmin = $user->role === 'admin'
            && (($validated['role'] ?? 'admin') !== 'admin' || ($validated['status'] ?? $user->status) !== 'actif');
        if ($losesAdmin) {
            $this->ensureAnotherAdmin($user);
        }

        $user->update(collect($validated)->except('location_ids')->all());

        if (isset($validated['status'])) {
            $user->forceFill(['invited_at' => null])->save();
            if ($validated['status'] !== 'actif') {
                $user->tokens()->delete();
            }
        }

        if ($request->has('location_ids')) {
            $user->locations()->sync($validated['location_ids'] ?? []);
        }

        return response()->json([
            'success' => true,
            'message' => 'Utilisateur mis a jour',
            'data' => $user,
        ]);
    }

    // DELETE /api/users/{id}
    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->ensureUserAccess($request, $user);
        abort_if($user->id === $request->user()->id, 422, 'Vous ne pouvez pas supprimer votre propre compte.');
        if ($user->role === 'admin') {
            $this->ensureAnotherAdmin($user);
        }
        // Supprimer un vendeur effacerait ses factures (cascade en base)
        abort_if($user->invoices()->exists(), 422, 'Ce membre a des factures : suspendez-le au lieu de le supprimer.');

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'Utilisateur supprime',
        ]);
    }

    // POST /api/login
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email ou mot de passe incorrect',
            ], 401);
        }

        if ($user->status !== 'actif') {
            return response()->json([
                'success' => false,
                'message' => 'Votre compte est suspendu ou inactif',
            ], 403);
        }

        $user->tokens()->delete();
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Connexion reussie',
            'token' => $token,
            'data' => $user->load('organization'),
        ]);
    }

    // POST /api/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Deconnexion reussie',
        ]);
    }

    // GET /api/me
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['organization', 'invitedBy']);

        return response()->json([
            'success' => true,
            'data' => $user,
        ]);
    }

    public function profile(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $request->user()->load(['organization', 'invitedBy']),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'fullname' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', Rule::unique('users')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        $updateData = [
            'fullname' => $validated['fullname'],
            'email' => $validated['email'],
        ];

        if (!empty($validated['password'])) {
            $updateData['password'] = Hash::make($validated['password']);
        }

        $user->update($updateData);

        // Changer de mot de passe déconnecte les autres appareils
        if (!empty($validated['password'])) {
            $user->tokens()->whereKeyNot($user->currentAccessToken()->id)->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil mis à jour avec succès.',
            'data' => $user,
        ]);
    }

    private function ensureAnotherAdmin(User $user): void
    {
        abort_unless(
            User::where('organization_id', $user->organization_id)->where('role', 'admin')->where('status', 'actif')->whereKeyNot($user->id)->exists(),
            422,
            "L'organisation doit garder au moins un administrateur actif."
        );
    }

    private function ensureUserAccess(Request $request, User $user): void
    {
        if ((int) $request->user()->organization_id === (int) $user->organization_id) {
            return;
        }

        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Vous ne pouvez pas acceder a cet utilisateur.',
        ], 403));
    }
}
