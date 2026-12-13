<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\PartnerController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\InvitationController;

// Rutas públicas
Route::get('/public/invitations/{invitation}', [InvitationController::class, 'showPublic']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

Route::get('/public/events/{id}/photos-config', function ($id) {
    $event = \App\Models\Event::with('partner')
        ->where('code', $id)
        ->orWhere('id', $id)
        ->firstOrFail();
    $appSettings = is_array($event->partner?->mobile_settings) ? $event->partner->mobile_settings : [];
    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    return response()->json([
        'event' => $event,
        'settings' => array_merge($appSettings, $eventSettings),
    ]);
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

Route::get('/public/events/{id}/photos-config', function ($id) {
    $event = \App\Models\Event::with('partner')
        ->where('code', $id)
        ->orWhere('id', $id)
        ->firstOrFail();
    $appSettings = is_array($event->partner?->mobile_settings) ? $event->partner->mobile_settings : [];
    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    return response()->json([
        'event' => $event,
        'settings' => array_merge($appSettings, $eventSettings),
    ]);
});
