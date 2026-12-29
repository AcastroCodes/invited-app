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

    Route::get('/invitation-cards', function () {
        return response()->json(['data' => \App\Models\InvitationCard::orderBy('id')->get()]);
    });

    Route::post('/invitation-cards', function (Request $request) {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'config' => 'required|array',
        ]);
        $card = \App\Models\InvitationCard::create($validated);
        return response()->json(['data' => $card], 201);
    });

    Route::put('/invitation-cards/{id}', function (Request $request, $id) {
        $card = \App\Models\InvitationCard::findOrFail($id);
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'config' => 'required|array',
        ]);
        $card->update($validated);
        return response()->json(['data' => $card]);
    });

    Route::delete('/invitation-cards/{id}', function ($id) {
        \App\Models\InvitationCard::where('id', $id)->delete();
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

Route::get('/esp/events/{id}', function (\Illuminate\Http\Request $request, $id) {
    $event = \App\Models\Event::with('partner')
        ->where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $rawLogo = $event->logo_url ?? $eventSettings['logo_url'] ?? $event->partner?->logo_url ?? null;
    $logoUrl = null;
    if ($rawLogo) {
        $base = $request->getSchemeAndHttpHost();
        if (str_contains($base, ':5173')) {
            $base = str_replace(':5173', ':8081', $base);
        }
        $logoUrl = $base . '/api/esp/events/' . urlencode((string) $id) . '/logo';
    }

    $bgMode = $eventSettings['bg_mode'] ?? 'solid';
    $bgImageUrl = null;
    if ($bgMode === 'image' && !empty($eventSettings['bg_image_url'])) {
        $base = $request->getSchemeAndHttpHost();
        if (str_contains($base, ':5173')) {
            $base = str_replace(':5173', ':8081', $base);
        }
        $bgImageUrl = $base . '/api/esp/events/' . urlencode((string) $id) . '/background';
    }

    $btnImgUrl = function (string $type, string $state, ?string $raw) use ($base, $id) {
        return $raw ? ($base . '/api/esp/events/' . urlencode((string) $id) . '/buttons/' . $type . '/' . $state . '/image') : null;
    };

    return response()->json([
        'id' => $event->id,
        'name' => $event->name,
        'logo_url' => $logoUrl,
        'bg_mode' => $bgMode,
        'bg_color' => $eventSettings['bg_color'] ?? $event->bg_color ?? '#0D1117',
        'bg_grad_start' => $eventSettings['bg_grad_start'] ?? '#1A1A2E',
        'bg_grad_end' => $eventSettings['bg_grad_end'] ?? '#16213E',
        'bg_grad_dir' => $eventSettings['bg_grad_dir'] ?? 'vertical',
        'bg_image_url' => $bgImageUrl,
        'text_color' => $eventSettings['text_title_color'] ?? $eventSettings['text_color'] ?? $event->text_color ?? '#FFFFFF',
        'text' => [
            'primary' => $eventSettings['text_title_color'] ?? $eventSettings['text_color'] ?? '#FFFFFF',
            'secondary' => $eventSettings['text_subtitle_color'] ?? '#CBD5E1',
            'content' => $eventSettings['text_body_color'] ?? '#94A3B8',
        ],
        'icon_color' => $eventSettings['icon_color'] ?? '#E91E63',
        'wave_color' => $eventSettings['wave_color'] ?? '#E91E63',
        'wave_secondary_color' => $eventSettings['wave_secondary_color'] ?? '#CBD5E1',
        'logo' => [
            'url' => $logoUrl,
            'scale' => (int) ($eventSettings['logo_scale'] ?? 100),
            'offset_x' => (int) ($eventSettings['logo_offset_x'] ?? 0),
            'offset_y' => (int) ($eventSettings['logo_offset_y'] ?? 0),
        ],
        'max_record_sec' => (int) ($eventSettings['max_record_sec'] ?? 240),
        'intro_audio_url' => (!empty($eventSettings['voice_prompt_url'])
            || is_file(storage_path('app/public/esp-intros/' . $event->id . '_intro.wav'))
            || is_file(storage_path('app/public/esp-intros/default_intro.wav')))
            ? ($base . '/api/esp/events/' . urlencode((string) $id) . '/intro-audio')
            : null,
        'voice_prompt_url' => !empty($eventSettings['voice_prompt_url'])
            ? (str_starts_with((string) $eventSettings['voice_prompt_url'], 'http')
                ? (string) $eventSettings['voice_prompt_url']
                : $base . (str_starts_with((string) $eventSettings['voice_prompt_url'], '/') ? '' : '/') . $eventSettings['voice_prompt_url'])
            : null,
        'screensaver_enabled' => (bool) ($eventSettings['screensaver_enabled'] ?? false),
        'screensaver_timeout_sec' => (int) ($eventSettings['screensaver_timeout_sec'] ?? 30),
        'sleep_enabled' => (bool) ($eventSettings['sleep_enabled'] ?? false),
        'sleep_timeout_sec' => (int) ($eventSettings['sleep_timeout_sec'] ?? 120),
        'btn_color' => $eventSettings['btn_color'] ?? $event->primary_color ?? '#E91E63',
        'btn_text_color' => $eventSettings['btn_text_color'] ?? '#FFFFFF',
        'buttons' => [
            'primary' => [
                'normal' => [
                    'bg_mode' => $eventSettings['btn_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_color'] ?? $event->primary_color ?? '#E91E63',
                    'bg_grad_start' => $eventSettings['btn_grad_start'] ?? '#E91E63',
                    'bg_grad_end' => $eventSettings['btn_grad_end'] ?? '#9C27B0',
                    'bg_grad_dir' => $eventSettings['btn_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('primary', 'normal', $eventSettings['btn_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_text_color'] ?? '#FFFFFF',
                    'border_enabled' => (bool) ($eventSettings['btn_border_enabled'] ?? false),
                    'border_width' => (int) ($eventSettings['btn_border_width'] ?? 0),
                    'border_color' => $eventSettings['btn_border_color'] ?? '#FFFFFF',
                    'border_opa' => (int) ($eventSettings['btn_border_opa'] ?? 100),
                    'radius' => (int) ($eventSettings['btn_radius'] ?? 12),
                    'shadow_enabled' => (bool) ($eventSettings['btn_shadow_enabled'] ?? false),
                    'shadow_color' => $eventSettings['btn_shadow_color'] ?? '#E91E63',
                    'shadow_width' => (int) ($eventSettings['btn_shadow_width'] ?? 12),
                    'shadow_opa' => (int) ($eventSettings['btn_shadow_opa'] ?? 40),
                ],
                'pressed' => [
                    'bg_mode' => $eventSettings['btn_hover_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_hover_color'] ?? '#C2185B',
                    'bg_grad_start' => $eventSettings['btn_hover_grad_start'] ?? '#C2185B',
                    'bg_grad_end' => $eventSettings['btn_hover_grad_end'] ?? '#7B1FA2',
                    'bg_grad_dir' => $eventSettings['btn_hover_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('primary', 'pressed', $eventSettings['btn_hover_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_text_hover_color'] ?? '#FFFFFF',
                ],
            ],
            'secondary' => [
                'normal' => [
                    'bg_mode' => $eventSettings['btn_sec_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_sec_color'] ?? '#334155',
                    'bg_grad_start' => $eventSettings['btn_sec_grad_start'] ?? '#334155',
                    'bg_grad_end' => $eventSettings['btn_sec_grad_end'] ?? '#1E293B',
                    'bg_grad_dir' => $eventSettings['btn_sec_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('secondary', 'normal', $eventSettings['btn_sec_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_sec_text_color'] ?? '#FFFFFF',
                    'border_enabled' => (bool) ($eventSettings['btn_sec_border_enabled'] ?? true),
                    'border_width' => (int) ($eventSettings['btn_sec_border_width'] ?? 1),
                    'border_color' => $eventSettings['btn_sec_border_color'] ?? '#64748b',
                    'border_opa' => (int) ($eventSettings['btn_sec_border_opa'] ?? 100),
                    'radius' => (int) ($eventSettings['btn_sec_radius'] ?? 12),
                    'shadow_enabled' => (bool) ($eventSettings['btn_sec_shadow_enabled'] ?? false),
                    'shadow_color' => $eventSettings['btn_sec_shadow_color'] ?? '#334155',
                    'shadow_width' => (int) ($eventSettings['btn_sec_shadow_width'] ?? 12),
                    'shadow_opa' => (int) ($eventSettings['btn_sec_shadow_opa'] ?? 40),
                ],
                'pressed' => [
                    'bg_mode' => $eventSettings['btn_sec_hover_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_sec_hover_color'] ?? '#475569',
                    'bg_grad_start' => $eventSettings['btn_sec_hover_grad_start'] ?? '#475569',
                    'bg_grad_end' => $eventSettings['btn_sec_hover_grad_end'] ?? '#334155',
                    'bg_grad_dir' => $eventSettings['btn_sec_hover_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('secondary', 'pressed', $eventSettings['btn_sec_hover_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_sec_text_color'] ?? '#FFFFFF',
                ],
            ],
        ],
        'font' => $eventSettings['font'] ?? 'modern',
    ]);
});

if (!function_exists('espApplyRgb565FloydSteinberg')) {
    function espApplyRgb565FloydSteinberg($img): void
    {
        $w = imagesx($img);
        $h = imagesy($img);
        if ($w <= 0 || $h <= 0) {
            return;
        }

        // Buffers de error en float para no acumular clipping entre filas
        $errR = array_fill(0, $w * $h, 0.0);
        $errG = array_fill(0, $w * $h, 0.0);
        $errB = array_fill(0, $w * $h, 0.0);

        for ($y = 0; $y < $h; $y++) {
            $rowOffset = $y * $w;
            for ($x = 0; $x < $w; $x++) {
                $idx = $rowOffset + $x;
                $rgba = imagecolorat($img, $x, $y);
                $a = ($rgba >> 24) & 0x7F;
                if ($a >= 127) {
                    continue; // Mantener transparencia intacta en PNG
                }

                $r = (($rgba >> 16) & 0xFF) + $errR[$idx];
                $g = (($rgba >> 8) & 0xFF) + $errG[$idx];
                $b = ($rgba & 0xFF) + $errB[$idx];

                $r = $r < 0 ? 0.0 : ($r > 255 ? 255.0 : $r);
                $g = $g < 0 ? 0.0 : ($g > 255 ? 255.0 : $g);
                $b = $b < 0 ? 0.0 : ($b > 255 ? 255.0 : $b);

                // Cuantización a 16-bit RGB565 (5 bits R, 6 bits G, 5 bits B)
                $r5 = (int) round($r * 31.0 / 255.0);
                $g6 = (int) round($g * 63.0 / 255.0);
                $b5 = (int) round($b * 31.0 / 255.0);

                $nr = ($r5 << 3) | ($r5 >> 2);
                $ng = ($g6 << 2) | ($g6 >> 4);
                $nb = ($b5 << 3) | ($b5 >> 2);

                $col = ($a << 24) | ($nr << 16) | ($ng << 8) | $nb;
                imagesetpixel($img, $x, $y, $col);

                $dr = $r - $nr;
                $dg = $g - $ng;
                $db = $b - $nb;

                // Difusión de error Floyd-Steinberg
                if ($x + 1 < $w) {
                    $n = $idx + 1;
                    $errR[$n] += $dr * 0.4375; // 7/16
                    $errG[$n] += $dg * 0.4375;
                    $errB[$n] += $db * 0.4375;
                }
                if ($y + 1 < $h) {
                    $nextRow = $rowOffset + $w;
                    if ($x > 0) {
                        $n = $nextRow + $x - 1;
                        $errR[$n] += $dr * 0.1875; // 3/16
                        $errG[$n] += $dg * 0.1875;
                        $errB[$n] += $db * 0.1875;
                    }
                    $n = $nextRow + $x;
                    $errR[$n] += $dr * 0.3125; // 5/16
                    $errG[$n] += $dg * 0.3125;
                    $errB[$n] += $db * 0.3125;

                    if ($x + 1 < $w) {
                        $n = $nextRow + $x + 1;
                        $errR[$n] += $dr * 0.0625; // 1/16
                        $errG[$n] += $dg * 0.0625;
                        $errB[$n] += $db * 0.0625;
                    }
                }
            }
        }
    }
}

Route::get('/esp/events/{id}/background', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $rawBg = $eventSettings['bg_image_url'] ?? null;
    if (!$rawBg) {
        abort(404);
    }

    $scale = max(50, min(300, (float) ($eventSettings['bg_image_scale'] ?? 100))) / 100.0;
    $posX = max(0, min(100, (float) ($eventSettings['bg_image_pos_x'] ?? 50))) / 100.0;
    $posY = max(0, min(100, (float) ($eventSettings['bg_image_pos_y'] ?? 50))) / 100.0;
    $bgHex = ltrim((string) ($eventSettings['bg_color'] ?? '#0D1117'), '#');

    $path = parse_url((string) $rawBg, PHP_URL_PATH) ?: (string) $rawBg;
    $relative = ltrim(str_replace('/storage/', '', $path), '/');
    $candidates = [
        storage_path('app/public/' . $relative),
        public_path(ltrim($path, '/')),
    ];

    $filePath = null;
    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            $filePath = $candidate;
            break;
        }
    }

    $bytes = $filePath ? @file_get_contents($filePath) : @file_get_contents((string) $rawBg);
    if (!$bytes) {
        abort(404);
    }

    $src = @imagecreatefromstring($bytes);
    if (!$src) {
        abort(422, 'Invalid image');
    }

    $targetW = 240;
    $targetH = 320;
    $srcW = imagesx($src);
    $srcH = imagesy($src);

    // Calcular dimensiones escaladas respecto al ancho 240px (igual que CSS backgroundSize: scale%)
    $drawW = (int) round($targetW * $scale);
    $drawH = (int) round(($srcH * $drawW) / max(1, $srcW));

    $dstX = (int) round(($targetW - $drawW) * $posX);
    $dstY = (int) round(($targetH - $drawH) * $posY);

    $dst = imagecreatetruecolor($targetW, $targetH);
    $r = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 0, 2)) : 13;
    $g = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 2, 2)) : 17;
    $b = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 4, 2)) : 23;
    $fill = imagecolorallocate($dst, $r, $g, $b);
    imagefilledrectangle($dst, 0, 0, $targetW, $targetH, $fill);

    imagecopyresampled($dst, $src, $dstX, $dstY, 0, 0, $drawW, $drawH, $srcW, $srcH);
    espApplyRgb565FloydSteinberg($dst);

    // Convertir a binario crudo RGB565 Little-Endian (240*320*2 = 153,600 bytes exactos)
    $raw = '';
    for ($y = 0; $y < $targetH; $y++) {
        for ($x = 0; $x < $targetW; $x++) {
            $rgba = imagecolorat($dst, $x, $y);
            $r = max(0, min(255, ($rgba >> 16) & 0xFF));
            $g = max(0, min(255, ($rgba >> 8) & 0xFF));
            $b = max(0, min(255, $rgba & 0xFF));
            $r5 = ($r >> 3) & 0x1F;
            $g6 = ($g >> 2) & 0x3F;
            $b5 = ($b >> 3) & 0x1F;
            $rgb565 = ($r5 << 11) | ($g6 << 5) | $b5;
            $raw .= pack('v', $rgb565);
        }
    }

    imagedestroy($src);
    imagedestroy($dst);

    $cacheDir = storage_path('app/public/esp-backgrounds');
    if (!is_dir($cacheDir)) {
        @mkdir($cacheDir, 0755, true);
    }
    @file_put_contents($cacheDir . '/' . $event->id . '_240x320.rgb565', $raw);

    return response($raw, 200)
        ->header('Content-Type', 'application/octet-stream')
        ->header('Content-Length', (string) strlen($raw))
        ->header('Cache-Control', 'public, max-age=3600');
});

Route::get('/esp/events/{id}/buttons/{type}/{state}/image', function (\Illuminate\Http\Request $request, $id, $type, $state) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $keyMap = [
        'primary' => [
            'normal' => ['img' => 'btn_image_url', 'color' => 'btn_color', 'default' => '#E91E63'],
            'pressed' => ['img' => 'btn_hover_image_url', 'color' => 'btn_hover_color', 'default' => '#C2185B'],
        ],
        'secondary' => [
            'normal' => ['img' => 'btn_sec_image_url', 'color' => 'btn_sec_color', 'default' => '#334155'],
            'pressed' => ['img' => 'btn_sec_hover_image_url', 'color' => 'btn_sec_hover_color', 'default' => '#475569'],
        ],
    ];

    if (!isset($keyMap[$type][$state])) {
        abort(404);
    }

    $cfg = $keyMap[$type][$state];
    $rawImg = $eventSettings[$cfg['img']] ?? null;
    if (!$rawImg) {
        abort(404);
    }

    $path = parse_url((string) $rawImg, PHP_URL_PATH) ?: (string) $rawImg;
    $relative = ltrim(str_replace('/storage/', '', $path), '/');
    $candidates = [
        storage_path('app/public/' . $relative),
        public_path(ltrim($path, '/')),
    ];

    $filePath = null;
    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            $filePath = $candidate;
            break;
        }
    }

    $bytes = $filePath ? @file_get_contents($filePath) : @file_get_contents((string) $rawImg);
    if (!$bytes) {
        abort(404);
    }

    $src = @imagecreatefromstring($bytes);
    if (!$src) {
        abort(422, 'Invalid image');
    }

    $targetW = max(16, min(240, (int) $request->query('w', 100)));
    $targetH = max(16, min(240, (int) $request->query('h', 50)));
    $srcW = imagesx($src);
    $srcH = imagesy($src);

    // Recorte tipo CSS cover centrado
    $scale = max($targetW / max(1, $srcW), $targetH / max(1, $srcH));
    $drawW = (int) round($srcW * $scale);
    $drawH = (int) round($srcH * $scale);
    $dstX = (int) round(($targetW - $drawW) / 2);
    $dstY = (int) round(($targetH - $drawH) / 2);

    $bgHex = ltrim((string) ($eventSettings[$cfg['color']] ?? $cfg['default']), '#');
    $dst = imagecreatetruecolor($targetW, $targetH);
    $r = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 0, 2)) : 233;
    $g = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 2, 2)) : 30;
    $b = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 4, 2)) : 99;
    $fill = imagecolorallocate($dst, $r, $g, $b);
    imagefilledrectangle($dst, 0, 0, $targetW, $targetH, $fill);

    imagecopyresampled($dst, $src, $dstX, $dstY, 0, 0, $drawW, $drawH, $srcW, $srcH);
    espApplyRgb565FloydSteinberg($dst);
    imageinterlace($dst, 0);

    ob_start();
    imagejpeg($dst, null, 82);
    $jpg = ob_get_clean();

    imagedestroy($src);
    imagedestroy($dst);

    return response($jpg, 200)
        ->header('Content-Type', 'image/jpeg')
        ->header('Cache-Control', 'public, max-age=3600');
});

Route::get('/esp/events/{id}/logo', function ($id) {
    $event = \App\Models\Event::with('partner')
        ->where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $rawLogo = $event->logo_url ?? $eventSettings['logo_url'] ?? $event->partner?->logo_url ?? null;
    if (!$rawLogo) {
        abort(404);
    }

    $cacheDir = storage_path('app/public/esp-logos');
    $cacheFile = $cacheDir . '/' . $event->id . '_w200_rgb565.png';
    if (is_file($cacheFile)) {
        return response()->file($cacheFile, [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    $path = parse_url((string) $rawLogo, PHP_URL_PATH) ?: (string) $rawLogo;
    $relative = ltrim(str_replace('/storage/', '', $path), '/');
    $candidates = [
        storage_path('app/public/' . $relative),
        public_path(ltrim($path, '/')),
    ];

    $filePath = null;
    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            $filePath = $candidate;
            break;
        }
    }

    $bytes = $filePath ? @file_get_contents($filePath) : @file_get_contents((string) $rawLogo);
    if (!$bytes) {
        abort(404);
    }

    $src = @imagecreatefromstring($bytes);
    if (!$src) {
        return response($bytes, 200)->header('Content-Type', 'image/png');
    }

    $w = imagesx($src);
    $h = imagesy($src);
    $maxW = 200;
    if ($w > $maxW) {
        $newW = $maxW;
        $newH = max(1, (int) round(($h * $maxW) / $w));
    } else {
        $newW = $w;
        $newH = $h;
    }

    $dst = imagecreatetruecolor($newW, $newH);
    imagealphablending($dst, false);
    imagesavealpha($dst, true);
    $transparent = imagecolorallocatealpha($dst, 0, 0, 0, 127);
    imagefilledrectangle($dst, 0, 0, $newW, $newH, $transparent);
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $w, $h);
    espApplyRgb565FloydSteinberg($dst);

    ob_start();
    imagepng($dst, null, 6);
    $png = ob_get_clean();

    imagedestroy($src);
    imagedestroy($dst);

    if (!is_dir($cacheDir)) {
        @mkdir($cacheDir, 0755, true);
    }
    @file_put_contents($cacheFile, $png);

    return response($png, 200)
        ->header('Content-Type', 'image/png')
        ->header('Cache-Control', 'public, max-age=3600');
});

Route::post('/esp/events/{id}/messages', function (\Illuminate\Http\Request $request, $id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $request->validate([
        'audio' => 'required|file|mimes:wav,mp3,mpeg,mpga|max:51200',
    ]);

    $file = $request->file('audio');
    $ext = strtolower($file->getClientOriginalExtension() ?: 'wav');
    if (!in_array($ext, ['wav', 'mp3'], true)) {
        $ext = str_contains((string) $file->getMimeType(), 'mpeg') ? 'mp3' : 'wav';
    }

    $dir = 'events/' . $event->id . '/memories';
    $filename = 'memory_' . time() . '_' . substr(md5(uniqid('', true)), 0, 8) . '.' . $ext;
    $path = $file->storeAs($dir, $filename, 'public');

    $memory = \App\Models\EventMemory::create([
        'event_id' => $event->id,
        'file_path' => $path,
        'original_name' => $file->getClientOriginalName(),
        'mime_type' => $file->getMimeType(),
        'size_bytes' => $file->getSize(),
        'duration_sec' => $request->input('duration_sec') ? (int) $request->input('duration_sec') : null,
    ]);

    return response()->json([
        'id' => $memory->id,
        'event_id' => $event->id,
        'url' => url('storage/' . $path),
        'original_name' => $memory->original_name,
        'size_bytes' => $memory->size_bytes,
        'duration_sec' => $memory->duration_sec,
        'created_at' => $memory->created_at,
    ], 201);
});

Route::get('/esp/events/{id}/intro-audio', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $introDir = storage_path('app/public/esp-intros');
    $wavPath = $introDir . '/' . $event->id . '_intro.wav';

    if (!is_file($wavPath)) {
        $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
        $rawSrc = $eventSettings['voice_prompt_url'] ?? null;
        if (!$rawSrc) {
            $defaultWav = $introDir . '/default_intro.wav';
            if (is_file($defaultWav)) {
                return response()->file($defaultWav, [
                    'Content-Type' => 'audio/wav',
                    'Content-Length' => (string) filesize($defaultWav),
                    'Cache-Control' => 'public, max-age=3600',
                ]);
            }
            abort(404);
        }

        $path = parse_url((string) $rawSrc, PHP_URL_PATH) ?: (string) $rawSrc;
        $relative = ltrim(str_replace('/storage/', '', $path), '/');
        $candidates = [
            storage_path('app/public/' . $relative),
            public_path(ltrim($path, '/')),
        ];
        $srcPath = null;
        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                $srcPath = $candidate;
                break;
            }
        }
        if (!$srcPath) {
            abort(404);
        }

        if (!is_dir($introDir)) {
            @mkdir($introDir, 0755, true);
        }

        $cmd = sprintf(
            'ffmpeg -y -i %s -ac 1 -ar 16000 -sample_fmt s16 -af loudnorm -f wav %s 2>&1',
            escapeshellarg($srcPath),
            escapeshellarg($wavPath)
        );
        $out = [];
        $code = 1;
        @exec($cmd, $out, $code);

        if ($code !== 0 || !is_file($wavPath)) {
            abort(422, 'No se pudo convertir el audio con FFmpeg.');
        }
    }

    return response()->file($wavPath, [
        'Content-Type' => 'audio/wav',
        'Content-Length' => (string) filesize($wavPath),
        'Cache-Control' => 'public, max-age=3600',
    ]);
});

Route::post('/esp/events/{id}/intro-audio', function (\Illuminate\Http\Request $request, $id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $request->validate([
        'audio' => 'required|file|max:20480',
    ]);

    $file = $request->file('audio');
    $ext = strtolower($file->getClientOriginalExtension() ?: 'bin');
    $introDir = storage_path('app/public/esp-intros');
    if (!is_dir($introDir)) {
        @mkdir($introDir, 0755, true);
    }

    $rawName = $event->id . '_source.' . $ext;
    $file->move($introDir, $rawName);
    $srcPath = $introDir . '/' . $rawName;
    $wavPath = $introDir . '/' . $event->id . '_intro.wav';

    $cmd = sprintf(
        'ffmpeg -y -i %s -ac 1 -ar 16000 -sample_fmt s16 -af loudnorm -f wav %s 2>&1',
        escapeshellarg($srcPath),
        escapeshellarg($wavPath)
    );
    $out = [];
    $code = 1;
    @exec($cmd, $out, $code);

    $converted = ($code === 0 && is_file($wavPath));
    $publicRawUrl = '/storage/esp-intros/' . $rawName;
    $publicWavUrl = '/storage/esp-intros/' . $event->id . '_intro.wav';

    $settings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $settings['voice_prompt_url'] = $converted ? $publicWavUrl : $publicRawUrl;
    $event->mobile_settings = $settings;
    $event->save();

    $base = rtrim($request->getSchemeAndHttpHost(), '/');
    return response()->json([
        'ok' => true,
        'converted' => $converted,
        'ffmpeg_available' => $converted,
        'url' => $settings['voice_prompt_url'],
        'intro_audio_url' => $base . '/api/esp/events/' . urlencode((string) ($event->code ?: $event->id)) . '/intro-audio',
        'message' => $converted
            ? 'Audio convertido a WAV PCM 16-bit mono 16 kHz.'
            : 'Audio guardado, pero FFmpeg no está instalado en este servidor para convertirlo a WAV 16 kHz.',
    ], 201);
});

Route::delete('/esp/events/{id}/intro-audio', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $introDir = storage_path('app/public/esp-intros');
    foreach (glob($introDir . '/' . $event->id . '_*') ?: [] as $f) {
        @unlink($f);
    }

    $settings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $settings['voice_prompt_url'] = null;
    $event->mobile_settings = $settings;
    $event->save();

    return response()->json(['ok' => true]);
});

Route::get('/esp/events/{id}/messages', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $messages = \App\Models\EventMemory::where('event_id', $event->id)
        ->orderByDesc('created_at')
        ->get()
        ->map(fn ($m) => [
            'id' => $m->id,
            'event_id' => $m->event_id,
            'url' => '/storage/' . ltrim((string) $m->file_path, '/'),
            'original_name' => $m->original_name,
            'mime_type' => $m->mime_type,
            'size_bytes' => $m->size_bytes,
            'duration_sec' => $m->duration_sec,
            'created_at' => $m->created_at,
        ]);

    return response()->json(['data' => $messages]);
});

Route::get('/esp/events/{id}/messages/{messageId}/download', function ($id, $messageId) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $memory = \App\Models\EventMemory::where('event_id', $event->id)
        ->where('id', $messageId)
        ->firstOrFail();

    $fullPath = storage_path('app/public/' . ltrim((string) $memory->file_path, '/'));
    if (!is_file($fullPath)) {
        abort(404);
    }

    $ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
    $baseName = pathinfo((string) ($memory->original_name ?: basename($fullPath)), PATHINFO_FILENAME);

    if ($ext !== 'mp3') {
        $mp3Path = dirname($fullPath) . '/' . $baseName . '_' . $memory->id . '.mp3';
        if (!is_file($mp3Path)) {
            $cmd = sprintf(
                'ffmpeg -y -i %s -codec:a libmp3lame -qscale:a 2 %s 2>&1',
                escapeshellarg($fullPath),
                escapeshellarg($mp3Path)
            );
            $out = [];
            $code = 1;
            @exec($cmd, $out, $code);
        }

        if (is_file($mp3Path) && filesize($mp3Path) > 0) {
            return response()->download($mp3Path, $baseName . '.mp3', [
                'Content-Type' => 'audio/mpeg',
                'Cache-Control' => 'no-store',
            ]);
        }
    }

    $downloadName = $memory->original_name ?: basename($fullPath);
    return response()->download($fullPath, $downloadName, [
        'Content-Type' => $memory->mime_type ?: 'audio/wav',
        'Cache-Control' => 'no-store',
    ]);
});

Route::delete('/esp/events/{id}/messages/{messageId}', function ($id, $messageId) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $memory = \App\Models\EventMemory::where('event_id', $event->id)
        ->where('id', $messageId)
        ->firstOrFail();

    \Illuminate\Support\Facades\Storage::disk('public')->delete($memory->file_path);
    $memory->delete();

    return response()->json(['deleted' => true]);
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

Route::get('/esp/events/{id}', function (\Illuminate\Http\Request $request, $id) {
    $event = \App\Models\Event::with('partner')
        ->where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $rawLogo = $event->logo_url ?? $eventSettings['logo_url'] ?? $event->partner?->logo_url ?? null;
    $logoUrl = null;
    if ($rawLogo) {
        $base = $request->getSchemeAndHttpHost();
        if (str_contains($base, ':5173')) {
            $base = str_replace(':5173', ':8081', $base);
        }
        $logoUrl = $base . '/api/esp/events/' . urlencode((string) $id) . '/logo';
    }

    $bgMode = $eventSettings['bg_mode'] ?? 'solid';
    $bgImageUrl = null;
    if ($bgMode === 'image' && !empty($eventSettings['bg_image_url'])) {
        $base = $request->getSchemeAndHttpHost();
        if (str_contains($base, ':5173')) {
            $base = str_replace(':5173', ':8081', $base);
        }
        $bgImageUrl = $base . '/api/esp/events/' . urlencode((string) $id) . '/background';
    }

    $btnImgUrl = function (string $type, string $state, ?string $raw) use ($base, $id) {
        return $raw ? ($base . '/api/esp/events/' . urlencode((string) $id) . '/buttons/' . $type . '/' . $state . '/image') : null;
    };

    return response()->json([
        'id' => $event->id,
        'name' => $event->name,
        'logo_url' => $logoUrl,
        'bg_mode' => $bgMode,
        'bg_color' => $eventSettings['bg_color'] ?? $event->bg_color ?? '#0D1117',
        'bg_grad_start' => $eventSettings['bg_grad_start'] ?? '#1A1A2E',
        'bg_grad_end' => $eventSettings['bg_grad_end'] ?? '#16213E',
        'bg_grad_dir' => $eventSettings['bg_grad_dir'] ?? 'vertical',
        'bg_image_url' => $bgImageUrl,
        'text_color' => $eventSettings['text_title_color'] ?? $eventSettings['text_color'] ?? $event->text_color ?? '#FFFFFF',
        'text' => [
            'primary' => $eventSettings['text_title_color'] ?? $eventSettings['text_color'] ?? '#FFFFFF',
            'secondary' => $eventSettings['text_subtitle_color'] ?? '#CBD5E1',
            'content' => $eventSettings['text_body_color'] ?? '#94A3B8',
        ],
        'icon_color' => $eventSettings['icon_color'] ?? '#E91E63',
        'wave_color' => $eventSettings['wave_color'] ?? '#E91E63',
        'wave_secondary_color' => $eventSettings['wave_secondary_color'] ?? '#CBD5E1',
        'logo' => [
            'url' => $logoUrl,
            'scale' => (int) ($eventSettings['logo_scale'] ?? 100),
            'offset_x' => (int) ($eventSettings['logo_offset_x'] ?? 0),
            'offset_y' => (int) ($eventSettings['logo_offset_y'] ?? 0),
        ],
        'max_record_sec' => (int) ($eventSettings['max_record_sec'] ?? 240),
        'intro_audio_url' => (!empty($eventSettings['voice_prompt_url'])
            || is_file(storage_path('app/public/esp-intros/' . $event->id . '_intro.wav'))
            || is_file(storage_path('app/public/esp-intros/default_intro.wav')))
            ? ($base . '/api/esp/events/' . urlencode((string) $id) . '/intro-audio')
            : null,
        'voice_prompt_url' => !empty($eventSettings['voice_prompt_url'])
            ? (str_starts_with((string) $eventSettings['voice_prompt_url'], 'http')
                ? (string) $eventSettings['voice_prompt_url']
                : $base . (str_starts_with((string) $eventSettings['voice_prompt_url'], '/') ? '' : '/') . $eventSettings['voice_prompt_url'])
            : null,
        'screensaver_enabled' => (bool) ($eventSettings['screensaver_enabled'] ?? false),
        'screensaver_timeout_sec' => (int) ($eventSettings['screensaver_timeout_sec'] ?? 30),
        'sleep_enabled' => (bool) ($eventSettings['sleep_enabled'] ?? false),
        'sleep_timeout_sec' => (int) ($eventSettings['sleep_timeout_sec'] ?? 120),
        'btn_color' => $eventSettings['btn_color'] ?? $event->primary_color ?? '#E91E63',
        'btn_text_color' => $eventSettings['btn_text_color'] ?? '#FFFFFF',
        'buttons' => [
            'primary' => [
                'normal' => [
                    'bg_mode' => $eventSettings['btn_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_color'] ?? $event->primary_color ?? '#E91E63',
                    'bg_grad_start' => $eventSettings['btn_grad_start'] ?? '#E91E63',
                    'bg_grad_end' => $eventSettings['btn_grad_end'] ?? '#9C27B0',
                    'bg_grad_dir' => $eventSettings['btn_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('primary', 'normal', $eventSettings['btn_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_text_color'] ?? '#FFFFFF',
                    'border_enabled' => (bool) ($eventSettings['btn_border_enabled'] ?? false),
                    'border_width' => (int) ($eventSettings['btn_border_width'] ?? 0),
                    'border_color' => $eventSettings['btn_border_color'] ?? '#FFFFFF',
                    'border_opa' => (int) ($eventSettings['btn_border_opa'] ?? 100),
                    'radius' => (int) ($eventSettings['btn_radius'] ?? 12),
                    'shadow_enabled' => (bool) ($eventSettings['btn_shadow_enabled'] ?? false),
                    'shadow_color' => $eventSettings['btn_shadow_color'] ?? '#E91E63',
                    'shadow_width' => (int) ($eventSettings['btn_shadow_width'] ?? 12),
                    'shadow_opa' => (int) ($eventSettings['btn_shadow_opa'] ?? 40),
                ],
                'pressed' => [
                    'bg_mode' => $eventSettings['btn_hover_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_hover_color'] ?? '#C2185B',
                    'bg_grad_start' => $eventSettings['btn_hover_grad_start'] ?? '#C2185B',
                    'bg_grad_end' => $eventSettings['btn_hover_grad_end'] ?? '#7B1FA2',
                    'bg_grad_dir' => $eventSettings['btn_hover_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('primary', 'pressed', $eventSettings['btn_hover_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_text_hover_color'] ?? '#FFFFFF',
                ],
            ],
            'secondary' => [
                'normal' => [
                    'bg_mode' => $eventSettings['btn_sec_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_sec_color'] ?? '#334155',
                    'bg_grad_start' => $eventSettings['btn_sec_grad_start'] ?? '#334155',
                    'bg_grad_end' => $eventSettings['btn_sec_grad_end'] ?? '#1E293B',
                    'bg_grad_dir' => $eventSettings['btn_sec_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('secondary', 'normal', $eventSettings['btn_sec_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_sec_text_color'] ?? '#FFFFFF',
                    'border_enabled' => (bool) ($eventSettings['btn_sec_border_enabled'] ?? true),
                    'border_width' => (int) ($eventSettings['btn_sec_border_width'] ?? 1),
                    'border_color' => $eventSettings['btn_sec_border_color'] ?? '#64748b',
                    'border_opa' => (int) ($eventSettings['btn_sec_border_opa'] ?? 100),
                    'radius' => (int) ($eventSettings['btn_sec_radius'] ?? 12),
                    'shadow_enabled' => (bool) ($eventSettings['btn_sec_shadow_enabled'] ?? false),
                    'shadow_color' => $eventSettings['btn_sec_shadow_color'] ?? '#334155',
                    'shadow_width' => (int) ($eventSettings['btn_sec_shadow_width'] ?? 12),
                    'shadow_opa' => (int) ($eventSettings['btn_sec_shadow_opa'] ?? 40),
                ],
                'pressed' => [
                    'bg_mode' => $eventSettings['btn_sec_hover_mode'] ?? 'solid',
                    'bg_color' => $eventSettings['btn_sec_hover_color'] ?? '#475569',
                    'bg_grad_start' => $eventSettings['btn_sec_hover_grad_start'] ?? '#475569',
                    'bg_grad_end' => $eventSettings['btn_sec_hover_grad_end'] ?? '#334155',
                    'bg_grad_dir' => $eventSettings['btn_sec_hover_grad_dir'] ?? 'horizontal',
                    'bg_image_url' => $btnImgUrl('secondary', 'pressed', $eventSettings['btn_sec_hover_image_url'] ?? null),
                    'text_color' => $eventSettings['btn_sec_text_color'] ?? '#FFFFFF',
                ],
            ],
        ],
        'font' => $eventSettings['font'] ?? 'modern',
    ]);
});

if (!function_exists('espApplyRgb565FloydSteinberg')) {
    function espApplyRgb565FloydSteinberg($img): void
    {
        $w = imagesx($img);
        $h = imagesy($img);
        if ($w <= 0 || $h <= 0) {
            return;
        }

        // Buffers de error en float para no acumular clipping entre filas
        $errR = array_fill(0, $w * $h, 0.0);
        $errG = array_fill(0, $w * $h, 0.0);
        $errB = array_fill(0, $w * $h, 0.0);

        for ($y = 0; $y < $h; $y++) {
            $rowOffset = $y * $w;
            for ($x = 0; $x < $w; $x++) {
                $idx = $rowOffset + $x;
                $rgba = imagecolorat($img, $x, $y);
                $a = ($rgba >> 24) & 0x7F;
                if ($a >= 127) {
                    continue; // Mantener transparencia intacta en PNG
                }

                $r = (($rgba >> 16) & 0xFF) + $errR[$idx];
                $g = (($rgba >> 8) & 0xFF) + $errG[$idx];
                $b = ($rgba & 0xFF) + $errB[$idx];

                $r = $r < 0 ? 0.0 : ($r > 255 ? 255.0 : $r);
                $g = $g < 0 ? 0.0 : ($g > 255 ? 255.0 : $g);
                $b = $b < 0 ? 0.0 : ($b > 255 ? 255.0 : $b);

                // Cuantización a 16-bit RGB565 (5 bits R, 6 bits G, 5 bits B)
                $r5 = (int) round($r * 31.0 / 255.0);
                $g6 = (int) round($g * 63.0 / 255.0);
                $b5 = (int) round($b * 31.0 / 255.0);

                $nr = ($r5 << 3) | ($r5 >> 2);
                $ng = ($g6 << 2) | ($g6 >> 4);
                $nb = ($b5 << 3) | ($b5 >> 2);

                $col = ($a << 24) | ($nr << 16) | ($ng << 8) | $nb;
                imagesetpixel($img, $x, $y, $col);

                $dr = $r - $nr;
                $dg = $g - $ng;
                $db = $b - $nb;

                // Difusión de error Floyd-Steinberg
                if ($x + 1 < $w) {
                    $n = $idx + 1;
                    $errR[$n] += $dr * 0.4375; // 7/16
                    $errG[$n] += $dg * 0.4375;
                    $errB[$n] += $db * 0.4375;
                }
                if ($y + 1 < $h) {
                    $nextRow = $rowOffset + $w;
                    if ($x > 0) {
                        $n = $nextRow + $x - 1;
                        $errR[$n] += $dr * 0.1875; // 3/16
                        $errG[$n] += $dg * 0.1875;
                        $errB[$n] += $db * 0.1875;
                    }
                    $n = $nextRow + $x;
                    $errR[$n] += $dr * 0.3125; // 5/16
                    $errG[$n] += $dg * 0.3125;
                    $errB[$n] += $db * 0.3125;

                    if ($x + 1 < $w) {
                        $n = $nextRow + $x + 1;
                        $errR[$n] += $dr * 0.0625; // 1/16
                        $errG[$n] += $dg * 0.0625;
                        $errB[$n] += $db * 0.0625;
                    }
                }
            }
        }
    }
}

Route::get('/esp/events/{id}/background', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $rawBg = $eventSettings['bg_image_url'] ?? null;
    if (!$rawBg) {
        abort(404);
    }

    $scale = max(50, min(300, (float) ($eventSettings['bg_image_scale'] ?? 100))) / 100.0;
    $posX = max(0, min(100, (float) ($eventSettings['bg_image_pos_x'] ?? 50))) / 100.0;
    $posY = max(0, min(100, (float) ($eventSettings['bg_image_pos_y'] ?? 50))) / 100.0;
    $bgHex = ltrim((string) ($eventSettings['bg_color'] ?? '#0D1117'), '#');

    $path = parse_url((string) $rawBg, PHP_URL_PATH) ?: (string) $rawBg;
    $relative = ltrim(str_replace('/storage/', '', $path), '/');
    $candidates = [
        storage_path('app/public/' . $relative),
        public_path(ltrim($path, '/')),
    ];

    $filePath = null;
    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            $filePath = $candidate;
            break;
        }
    }

    $bytes = $filePath ? @file_get_contents($filePath) : @file_get_contents((string) $rawBg);
    if (!$bytes) {
        abort(404);
    }

    $src = @imagecreatefromstring($bytes);
    if (!$src) {
        abort(422, 'Invalid image');
    }

    $targetW = 240;
    $targetH = 320;
    $srcW = imagesx($src);
    $srcH = imagesy($src);

    // Calcular dimensiones escaladas respecto al ancho 240px (igual que CSS backgroundSize: scale%)
    $drawW = (int) round($targetW * $scale);
    $drawH = (int) round(($srcH * $drawW) / max(1, $srcW));

    $dstX = (int) round(($targetW - $drawW) * $posX);
    $dstY = (int) round(($targetH - $drawH) * $posY);

    $dst = imagecreatetruecolor($targetW, $targetH);
    $r = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 0, 2)) : 13;
    $g = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 2, 2)) : 17;
    $b = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 4, 2)) : 23;
    $fill = imagecolorallocate($dst, $r, $g, $b);
    imagefilledrectangle($dst, 0, 0, $targetW, $targetH, $fill);

    imagecopyresampled($dst, $src, $dstX, $dstY, 0, 0, $drawW, $drawH, $srcW, $srcH);
    espApplyRgb565FloydSteinberg($dst);

    // Convertir a binario crudo RGB565 Little-Endian (240*320*2 = 153,600 bytes exactos)
    $raw = '';
    for ($y = 0; $y < $targetH; $y++) {
        for ($x = 0; $x < $targetW; $x++) {
            $rgba = imagecolorat($dst, $x, $y);
            $r = max(0, min(255, ($rgba >> 16) & 0xFF));
            $g = max(0, min(255, ($rgba >> 8) & 0xFF));
            $b = max(0, min(255, $rgba & 0xFF));
            $r5 = ($r >> 3) & 0x1F;
            $g6 = ($g >> 2) & 0x3F;
            $b5 = ($b >> 3) & 0x1F;
            $rgb565 = ($r5 << 11) | ($g6 << 5) | $b5;
            $raw .= pack('v', $rgb565);
        }
    }

    imagedestroy($src);
    imagedestroy($dst);

    $cacheDir = storage_path('app/public/esp-backgrounds');
    if (!is_dir($cacheDir)) {
        @mkdir($cacheDir, 0755, true);
    }
    @file_put_contents($cacheDir . '/' . $event->id . '_240x320.rgb565', $raw);

    return response($raw, 200)
        ->header('Content-Type', 'application/octet-stream')
        ->header('Content-Length', (string) strlen($raw))
        ->header('Cache-Control', 'public, max-age=3600');
});

Route::get('/esp/events/{id}/buttons/{type}/{state}/image', function (\Illuminate\Http\Request $request, $id, $type, $state) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $keyMap = [
        'primary' => [
            'normal' => ['img' => 'btn_image_url', 'color' => 'btn_color', 'default' => '#E91E63'],
            'pressed' => ['img' => 'btn_hover_image_url', 'color' => 'btn_hover_color', 'default' => '#C2185B'],
        ],
        'secondary' => [
            'normal' => ['img' => 'btn_sec_image_url', 'color' => 'btn_sec_color', 'default' => '#334155'],
            'pressed' => ['img' => 'btn_sec_hover_image_url', 'color' => 'btn_sec_hover_color', 'default' => '#475569'],
        ],
    ];

    if (!isset($keyMap[$type][$state])) {
        abort(404);
    }

    $cfg = $keyMap[$type][$state];
    $rawImg = $eventSettings[$cfg['img']] ?? null;
    if (!$rawImg) {
        abort(404);
    }

    $path = parse_url((string) $rawImg, PHP_URL_PATH) ?: (string) $rawImg;
    $relative = ltrim(str_replace('/storage/', '', $path), '/');
    $candidates = [
        storage_path('app/public/' . $relative),
        public_path(ltrim($path, '/')),
    ];

    $filePath = null;
    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            $filePath = $candidate;
            break;
        }
    }

    $bytes = $filePath ? @file_get_contents($filePath) : @file_get_contents((string) $rawImg);
    if (!$bytes) {
        abort(404);
    }

    $src = @imagecreatefromstring($bytes);
    if (!$src) {
        abort(422, 'Invalid image');
    }

    $targetW = max(16, min(240, (int) $request->query('w', 100)));
    $targetH = max(16, min(240, (int) $request->query('h', 50)));
    $srcW = imagesx($src);
    $srcH = imagesy($src);

    // Recorte tipo CSS cover centrado
    $scale = max($targetW / max(1, $srcW), $targetH / max(1, $srcH));
    $drawW = (int) round($srcW * $scale);
    $drawH = (int) round($srcH * $scale);
    $dstX = (int) round(($targetW - $drawW) / 2);
    $dstY = (int) round(($targetH - $drawH) / 2);

    $bgHex = ltrim((string) ($eventSettings[$cfg['color']] ?? $cfg['default']), '#');
    $dst = imagecreatetruecolor($targetW, $targetH);
    $r = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 0, 2)) : 233;
    $g = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 2, 2)) : 30;
    $b = strlen($bgHex) === 6 ? hexdec(substr($bgHex, 4, 2)) : 99;
    $fill = imagecolorallocate($dst, $r, $g, $b);
    imagefilledrectangle($dst, 0, 0, $targetW, $targetH, $fill);

    imagecopyresampled($dst, $src, $dstX, $dstY, 0, 0, $drawW, $drawH, $srcW, $srcH);
    espApplyRgb565FloydSteinberg($dst);
    imageinterlace($dst, 0);

    ob_start();
    imagejpeg($dst, null, 82);
    $jpg = ob_get_clean();

    imagedestroy($src);
    imagedestroy($dst);

    return response($jpg, 200)
        ->header('Content-Type', 'image/jpeg')
        ->header('Cache-Control', 'public, max-age=3600');
});

Route::get('/esp/events/{id}/logo', function ($id) {
    $event = \App\Models\Event::with('partner')
        ->where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $rawLogo = $event->logo_url ?? $eventSettings['logo_url'] ?? $event->partner?->logo_url ?? null;
    if (!$rawLogo) {
        abort(404);
    }

    $cacheDir = storage_path('app/public/esp-logos');
    $cacheFile = $cacheDir . '/' . $event->id . '_w200_rgb565.png';
    if (is_file($cacheFile)) {
        return response()->file($cacheFile, [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    $path = parse_url((string) $rawLogo, PHP_URL_PATH) ?: (string) $rawLogo;
    $relative = ltrim(str_replace('/storage/', '', $path), '/');
    $candidates = [
        storage_path('app/public/' . $relative),
        public_path(ltrim($path, '/')),
    ];

    $filePath = null;
    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            $filePath = $candidate;
            break;
        }
    }

    $bytes = $filePath ? @file_get_contents($filePath) : @file_get_contents((string) $rawLogo);
    if (!$bytes) {
        abort(404);
    }

    $src = @imagecreatefromstring($bytes);
    if (!$src) {
        return response($bytes, 200)->header('Content-Type', 'image/png');
    }

    $w = imagesx($src);
    $h = imagesy($src);
    $maxW = 200;
    if ($w > $maxW) {
        $newW = $maxW;
        $newH = max(1, (int) round(($h * $maxW) / $w));
    } else {
        $newW = $w;
        $newH = $h;
    }

    $dst = imagecreatetruecolor($newW, $newH);
    imagealphablending($dst, false);
    imagesavealpha($dst, true);
    $transparent = imagecolorallocatealpha($dst, 0, 0, 0, 127);
    imagefilledrectangle($dst, 0, 0, $newW, $newH, $transparent);
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $w, $h);
    espApplyRgb565FloydSteinberg($dst);

    ob_start();
    imagepng($dst, null, 6);
    $png = ob_get_clean();

    imagedestroy($src);
    imagedestroy($dst);

    if (!is_dir($cacheDir)) {
        @mkdir($cacheDir, 0755, true);
    }
    @file_put_contents($cacheFile, $png);

    return response($png, 200)
        ->header('Content-Type', 'image/png')
        ->header('Cache-Control', 'public, max-age=3600');
});

Route::post('/esp/events/{id}/messages', function (\Illuminate\Http\Request $request, $id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $request->validate([
        'audio' => 'required|file|mimes:wav,mp3,mpeg,mpga|max:51200',
    ]);

    $file = $request->file('audio');
    $ext = strtolower($file->getClientOriginalExtension() ?: 'wav');
    if (!in_array($ext, ['wav', 'mp3'], true)) {
        $ext = str_contains((string) $file->getMimeType(), 'mpeg') ? 'mp3' : 'wav';
    }

    $dir = 'events/' . $event->id . '/memories';
    $filename = 'memory_' . time() . '_' . substr(md5(uniqid('', true)), 0, 8) . '.' . $ext;
    $path = $file->storeAs($dir, $filename, 'public');

    $memory = \App\Models\EventMemory::create([
        'event_id' => $event->id,
        'file_path' => $path,
        'original_name' => $file->getClientOriginalName(),
        'mime_type' => $file->getMimeType(),
        'size_bytes' => $file->getSize(),
        'duration_sec' => $request->input('duration_sec') ? (int) $request->input('duration_sec') : null,
    ]);

    return response()->json([
        'id' => $memory->id,
        'event_id' => $event->id,
        'url' => url('storage/' . $path),
        'original_name' => $memory->original_name,
        'size_bytes' => $memory->size_bytes,
        'duration_sec' => $memory->duration_sec,
        'created_at' => $memory->created_at,
    ], 201);
});

Route::get('/esp/events/{id}/intro-audio', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $introDir = storage_path('app/public/esp-intros');
    $wavPath = $introDir . '/' . $event->id . '_intro.wav';

    if (!is_file($wavPath)) {
        $eventSettings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
        $rawSrc = $eventSettings['voice_prompt_url'] ?? null;
        if (!$rawSrc) {
            $defaultWav = $introDir . '/default_intro.wav';
            if (is_file($defaultWav)) {
                return response()->file($defaultWav, [
                    'Content-Type' => 'audio/wav',
                    'Content-Length' => (string) filesize($defaultWav),
                    'Cache-Control' => 'public, max-age=3600',
                ]);
            }
            abort(404);
        }

        $path = parse_url((string) $rawSrc, PHP_URL_PATH) ?: (string) $rawSrc;
        $relative = ltrim(str_replace('/storage/', '', $path), '/');
        $candidates = [
            storage_path('app/public/' . $relative),
            public_path(ltrim($path, '/')),
        ];
        $srcPath = null;
        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                $srcPath = $candidate;
                break;
            }
        }
        if (!$srcPath) {
            abort(404);
        }

        if (!is_dir($introDir)) {
            @mkdir($introDir, 0755, true);
        }

        $cmd = sprintf(
            'ffmpeg -y -i %s -ac 1 -ar 16000 -sample_fmt s16 -af loudnorm -f wav %s 2>&1',
            escapeshellarg($srcPath),
            escapeshellarg($wavPath)
        );
        $out = [];
        $code = 1;
        @exec($cmd, $out, $code);

        if ($code !== 0 || !is_file($wavPath)) {
            abort(422, 'No se pudo convertir el audio con FFmpeg.');
        }
    }

    return response()->file($wavPath, [
        'Content-Type' => 'audio/wav',
        'Content-Length' => (string) filesize($wavPath),
        'Cache-Control' => 'public, max-age=3600',
    ]);
});

Route::post('/esp/events/{id}/intro-audio', function (\Illuminate\Http\Request $request, $id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $request->validate([
        'audio' => 'required|file|max:20480',
    ]);

    $file = $request->file('audio');
    $ext = strtolower($file->getClientOriginalExtension() ?: 'bin');
    $introDir = storage_path('app/public/esp-intros');
    if (!is_dir($introDir)) {
        @mkdir($introDir, 0755, true);
    }

    $rawName = $event->id . '_source.' . $ext;
    $file->move($introDir, $rawName);
    $srcPath = $introDir . '/' . $rawName;
    $wavPath = $introDir . '/' . $event->id . '_intro.wav';

    $cmd = sprintf(
        'ffmpeg -y -i %s -ac 1 -ar 16000 -sample_fmt s16 -af loudnorm -f wav %s 2>&1',
        escapeshellarg($srcPath),
        escapeshellarg($wavPath)
    );
    $out = [];
    $code = 1;
    @exec($cmd, $out, $code);

    $converted = ($code === 0 && is_file($wavPath));
    $publicRawUrl = '/storage/esp-intros/' . $rawName;
    $publicWavUrl = '/storage/esp-intros/' . $event->id . '_intro.wav';

    $settings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $settings['voice_prompt_url'] = $converted ? $publicWavUrl : $publicRawUrl;
    $event->mobile_settings = $settings;
    $event->save();

    $base = rtrim($request->getSchemeAndHttpHost(), '/');
    return response()->json([
        'ok' => true,
        'converted' => $converted,
        'ffmpeg_available' => $converted,
        'url' => $settings['voice_prompt_url'],
        'intro_audio_url' => $base . '/api/esp/events/' . urlencode((string) ($event->code ?: $event->id)) . '/intro-audio',
        'message' => $converted
            ? 'Audio convertido a WAV PCM 16-bit mono 16 kHz.'
            : 'Audio guardado, pero FFmpeg no está instalado en este servidor para convertirlo a WAV 16 kHz.',
    ], 201);
});

Route::delete('/esp/events/{id}/intro-audio', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $introDir = storage_path('app/public/esp-intros');
    foreach (glob($introDir . '/' . $event->id . '_*') ?: [] as $f) {
        @unlink($f);
    }

    $settings = is_array($event->mobile_settings) ? $event->mobile_settings : [];
    $settings['voice_prompt_url'] = null;
    $event->mobile_settings = $settings;
    $event->save();

    return response()->json(['ok' => true]);
});

Route::get('/esp/events/{id}/messages', function ($id) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $messages = \App\Models\EventMemory::where('event_id', $event->id)
        ->orderByDesc('created_at')
        ->get()
        ->map(fn ($m) => [
            'id' => $m->id,
            'event_id' => $m->event_id,
            'url' => '/storage/' . ltrim((string) $m->file_path, '/'),
            'original_name' => $m->original_name,
            'mime_type' => $m->mime_type,
            'size_bytes' => $m->size_bytes,
            'duration_sec' => $m->duration_sec,
            'created_at' => $m->created_at,
        ]);

    return response()->json(['data' => $messages]);
});

Route::get('/esp/events/{id}/messages/{messageId}/download', function ($id, $messageId) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $memory = \App\Models\EventMemory::where('event_id', $event->id)
        ->where('id', $messageId)
        ->firstOrFail();

    $fullPath = storage_path('app/public/' . ltrim((string) $memory->file_path, '/'));
    if (!is_file($fullPath)) {
        abort(404);
    }

    $ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
    $baseName = pathinfo((string) ($memory->original_name ?: basename($fullPath)), PATHINFO_FILENAME);

    if ($ext !== 'mp3') {
        $mp3Path = dirname($fullPath) . '/' . $baseName . '_' . $memory->id . '.mp3';
        if (!is_file($mp3Path)) {
            $cmd = sprintf(
                'ffmpeg -y -i %s -codec:a libmp3lame -qscale:a 2 %s 2>&1',
                escapeshellarg($fullPath),
                escapeshellarg($mp3Path)
            );
            $out = [];
            $code = 1;
            @exec($cmd, $out, $code);
        }

        if (is_file($mp3Path) && filesize($mp3Path) > 0) {
            return response()->download($mp3Path, $baseName . '.mp3', [
                'Content-Type' => 'audio/mpeg',
                'Cache-Control' => 'no-store',
            ]);
        }
    }

    $downloadName = $memory->original_name ?: basename($fullPath);
    return response()->download($fullPath, $downloadName, [
        'Content-Type' => $memory->mime_type ?: 'audio/wav',
        'Cache-Control' => 'no-store',
    ]);
});

Route::delete('/esp/events/{id}/messages/{messageId}', function ($id, $messageId) {
    $event = \App\Models\Event::where('id', $id)
        ->orWhereRaw('UPPER(code) = ?', [strtoupper((string) $id)])
        ->firstOrFail();

    $memory = \App\Models\EventMemory::where('event_id', $event->id)
        ->where('id', $messageId)
        ->firstOrFail();

    \Illuminate\Support\Facades\Storage::disk('public')->delete($memory->file_path);
    $memory->delete();

    return response()->json(['deleted' => true]);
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
