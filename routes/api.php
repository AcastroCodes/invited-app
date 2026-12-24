<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\PartnerController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\InvitationController;

// Rutas públicas
Route::get('/public/invitations/{invitation}', [InvitationController::class, 'showPublic']);
Route::get('/rawayana/funciones', [\App\Http\Controllers\RawayanaController::class, 'funciones']);
Route::get('/rawayana/discover', [\App\Http\Controllers\RawayanaController::class, 'discover']);
Route::get('/rawayana/mapa/{id}', [\App\Http\Controllers\RawayanaController::class, 'mapa']);
Route::get('/rawayana/reservas/{funcionId}', [\App\Http\Controllers\RawayanaController::class, 'reservas']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/interactive-media', function (Request $request) {
        $request->validate([
            'file' => 'required|file|max:51200',
        ]);
        $path = $request->file('file')->store('invitations/media', 'public');
        return response()->json(['url' => '/storage/' . $path]);
    });

    Route::get('/invitation-palettes', function () {
        return response()->json(['data' => \App\Models\InvitationPalette::orderBy('id')->get()]);
    });

    Route::post('/invitation-palettes', function (Request $request) {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'config' => 'required|array',
        ]);
        $palette = \App\Models\InvitationPalette::create($validated);
        return response()->json(['data' => $palette], 201);
    });

    Route::put('/invitation-palettes/{id}', function (Request $request, $id) {
        $palette = \App\Models\InvitationPalette::findOrFail($id);
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'config' => 'required|array',
        ]);
        $palette->update($validated);
        return response()->json(['data' => $palette]);
    });

    Route::delete('/invitation-palettes/{id}', function ($id) {
        \App\Models\InvitationPalette::where('id', $id)->delete();
        return response()->json(['ok' => true]);
    });
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

Route::get('/events/check-code', function (\Illuminate\Http\Request $request) {
    $code = strtoupper(trim((string) $request->query('code', '')));
    $ignoreId = $request->query('ignore_id');
    if ($code === '') {
        return response()->json(['available' => false]);
    }
    $query = \App\Models\Event::where('code', $code);
    if ($ignoreId) {
        $query->where('id', '!=', $ignoreId);
    }
    return response()->json(['available' => !$query->exists()]);
});

Route::get('/public/app-movil-config', function () {
    try {
        $row = \Illuminate\Support\Facades\DB::table('mobile_templates')->orderByDesc('updated_at')->first();
        $raw = $row?->settings ?? $row?->data ?? $row?->config ?? '[]';
        $settings = is_string($raw) ? (json_decode($raw, true) ?: []) : (is_array($raw) ? $raw : []);
        return response()->json(['settings' => $settings]);
    } catch (\Throwable $e) {
        return response()->json(['settings' => []]);
    }
});

Route::get('/public/events/{id}/photos-config', function ($id) {
    $event = \App\Models\Event::with('partner')
        ->whereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->orWhere('id', $id)
        ->firstOrFail();
    $appSettings = [];
    try {
        $row = $event->mobile_template_id
            ? \Illuminate\Support\Facades\DB::table('mobile_templates')->where('id', $event->mobile_template_id)->first()
            : \Illuminate\Support\Facades\DB::table('mobile_templates')->orderByDesc('updated_at')->first();
        $raw = $row?->settings ?? $row?->data ?? $row?->config ?? '[]';
        $appSettings = is_string($raw) ? (json_decode($raw, true) ?: []) : (is_array($raw) ? $raw : []);
    } catch (\Throwable $e) {
        $appSettings = [];
    }
    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    return response()->json([
        'event' => $event,
        'app_settings' => $appSettings,
        'settings' => array_merge($appSettings, $eventSettings),
    ]);
});

// Autenticación pública móvil (Invitado, Google, Passkeys / Huella)
Route::prefix('/public/auth')->group(function () {
    Route::get('/session', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'session']);
    Route::post('/guest', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'guest']);
    Route::post('/google', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'google']);
    Route::post('/passkey/challenge', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'passkeyChallenge']);
    Route::post('/passkey/register', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'passkeyRegister']);
    Route::post('/passkey/verify', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'passkeyVerify']);
});

    Route::apiResource('partners', PartnerController::class);
    Route::apiResource('users', UserController::class);
    Route::apiResource('events', EventController::class);
    
    Route::apiResource('events.tables', App\Http\Controllers\TableController::class)->shallow();
    Route::apiResource('events.guests', App\Http\Controllers\GuestController::class)->shallow();
    Route::apiResource('guest-groups', App\Http\Controllers\GuestController::class)->only(['update', 'destroy']);

    // Invitaciones
    Route::get('/events/{event}/invitations', [App\Http\Controllers\InvitationController::class, 'index']);
    Route::post('/events/{event}/invitations', [App\Http\Controllers\InvitationController::class, 'store']);
    Route::get('/invitations/{invitation}', [App\Http\Controllers\InvitationController::class, 'show']);
    Route::put('/invitations/{invitation}', [App\Http\Controllers\InvitationController::class, 'update']);
    Route::delete('/invitations/{invitation}', [App\Http\Controllers\InvitationController::class, 'destroy']);
    // Assets del Partner
    Route::get('/partners/{partner}/assets', [App\Http\Controllers\AssetController::class, 'index']);
    Route::post('/partners/{partner}/assets', [App\Http\Controllers\AssetController::class, 'store']);
    Route::put('/assets/{asset}', [App\Http\Controllers\AssetController::class, 'update']);
    Route::delete('/assets/{asset}', [App\Http\Controllers\AssetController::class, 'destroy']);

    // Widgets Templates
    Route::apiResource('widgets', App\Http\Controllers\Api\WidgetController::class)->only(['index', 'store', 'update', 'destroy']);

    // Mobile App Templates
    Route::apiResource('mobile-templates', App\Http\Controllers\Api\MobileTemplateController::class);
});

Route::get('/events/check-code', function (\Illuminate\Http\Request $request) {
    $code = strtoupper(trim((string) $request->query('code', '')));
    $ignoreId = $request->query('ignore_id');
    if ($code === '') {
        return response()->json(['available' => false]);
    }
    $query = \App\Models\Event::where('code', $code);
    if ($ignoreId) {
        $query->where('id', '!=', $ignoreId);
    }
    return response()->json(['available' => !$query->exists()]);
});

Route::get('/public/app-movil-config', function () {
    try {
        $row = \Illuminate\Support\Facades\DB::table('mobile_templates')->orderByDesc('updated_at')->first();
        $raw = $row?->settings ?? $row?->data ?? $row?->config ?? '[]';
        $settings = is_string($raw) ? (json_decode($raw, true) ?: []) : (is_array($raw) ? $raw : []);
        return response()->json(['settings' => $settings]);
    } catch (\Throwable $e) {
        return response()->json(['settings' => []]);
    }
});

Route::get('/public/events/{id}/photos-config', function ($id) {
    $event = \App\Models\Event::with('partner')
        ->whereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->orWhere('id', $id)
        ->firstOrFail();
    $appSettings = [];
    try {
        $row = $event->mobile_template_id
            ? \Illuminate\Support\Facades\DB::table('mobile_templates')->where('id', $event->mobile_template_id)->first()
            : \Illuminate\Support\Facades\DB::table('mobile_templates')->orderByDesc('updated_at')->first();
        $raw = $row?->settings ?? $row?->data ?? $row?->config ?? '[]';
        $appSettings = is_string($raw) ? (json_decode($raw, true) ?: []) : (is_array($raw) ? $raw : []);
    } catch (\Throwable $e) {
        $appSettings = [];
    }
    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    return response()->json([
        'event' => $event,
        'app_settings' => $appSettings,
        'settings' => array_merge($appSettings, $eventSettings),
    ]);
});

// Autenticación pública móvil (Invitado, Google, Passkeys / Huella)
Route::prefix('/public/auth')->group(function () {
    Route::get('/session', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'session']);
    Route::post('/guest', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'guest']);
    Route::post('/google', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'google']);
    Route::post('/passkey/challenge', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'passkeyChallenge']);
    Route::post('/passkey/register', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'passkeyRegister']);
    Route::post('/passkey/verify', [\App\Http\Controllers\Api\PublicPhotoAuthController::class, 'passkeyVerify']);
});
