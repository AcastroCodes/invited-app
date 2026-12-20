# Handoff: Flujo Local → Servidor → GitHub y Autenticación Móvil

Este documento resume todo lo verificado en el servidor (`next.servidoro.com`) y el diseño acordado para continuar el proyecto **Invited (`dInvited`)** desde `D:\cd_Systems\invited`.

---

## 1. Datos del servidor de producción

- **Carpeta local principal:** `D:\cd_Systems\invited`
- **Servidor:** `next.servidoro.com` (cPanel, IP `166.1.90.174`)
- **SSH:** `conceptodi@conceptodigital.net` (puerto `22`)
- **Carpeta del proyecto en el servidor:** `/home/conceptodi/invited`
- **Symlink público:** `/home/conceptodi/public_html/invited -> /home/conceptodi/invited/public`
- **URL en producción:** `https://www.conceptodigital.net/invited/`
- **`APP_URL` en `.env` del servidor:** `https://www.conceptodigital.net/invited`
- **PHP CLI en servidor:** `/usr/local/bin/php` (PHP `8.4.29`)
- **Node / npm / `node_modules` en servidor:** **NO existen.** Siempre compilar el frontend localmente con `npm run build`.
- **Repositorio GitHub:** `https://github.com/AcastroCodes/invited-app.git` (rama `main`)
- **Scripts de despliegue ya creados en el servidor:**
  - `/home/conceptodi/invited/deploy.bat`
  - `/home/conceptodi/invited/deploy.ps1`
  - *(Copiar ambos a `D:\cd_Systems\invited\`)*

### Nota importante sobre el código en el servidor
- El bundle activo en producción (`public/build/assets/app-BoGR9CDf.js`) es **más nuevo** que los archivos `resources/js/` que están en el servidor.
  - Ya incluye `BrowserRouter` con `basename="/invited"`, `axios` con `baseURL="/invited/api"`, `fetch()` en `PublicEventPhotos` hacia `/invited/api/...` y un interceptor `M9` en `axios` que agrega `/invited` a `/storage/...`, `/AssetsAppC/...`, `/dinvited.png` y `/party_camera_blur.jpg`.
- En `public/build/assets/` hay ~10 archivos `app-*.js` viejos acumulados (~35 MB). `deploy.ps1` reemplaza `public/build/` limpiamente (`build_new` → `build` + `chmod -R 755`).

---

## 2. Regla de trabajo (3 sitios)

1. **Desarrollo y compilación:** trabajar **100% en `D:\cd_Systems\invited`**.
2. **Despliegue al servidor:** ejecutar `deploy.bat` (compila con `npm run build`, sube solo archivos modificados + reemplaza `public/build/` limpiamente y corre `php artisan optimize:clear` si cambian `app/`, `config/`, `routes/`, `bootstrap/`, `resources/views/` o `composer.lock`).
3. **Git y GitHub:** **NO** hacer `git commit` ni `git push` automáticamente. Actualizar Git/GitHub únicamente cuando el usuario diga **`"guarda el proyecto"`**.

### Archivos/carpetas del servidor que NUNCA se deben sobrescribir ni borrar
- `.env` y `.env.*` *(excepto `.env.example`)*
- `public/.htaccess` *(contiene la redirección `conceptodigital.net` → `https://www.conceptodigital.net/invited/`)*
- `public/storage` *(symlink a `/home/conceptodi/invited/storage/app/public`)*
- `public/hot`
- `storage/`
- `vendor/` *(solo actualizar si cambia `composer.lock`)*
- `node_modules/`
- `.git/`
- `composer.phar`, `error_log`, `*.sql`
- `deploy.bat`, `deploy.ps1`, `copiar_nuevos.bat`, `modificados.bat`, `respaldo.bat`

### Comandos rápidos de `deploy.bat` (en `D:\cd_Systems\invited`)
- `deploy.bat -InitCommit` → solo la primera vez, si local y servidor ya están iguales en código (guarda `HEAD` en `.git/last_deploy_commit`).
- `deploy.bat -DryRun` → simulación sin subir nada.
- `deploy.bat` → compila y sube modificados + `public/build/`.
- `deploy.bat -SkipBuild` → sube solo archivos modificados sin recompilar Vite.
- `deploy.bat -BuildOnly` → compila y sube solo `public/build/`.
- `deploy.bat -ClearCache` → fuerza `php artisan optimize:clear`.
- `deploy.bat -Yes` → omite confirmación `(S/N)`.

*(Nota: si cambia `composer.lock`, ejecutar en el servidor: `cd /home/conceptodi/invited && /usr/local/bin/php composer.phar install --no-dev`.)*

---

## 3. Problemas pendientes diagnosticados en producción

### A. Imágenes y videos no se muestran en `/invited/photos/`
- **Confirmado con pruebas HTTP reales:** todos los archivos físicos existen y devuelven **`200`** con `/invited/...`, pero devuelven **`404`** sin `/invited`:
  - `/invited/api/public/app-movil-config` → `200` | `/api/public/app-movil-config` → `404`
  - `/invited/storage/partners/1/assets/...` → `200` | `/storage/...` → `404`
  - `/invited/storage/events/logos/...` → `200` | `/storage/...` → `404`
  - `/invited/AssetsAppC/tpl_5_precarga_...jpg` → `200` | `/AssetsAppC/...` → `404`
  - `/invited/dinvited.png` → `200` | `/dinvited.png` → `404`
  - `/invited/party_camera_blur.jpg` → `200`
- **Causa:**
  1. `PublicEventPhotos.tsx` usa `fetch()` nativo, así que el interceptor `M9` de `axios` **no se ejecuta** ahí.
  2. `normalizeSettingsUrls()` solo reemplaza `localhost`/`127.0.0.1` y no agrega `/invited` a rutas que empiezan por `/storage/`, `/AssetsAppC/`, `/dinvited.png`, `/party_camera_blur.jpg`.
  3. Los fallbacks literales `"/dinvited.png"` y `"/party_camera_blur.jpg"` en JSX tampoco pasan por `M9`.
  4. En backend:
     - `config/filesystems.php` tiene `'url' => '/storage'`.
     - `app/Models/Event.php` y `app/Models/Partner.php` devuelven `'/storage/' . ...`.
     - `app/Http/Controllers/Api/MobileTemplateController.php` usa `'/dinvited.png'` por defecto.
     - `resources/views/app.blade.php` usa `/manifest.json` y `/dinvited.png` sin `asset(...)`.
- **Datos verificados en BD:** 1 plantilla móvil (`ID=5`, `dInvited`), 1 evento (`ID=1`, código `CAMI15`, `Camila15`), 12 assets del partner `1` (imágenes, videos `.mp4`/`.m4v` y modelos `.glb`).

### B. Error al guardar en `https://www.conceptodigital.net/invited/events/1/config`
- El alert `"Ocurrió un error al guardar la configuración. Revisa la consola o intenta nuevamente."` sale de `handleSaveSettings()` en `resources/js/components/events/PhotoManager.tsx` al ejecutar `PUT /invited/api/events/1` con `{ mobile_settings }`.
- **Verificado en servidor:**
  - Apache sí permite `PUT` y pasa `X-XSRF-TOKEN` (`401` con token XSRF, `419` sin él).
  - ModSecurity no bloqueó payloads JSON realistas de ~3 KB.
  - `EventController::update` devolvió `200` en prueba PHP (transacción revertida).
  - `storage/logs/laravel.log` no registró ningún error `500` desde el navegador.
  - En BD, el evento `1` sigue con `mobile_settings = NULL` (`updated_at: 2026-12-14 01:19:44`).
- **Pendiente:** revisar el código HTTP exacto (`419`/`422`/`403`/`405`/`413`/`500`) en **F12 → Consola / Red** al pulsar Guardar, y mejorar el `alert()` para mostrar el error real.

### C. Otros hallazgos en backend
- `routes/api.php` **no define** `GET /events/{event}/photos` ni `PATCH /events/{event}/photos/{photoId}` (caen en `routes/web.php` y devuelven `200` HTML).
- `routes/api.php` tiene rutas duplicadas dentro y fuera de `auth:sanctum` (`/events/check-code`, `/public/app-movil-config`, `/public/events/{id}/photos-config`).
- `app/Http/Controllers/EventController.php` en `store()` (líneas 21–22) tiene una línea duplicada de `'code'` usando `$event->id` indefinido (rompe la creación de eventos nuevos).

---

## 4. Diseño acordado: Identificación / Autenticación Móvil (Google + Invitado + WebView)

### Flujo completo

```mermaid
flowchart TD
    A["Abre el evento"] --> W{"¿Abierto desde WhatsApp / Instagram / etc.?"}
    W -- "Sí" --> W1["Aviso obligatorio: Abrir en Chrome / Safari"]
    W1 --> W2["Android: Botón 'Abrir en Chrome' (intent://) + Copiar enlace"]
    W1 --> W3["iPhone: Guía 'Toca ⋯ / compartir -> Abrir en Safari' + Copiar enlace"]
    W2 --> B
    W3 --> B

    W -- "No (ya está en Chrome / Safari)" --> B{"¿Tiene sesión?"}

    B -- "Primera vez" --> C["Pantalla: ¿Cómo quieres identificarte?"]
    C --> D["Autentificarse con Google"]
    C --> E["Entrar como invitado"]

    B -- "Solo invitado (sin Google)" --> F["Pantalla: ¿Cómo quieres continuar?"]
    F --> G["Autentificarse con Google"]
    F --> H["Seguir como invitado"]
    G --> I["Todo lo hecho como invitado se vincula a esa cuenta Google"]
    H --> J["Conserva su mismo ID y sus fotos"]

    B -- "Ya autenticado con Google" --> K["Pantalla de sesión actual"]
    K --> L["Continuar como (Usuario Google)"]
    K --> M["Entrar con otro usuario"]
    M --> C
```

### Reglas del diseño
0. **Detección de navegador interno (WhatsApp, Instagram, Facebook, TikTok, WebViews Android/iOS):**
   - Detectar por `navigator.userAgent` (`Instagram`, `WhatsApp`, `FBAN|FBAV|FB_IAB|Messenger`, `musical_ly|BytedanceWebview|TikTok`, Android `; wv)`, iOS `AppleWebKit` sin `Safari/`).
   - **Android:** botón **“Abrir en Chrome”** con `intent://${urlSinProtocolo}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end` + botón **“Copiar enlace”**.
   - **iOS:** guía visual corta (*“Toca `⋯` / compartir → Abrir en Safari”*) + botón **“Copiar enlace”** (con fallback `document.execCommand('copy')`). Apple no permite redirección automática desde WhatsApp/Instagram.
   - **No redirigir automáticamente** al cargar para evitar bucles; siempre usar un aviso/botón.
   - Importante porque los WebViews bloquean Google OAuth (`disallowed_useragent`) y suelen romper cámara (`getUserMedia`), descargas y persistencia de cookies/`localStorage`.

1. **Primera vez (sin sesión ni `device_token`):**
   - Pantalla: *“¿Cómo quieres identificarte?”*
   - **Autentificarse con Google** *(1 toque)*
   - **Entrar como invitado** *(genera UUID `device_token` largo aleatorio en BD + cookie `HttpOnly` de larga duración + respaldo en `localStorage`)*.

2. **Vuelve a entrar y solo fue invitado (sin Google):**
   - Pantalla: *“¿Cómo quieres continuar?”*
   - **Autentificarse con Google** → **vincula/migra automáticamente todo lo hecho/tomado como invitado a esa cuenta de Google**. Si esa cuenta de Google ya tenía fotos propias (ej. desde otro teléfono), **se suman** sin borrar ninguna.
   - **Seguir como invitado** → conserva el mismo `device_token` y sigue viendo sus mismas fotos.

3. **Vuelve a entrar y YA está autenticado con Google:**
   - Pantalla: *“Continuar como [Nombre / correo de Google]”* o *“Entrar con otro”*.
   - Al elegir **“Entrar con otro”**, se cierra la sesión actual en ese navegador y **regresa al menú del paso 1** (*Google o Invitado*).
   - **Regla clave:** si pulsa *“Entrar con otro” → “Entrar como invitado”*, generar un **`device_token` NUEVO** (no reutilizar el de un invitado anterior) para no mezclar fotos en un teléfono compartido.

4. **Galería (“Todas” y “Mis fotos”):**
   - **Nunca** identificar por nombre; siempre por `participant_id` vinculado al `device_token` / cuenta Google (jamás exponer IDs numéricos secuenciales en la URL).
   - **Todas las fotos:** `WHERE event_id = X`
   - **Mis fotos:** `WHERE event_id = X AND participant_id = Y`
   - La cookie `HttpOnly` emitida por Laravel ayuda a mitigar la limpieza de `localStorage` a los 7 días en Safari (iOS).
   - Respetar el flag `register_enabled` del evento si el admin decide desactivar el registro.

### Pruebas de Google OAuth y aviso técnico en `vite.config.js`
- **Se puede probar en `localhost`** agregando al mismo OAuth Client ID (en Google Cloud Console):
  - `http://localhost:5173`
  - `https://localhost:5173`
  - `https://www.conceptodigital.net`
  - *(Agregar usuarios de prueba en la pantalla de consentimiento OAuth si está en modo Testing.)*
- **No se puede probar OAuth con IP local** (`192.168.x.x`); para pruebas reales en móvil usar `https://www.conceptodigital.net/invited/` (o un túnel temporal).
- **Ojo con `vite.config.js`:** actualmente envía:
  ```js
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  ```
  `COOP: same-origin` **bloquea el popup de Google Sign-In**. Para evitar choque con `@ffmpeg/ffmpeg`:
  - **Recomendado:** usar **`ux_mode: 'redirect'`** (también funciona mejor en móviles).
  - **Alternativa:** cambiar COOP a `same-origin-allow-popups` en rutas que no necesiten `SharedArrayBuffer` de FFmpeg.

---

## 5. Checklist al abrir `D:\cd_Systems\invited`

1. Copiar desde `/home/conceptodi/invited/` hacia `D:\cd_Systems\invited\`:
   - `deploy.bat`
   - `deploy.ps1`
   - `HANDOFF_SERVIDOR_Y_AUTH.md`
2. Abrir Antigravity en `D:\cd_Systems\invited` y pedirle leer `HANDOFF_SERVIDOR_Y_AUTH.md`.
3. Probar el script de despliegue en modo simulación: `deploy.bat -DryRun` (y opcional `deploy.bat -InitCommit` si tu local y servidor ya coinciden en código).
4. Atender primero:
   - Prefijo `/invited` en `fetch()`/URLs/fallbacks/backend de `/invited/photos/`.
   - Capturar el error HTTP real en F12 al pulsar Guardar en `/invited/events/1/config`.
   - Implementar el flujo de detección WebView + pantalla de identificación Google/Invitado.
