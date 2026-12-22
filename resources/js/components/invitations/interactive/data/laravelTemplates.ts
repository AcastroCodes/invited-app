export interface LaravelFileDeliverable {
  id: string;
  path: string;
  label: string;
  language: string;
  description: string;
  code: string;
}

export const LARAVEL_DELIVERABLES: LaravelFileDeliverable[] = [
  {
    id: 'migration',
    path: 'database/migrations/2026_12_20_000001_create_invitations_tables.php',
    label: 'Migraciones MySQL',
    language: 'php',
    description:
      'Esquema SQL para invitations, invitation_versions, invitation_assets y rsvps usando columnas JSON e índices.',
    code: `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invitations', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('slug', 120)->unique();
            $table->enum('status', ['draft', 'published', 'archived'])->default('draft')->index();
            $table->unsignedInteger('version')->default(1);
            $table->json('schema_json'); // Draft completo (canvas, theme, scenes, camera, elements)
            $table->json('published_schema_json')->nullable(); // Snapshot público inmutable
            $table->string('published_etag', 64)->nullable()->index();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status']);
        });

        Schema::create('invitation_versions', function (Blueprint $table) {
            $table->id();
            $table->string('invitation_id', 64)->index();
            $table->unsignedInteger('version');
            $table->json('schema_json');
            $table->string('etag', 64)->index();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->string('note', 180)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['invitation_id', 'version']);
            $table->foreign('invitation_id')
                ->references('id')->on('invitations')
                ->cascadeOnDelete();
        });

        Schema::create('invitation_assets', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('invitation_id', 64)->nullable()->index();
            $table->string('disk', 32)->default('public');
            $table->string('path', 255);
            $table->string('public_url', 500);
            $table->string('original_name', 180);
            $table->string('mime_type', 100)->index();
            $table->unsignedBigInteger('size_bytes');
            $table->timestamps();

            $table->foreign('invitation_id')
                ->references('id')->on('invitations')
                ->nullOnDelete();
        });

        Schema::create('rsvps', function (Blueprint $table) {
            $table->id();
            $table->string('invitation_id', 64)->index();
            $table->string('guest_name', 140);
            $table->string('email', 160)->nullable();
            $table->enum('attending', ['yes', 'no', 'maybe'])->default('yes')->index();
            $table->unsignedTinyInteger('guests_count')->default(1);
            $table->string('dietary_notes', 255)->nullable();
            $table->text('message')->nullable();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamps();

            $table->index(['invitation_id', 'attending']);
            $table->foreign('invitation_id')
                ->references('id')->on('invitations')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rsvps');
        Schema::dropIfExists('invitation_assets');
        Schema::dropIfExists('invitation_versions');
        Schema::dropIfExists('invitations');
    }
};
`,
  },
  {
    id: 'models',
    path: 'app/Models/Invitation.php',
    label: 'Modelo Eloquent',
    language: 'php',
    description:
      'Modelo principal con casts JSON, relaciones hacia versiones, assets y confirmaciones RSVP.',
    code: `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\Relations\\HasMany;
use Illuminate\\Database\\Eloquent\\SoftDeletes;

class Invitation extends Model
{
    use SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'slug',
        'status',
        'version',
        'schema_json',
        'published_schema_json',
        'published_etag',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'version' => 'integer',
            'schema_json' => 'array',
            'published_schema_json' => 'array',
            'published_at' => 'datetime',
        ];
    }

    public function versions(): HasMany
    {
        return $this->hasMany(InvitationVersion::class);
    }

    public function assets(): HasMany
    {
        return $this->hasMany(InvitationAsset::class);
    }

    public function rsvps(): HasMany
    {
        return $this->hasMany(Rsvp::class);
    }
}
`,
  },
  {
    id: 'form-request',
    path: 'app/Http/Requests/UpdateInvitationRequest.php',
    label: 'FormRequest',
    language: 'php',
    description:
      'Validación estricta del contrato InvitationSchema (canvas, theme, scenes, camera, elements, actions).',
    code: `<?php

namespace App\\Http\\Requests;

use Illuminate\\Foundation\\Http\\FormRequest;
use Illuminate\\Validation\\Rule;

class UpdateInvitationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Conectar con Policy de Laravel Sanctum según user_id
    }

    public function rules(): array
    {
        return [
            'expected_version' => ['required', 'integer', 'min:1'],
            'expected_updated_at' => ['nullable', 'date'],
            'slug' => [
                'required',
                'string',
                'max:120',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('invitations', 'slug')->ignore($this->route('id')),
            ],
            'status' => ['sometimes', Rule::in(['draft', 'published', 'archived'])],

            // Contrato JSON único: InvitationSchema
            'schema' => ['required', 'array'],
            'schema.canvas' => ['required', 'array'],
            'schema.canvas.width' => ['required', 'integer', 'between:320,1080'],
            'schema.canvas.height' => ['required', 'integer', 'between:480,2400'],
            'schema.canvas.safeAreas' => ['required', 'array'],

            'schema.theme' => ['required', 'array'],
            'schema.theme.presetId' => ['required', 'string', 'max:64'],
            'schema.theme.backgroundColor' => ['required', 'string', 'max:32'],
            'schema.theme.backgroundGlowColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.theme.backgroundStyle' => ['sometimes', Rule::in(['radial', 'linear', 'solid', 'image', 'video'])],
            'schema.theme.backgroundImageUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.theme.backgroundImageOpacity' => ['sometimes', 'numeric', 'between:0,100'],
            'schema.theme.backgroundImageBlur' => ['sometimes', 'numeric', 'between:0,20'],
            'schema.theme.backgroundVideoUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.theme.backgroundVideoPosterUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.theme.backgroundVideoSpeed' => ['sometimes', 'numeric', 'between:0.25,2.0'],
            'schema.theme.backgroundVideoLoop' => ['sometimes', 'boolean'],
            'schema.theme.texturePreset' => ['sometimes', Rule::in(['none', 'fine_paper', 'linen', 'film'])],
            'schema.theme.ambientGlowOpacity' => ['sometimes', 'numeric', 'between:0,100'],
            'schema.theme.vignetteOpacity' => ['sometimes', 'numeric', 'between:0,1'],
            'schema.theme.particleType' => ['required', Rule::in(['dandelion', 'gold_dust', 'petals', 'sparkles', 'bokeh', 'fireflies', 'confetti', 'snow', 'none'])],
            'schema.theme.particleDensity' => ['required', 'integer', 'between:0,100'],
            'schema.theme.particleSpeed' => ['sometimes', 'numeric', 'between:0.2,2.5'],
            'schema.theme.particleColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.theme.particleSize' => ['sometimes', 'numeric', 'between:0.5,2.0'],
            'schema.theme.particleOpacity' => ['sometimes', 'integer', 'between:10,100'],
            'schema.theme.particleDirection' => ['sometimes', Rule::in(['default', 'up', 'down', 'drift'])],
            'schema.theme.particleLayer' => ['sometimes', Rule::in(['front', 'back'])],
            'schema.theme.particleInteractive' => ['sometimes', 'boolean'],
            'schema.theme.particleBurstEnabled' => ['sometimes', 'boolean'],
            'schema.theme.parallaxStrength' => ['required', 'integer', 'between:0,100'],
            'schema.theme.openingGateEnabled' => ['sometimes', 'boolean'],
            'schema.theme.openingGateLabel' => ['sometimes', 'nullable', 'string', 'max:60'],
            'schema.theme.ambientAudioEnabled' => ['sometimes', 'boolean'],
            'schema.theme.audioUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.theme.audioTitle' => ['sometimes', 'nullable', 'string', 'max:120'],
            'schema.theme.audioVolume' => ['sometimes', 'integer', 'between:0,100'],
            'schema.theme.audioLoop' => ['sometimes', 'boolean'],
            'schema.theme.globalAudioTrackId' => ['sometimes', 'nullable', 'string', 'max:64'],
            'schema.theme.audioTracks' => ['sometimes', 'array', 'max:20'],
            'schema.theme.audioTracks.*.id' => ['required', 'string', 'max:64'],
            'schema.theme.audioTracks.*.title' => ['required', 'string', 'max:120'],
            'schema.theme.audioTracks.*.url' => ['nullable', 'string', 'max:1000'],
            'schema.theme.audioTracks.*.volume' => ['required', 'integer', 'between:0,100'],
            'schema.theme.audioTracks.*.loop' => ['required', 'boolean'],
            'schema.theme.audioTracks.*.startAtSec' => ['sometimes', 'numeric', 'between:0,600'],

            'schema.scenes' => ['required', 'array', 'min:1', 'max:20'],
            'schema.scenes.*.id' => ['required', 'string', 'max:64'],
            'schema.scenes.*.name' => ['required', 'string', 'max:80'],
            'schema.scenes.*.hidden' => ['sometimes', 'boolean'],
            'schema.scenes.*.backgroundOverride' => ['sometimes', 'array'],
            'schema.scenes.*.backgroundOverride.enabled' => ['required_with:schema.scenes.*.backgroundOverride', 'boolean'],
            'schema.scenes.*.backgroundOverride.backgroundStyle' => ['sometimes', Rule::in(['radial', 'linear', 'solid', 'image', 'video'])],
            'schema.scenes.*.backgroundOverride.backgroundColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.scenes.*.backgroundOverride.backgroundGlowColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.scenes.*.backgroundOverride.backgroundImageUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.scenes.*.backgroundOverride.backgroundVideoUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.scenes.*.backgroundOverride.backgroundVideoPosterUrl' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'schema.scenes.*.backgroundOverride.backgroundVideoSpeed' => ['sometimes', 'numeric', 'between:0.25,2.0'],
            'schema.scenes.*.backgroundOverride.backgroundVideoLoop' => ['sometimes', 'boolean'],
            'schema.scenes.*.backgroundOverride.overlayOpacity' => ['sometimes', 'numeric', 'between:0,100'],
            'schema.scenes.*.audio' => ['sometimes', 'array'],
            'schema.scenes.*.audio.mode' => ['required_with:schema.scenes.*.audio', Rule::in(['inherit', 'track', 'mute'])],
            'schema.scenes.*.audio.trackId' => ['sometimes', 'nullable', 'string', 'max:64'],
            'schema.scenes.*.audio.startAtSec' => ['sometimes', 'nullable', 'numeric', 'between:0,600'],
            'schema.scenes.*.audio.fadeMs' => ['sometimes', 'nullable', 'integer', 'between:0,4000'],

            // Cámara 2.5D por escena
            'schema.scenes.*.camera' => ['required', 'array'],
            'schema.scenes.*.camera.x' => ['required', 'numeric', 'between:-240,240'],
            'schema.scenes.*.camera.y' => ['required', 'numeric', 'between:-320,320'],
            'schema.scenes.*.camera.scale' => ['required', 'numeric', 'between:0.6,1.8'],
            'schema.scenes.*.camera.rotate' => ['required', 'numeric', 'between:-25,25'],
            'schema.scenes.*.camera.durationMs' => ['required', 'integer', 'between:200,4000'],
            'schema.scenes.*.camera.holdMs' => ['required', 'integer', 'between:1000,20000'],
            'schema.scenes.*.camera.easing' => ['required', 'string', 'max:80'],
            'schema.scenes.*.camera.transitionType' => ['sometimes', Rule::in(['camera_25d', 'fade', 'blur_fade', 'slide_left', 'slide_right', 'slide_up', 'slide_down', 'diagonal_sweep', 'zoom', 'zoom_out', 'tilt_3d', 'flip_y', 'book_page', 'swing_top', 'curtain_open', 'iris_circle'])],

            // Capas y acciones
            'schema.scenes.*.elements' => ['required', 'array', 'max:80'],
            'schema.scenes.*.elements.*.id' => ['required', 'string', 'max:64'],
            'schema.scenes.*.elements.*.type' => ['required', Rule::in(['text', 'svg_ornament', 'image', 'button', 'video', 'gallery', 'countdown', 'timeline', 'swatches', 'map'])],
            'schema.scenes.*.elements.*.x' => ['required', 'numeric', 'between:0,100'],
            'schema.scenes.*.elements.*.y' => ['required', 'numeric', 'between:0,100'],
            'schema.scenes.*.elements.*.depth' => ['required', 'numeric', 'between:-200,150'],
            'schema.scenes.*.elements.*.opacity' => ['required', 'numeric', 'between:0,1'],
            'schema.scenes.*.elements.*.sourceType' => ['sometimes', Rule::in(['preset', 'svg', 'image', 'video'])],
            'schema.scenes.*.elements.*.customSrc' => ['sometimes', 'nullable', 'string', 'max:4000000'],
            'schema.scenes.*.elements.*.recolorCustom' => ['sometimes', 'boolean'],
            'schema.scenes.*.elements.*.videoKeyMode' => ['sometimes', Rule::in(['chroma', 'screen', 'alpha'])],
            'schema.scenes.*.elements.*.chromaColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.scenes.*.elements.*.chromaSimilarity' => ['sometimes', 'numeric', 'between:0,100'],
            'schema.scenes.*.elements.*.chromaSmoothness' => ['sometimes', 'numeric', 'between:0,100'],
            'schema.scenes.*.elements.*.chromaSpill' => ['sometimes', 'numeric', 'between:0,100'],
            'schema.scenes.*.elements.*.videoSpeed' => ['sometimes', 'numeric', 'between:0.3,2.0'],
            'schema.scenes.*.elements.*.animation' => ['sometimes', Rule::in(['none', 'sway', 'float', 'pulse'])],
            'schema.scenes.*.elements.*.action.type' => ['sometimes', Rule::in(['rsvp', 'map', 'calendar', 'url', 'copy'])],
            'schema.scenes.*.elements.*.action.url' => ['sometimes', 'nullable', 'url:http,https'],
            'schema.scenes.*.elements.*.action.copyText' => ['sometimes', 'nullable', 'string', 'max:500'],
            'schema.scenes.*.elements.*.action.copyLabel' => ['sometimes', 'nullable', 'string', 'max:120'],
            'schema.scenes.*.elements.*.action.placeName' => ['sometimes', 'nullable', 'string', 'max:160'],
            'schema.scenes.*.elements.*.action.lat' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'schema.scenes.*.elements.*.action.lng' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'schema.scenes.*.elements.*.action.zoom' => ['sometimes', 'nullable', 'integer', 'between:1,19'],
            'schema.scenes.*.elements.*.action.mapStyle' => ['sometimes', Rule::in(['theme', 'custom', 'classic', 'dark', 'light', 'sepia'])],
            'schema.scenes.*.elements.*.action.mapBaseColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.scenes.*.elements.*.action.mapPinColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'schema.scenes.*.elements.*.action.mapTintStrength' => ['sometimes', 'nullable', 'integer', 'between:0,100'],
        ];
    }
}
`,
  },
  {
    id: 'controller',
    path: 'app/Http/Controllers/Api/InvitationController.php',
    label: 'Controlador API',
    language: 'php',
    description:
      'Endpoints REST con ETag/Cache, bloqueo optimista (HTTP 409), publicación de snapshots, RSVP y subida de assets.',
    code: `<?php

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use App\\Http\\Requests\\UpdateInvitationRequest;
use App\\Models\\Invitation;
use App\\Models\\InvitationAsset;
use App\\Models\\InvitationVersion;
use App\\Models\\Rsvp;
use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Cache;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Storage;
use Illuminate\\Support\\Str;

class InvitationController extends Controller
{
    /**
     * GET /api/invitations/{slug}
     * Carga pública optimizada para el visor con ETag y caché.
     */
    public function showPublic(Request $request, string $slug): JsonResponse
    {
        $payload = Cache::remember("inv:public:{$slug}", now()->addMinutes(15), function () use ($slug) {
            $invitation = Invitation::query()
                ->where('slug', $slug)
                ->where('status', 'published')
                ->firstOrFail();

            $schema = $invitation->published_schema_json ?? $invitation->schema_json;
            $etag = $invitation->published_etag ?: md5(json_encode($schema));

            return ['schema' => $schema, 'etag' => $etag];
        });

        $clientEtag = trim((string) $request->header('If-None-Match'), '"');
        if ($clientEtag && $clientEtag === $payload['etag']) {
            return response()->json(null, 304)
                ->header('ETag', '"' . $payload['etag'] . '"')
                ->header('Cache-Control', 'public, max-age=300');
        }

        return response()->json(['data' => $payload['schema']])
            ->header('ETag', '"' . $payload['etag'] . '"')
            ->header('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    }

    /**
     * GET /api/invitations/{id}
     * Carga completa del borrador para el editor.
     */
    public function show(string $id): JsonResponse
    {
        $invitation = Invitation::findOrFail($id);
        return response()->json(['data' => $invitation->schema_json]);
    }

    /**
     * PUT /api/invitations/{id}
     * Guardado optimista con verificación de versión / updated_at (409 Conflict).
     */
    public function update(UpdateInvitationRequest $request, string $id): JsonResponse
    {
        $validated = $request->validated();

        return DB::transaction(function () use ($validated, $id) {
            $invitation = Invitation::lockForUpdate()->findOrFail($id);

            if ((int) $validated['expected_version'] !== (int) $invitation->version) {
                return response()->json([
                    'message' => 'Conflicto de versión: otro usuario guardó cambios más recientes.',
                    'current_version' => $invitation->version,
                    'updated_at' => $invitation->updated_at?->toISOString(),
                ], 409);
            }

            $nextVersion = $invitation->version + 1;
            $schema = $validated['schema'];
            $schema['version'] = $nextVersion;
            $schema['slug'] = $validated['slug'];
            $schema['updatedAt'] = now()->toISOString();

            $invitation->update([
                'slug' => $validated['slug'],
                'status' => $validated['status'] ?? $invitation->status,
                'version' => $nextVersion,
                'schema_json' => $schema,
            ]);

            InvitationVersion::create([
                'invitation_id' => $invitation->id,
                'version' => $nextVersion,
                'schema_json' => $schema,
                'etag' => md5(json_encode($schema)),
                'created_by' => auth()->id(),
                'note' => 'Autosave editor',
            ]);

            return response()->json([
                'data' => $schema,
                'version' => $nextVersion,
                'updated_at' => $invitation->updated_at?->toISOString(),
            ]);
        });
    }

    /**
     * POST /api/invitations/{id}/publish
     * Genera snapshot inmutable publicado, ETag y actualiza slug.
     */
    public function publish(Request $request, string $id): JsonResponse
    {
        $invitation = Invitation::findOrFail($id);
        $slug = Str::slug($request->input('slug', $invitation->slug));
        $schema = $request->input('schema', $invitation->schema_json);

        $schema['status'] = 'published';
        $schema['slug'] = $slug;
        $schema['publishedAt'] = now()->toISOString();
        $schema['version'] = $invitation->version + 1;
        $etag = md5(json_encode($schema));

        $oldSlug = $invitation->slug;
        $invitation->update([
            'slug' => $slug,
            'status' => 'published',
            'version' => $schema['version'],
            'schema_json' => $schema,
            'published_schema_json' => $schema,
            'published_etag' => $etag,
            'published_at' => now(),
        ]);

        Cache::forget("inv:public:{$oldSlug}");
        Cache::forget("inv:public:{$slug}");

        return response()->json([
            'data' => $schema,
            'public_url' => url("/v/{$slug}"),
            'etag' => $etag,
        ])->header('ETag', '"' . $etag . '"');
    }

    /**
     * POST /api/invitations/{slug}/rsvp
     */
    public function storeRsvp(Request $request, string $slug): JsonResponse
    {
        $invitation = Invitation::where('slug', $slug)->firstOrFail();

        $data = $request->validate([
            'guest_name' => ['required', 'string', 'max:140'],
            'email' => ['nullable', 'email', 'max:160'],
            'attending' => ['required', 'in:yes,no,maybe'],
            'guests_count' => ['required', 'integer', 'between:0,12'],
            'dietary_notes' => ['nullable', 'string', 'max:255'],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);

        $rsvp = Rsvp::create([
            'invitation_id' => $invitation->id,
            ...$data,
            'ip_hash' => hash('sha256', (string) $request->ip()),
        ]);

        return response()->json([
            'data' => $rsvp,
            'message' => 'Confirmación registrada correctamente.',
        ], 201);
    }

    /**
     * POST /api/assets/upload
     */
    public function uploadAsset(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp,svg,mp3,m4a,ogg,wav'],
            'invitation_id' => ['nullable', 'string', 'exists:invitations,id'],
        ]);

        $file = $request->file('file');
        $path = $file->store('invitations/assets', 'public');
        $publicUrl = Storage::disk('public')->url($path);

        $asset = InvitationAsset::create([
            'id' => 'asset_' . Str::random(16),
            'user_id' => auth()->id(),
            'invitation_id' => $request->input('invitation_id'),
            'disk' => 'public',
            'path' => $path,
            'public_url' => $publicUrl,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'size_bytes' => $file->getSize(),
        ]);

        return response()->json([
            'id' => $asset->id,
            'url' => $asset->public_url,
            'filename' => $asset->original_name,
            'mime_type' => $asset->mime_type,
            'size_bytes' => $asset->size_bytes,
        ], 201);
    }
}
`,
  },
  {
    id: 'routes',
    path: 'routes/api.php',
    label: 'Rutas API',
    language: 'php',
    description: 'Definición de rutas REST públicas y protegidas para InvitedEditor en Laravel 12/13.',
    code: `<?php

use App\\Http\\Controllers\\Api\\InvitationController;
use Illuminate\\Support\\Facades\\Route;

Route::prefix('invitations')->group(function () {
    // Públicas (visor móvil 100dvh)
    Route::get('/{slug}', [InvitationController::class, 'showPublic'])
        ->where('slug', '[a-z0-9-]+');
    Route::post('/{slug}/rsvp', [InvitationController::class, 'storeRsvp'])
        ->middleware('throttle:20,1')
        ->where('slug', '[a-z0-9-]+');

    // Editor (proteger con auth:sanctum en producción)
    Route::get('/editor/{id}', [InvitationController::class, 'show']);
    Route::put('/{id}', [InvitationController::class, 'update']);
    Route::post('/{id}/publish', [InvitationController::class, 'publish']);
});

Route::post('/assets/upload', [InvitationController::class, 'uploadAsset'])
    ->middleware('throttle:30,1');
`,
  },
];
