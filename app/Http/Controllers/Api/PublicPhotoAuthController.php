<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PublicPhotoAuthController extends Controller
{
    private const COOKIE_NAME = 'invited_device_token';

    public function session(Request $request)
    {
        $deviceToken = $request->cookie(self::COOKIE_NAME) ?: $request->input('device_token');
        if (!$deviceToken) {
            return response()->json([
                'authenticated' => false,
                'mode' => 'none',
                'has_passkey' => false,
            ]);
        }

        $guest = DB::table('guests')->where('device_token', $deviceToken)->first();
        $hasPasskey = DB::table('webauthn_credentials')
            ->where('device_token', $deviceToken)
            ->when($guest?->google_id, fn ($q) => $q->orWhere('google_id', $guest->google_id))
            ->exists();

        if ($guest && $guest->google_id) {
            return response()->json([
                'authenticated' => true,
                'mode' => 'google',
                'device_token' => $deviceToken,
                'google_id' => $guest->google_id,
                'name' => $guest->name,
                'email' => $guest->email,
                'avatar_url' => $guest->avatar_url,
                'has_passkey' => $hasPasskey,
            ]);
        }

        if ($guest) {
            return response()->json([
                'authenticated' => true,
                'mode' => 'guest',
                'device_token' => $deviceToken,
                'name' => $guest->name ?: 'Invitado',
                'has_passkey' => $hasPasskey,
            ]);
        }

        return response()->json([
            'authenticated' => false,
            'mode' => 'none',
            'device_token' => $deviceToken,
            'has_passkey' => $hasPasskey,
        ]);
    }

    public function guest(Request $request)
    {
        $deviceToken = $request->cookie(self::COOKIE_NAME)
            ?: $request->input('device_token')
            ?: (string) Str::uuid();
        $eventId = $request->input('event_id');
        $name = trim((string) $request->input('name', 'Invitado')) ?: 'Invitado';

        if ($eventId) {
            $existing = DB::table('guests')
                ->where('event_id', $eventId)
                ->where('device_token', $deviceToken)
                ->first();

            if (!$existing) {
                DB::table('guests')->insert([
                    'event_id' => $eventId,
                    'name' => $name,
                    'device_token' => $deviceToken,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        return response()->json([
            'ok' => true,
            'mode' => 'guest',
            'device_token' => $deviceToken,
            'name' => $name,
        ])->cookie(self::COOKIE_NAME, $deviceToken, 60 * 24 * 365, '/', null, true, true, false, 'Lax');
    }

    public function google(Request $request)
    {
        $data = $request->validate([
            'google_id' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:191'],
            'name' => ['required', 'string', 'max:191'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'event_id' => ['nullable', 'integer'],
            'device_token' => ['nullable', 'string', 'max:100'],
        ]);

        $deviceToken = $request->cookie(self::COOKIE_NAME)
            ?: ($data['device_token'] ?? null)
            ?: (string) Str::uuid();

        // Vincular cualquier registro previo de invitado con este device_token a la cuenta Google
        DB::table('guests')
            ->where('device_token', $deviceToken)
            ->update([
                'google_id' => $data['google_id'],
                'email' => $data['email'],
                'name' => $data['name'],
                'avatar_url' => $data['avatar_url'] ?? null,
                'updated_at' => now(),
            ]);

        if (!empty($data['event_id'])) {
            $exists = DB::table('guests')
                ->where('event_id', $data['event_id'])
                ->where('google_id', $data['google_id'])
                ->exists();

            if (!$exists) {
                DB::table('guests')->insert([
                    'event_id' => $data['event_id'],
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'google_id' => $data['google_id'],
                    'avatar_url' => $data['avatar_url'] ?? null,
                    'device_token' => $deviceToken,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        // Vincular passkeys previos de este device_token al google_id
        DB::table('webauthn_credentials')
            ->where('device_token', $deviceToken)
            ->update([
                'google_id' => $data['google_id'],
                'email' => $data['email'],
                'display_name' => $data['name'],
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'mode' => 'google',
            'device_token' => $deviceToken,
            'google_id' => $data['google_id'],
            'name' => $data['name'],
            'email' => $data['email'],
            'avatar_url' => $data['avatar_url'] ?? null,
        ])->cookie(self::COOKIE_NAME, $deviceToken, 60 * 24 * 365, '/', null, true, true, false, 'Lax');
    }

    public function passkeyChallenge()
    {
        $challenge = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        return response()->json(['challenge' => $challenge]);
    }

    public function passkeyRegister(Request $request)
    {
        $data = $request->validate([
            'credential_id' => ['required', 'string', 'max:255'],
            'public_key' => ['required', 'string'],
            'device_token' => ['nullable', 'string', 'max:100'],
            'google_id' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:191'],
            'display_name' => ['nullable', 'string', 'max:191'],
        ]);

        $deviceToken = $request->cookie(self::COOKIE_NAME) ?: ($data['device_token'] ?? (string) Str::uuid());

        DB::table('webauthn_credentials')->updateOrInsert(
            ['credential_id' => $data['credential_id']],
            [
                'public_key' => $data['public_key'],
                'device_token' => $deviceToken,
                'google_id' => $data['google_id'] ?? null,
                'email' => $data['email'] ?? null,
                'display_name' => $data['display_name'] ?? 'Invitado',
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        return response()->json(['ok' => true, 'device_token' => $deviceToken])
            ->cookie(self::COOKIE_NAME, $deviceToken, 60 * 24 * 365, '/', null, true, true, false, 'Lax');
    }

    public function passkeyVerify(Request $request)
    {
        $data = $request->validate([
            'credential_id' => ['required', 'string', 'max:255'],
        ]);

        $cred = DB::table('webauthn_credentials')
            ->where('credential_id', $data['credential_id'])
            ->first();

        if (!$cred) {
            return response()->json(['ok' => false, 'message' => 'Huella/Passkey no reconocida'], 404);
        }

        return response()->json([
            'ok' => true,
            'mode' => $cred->google_id ? 'google' : 'guest',
            'device_token' => $cred->device_token,
            'google_id' => $cred->google_id,
            'email' => $cred->email,
            'name' => $cred->display_name ?: 'Invitado',
        ])->cookie(self::COOKIE_NAME, $cred->device_token, 60 * 24 * 365, '/', null, true, true, false, 'Lax');
    }
}
