<#
.SYNOPSIS
    Compila el frontend (Vite) y sube solo los archivos modificados al servidor cPanel.
    Protege automaticamente los archivos exclusivos del servidor (.env, public/.htaccess, storage, etc.).

.PARAMETER SkipBuild
    Omite `npm run build` y sube solo los archivos modificados (o el public/build existente si usas -IncludeBuild).

.PARAMETER BuildOnly
    Solo compila y sube `public/build/` (no sube otros archivos).

.PARAMETER DryRun
    Muestra exactamente que archivos se subirian sin enviar nada al servidor.

.PARAMETER ClearCache
    Fuerza `php artisan optimize:clear` en el servidor al terminar.

.PARAMETER InitCommit
    Marca el commit actual (HEAD) como ya sincronizado con el servidor sin subir nada.
    Util la primera vez que usas este script en D:\cd_Systems\invited.

.PARAMETER Yes
    No pide confirmacion interactiva antes de subir.
#>
[CmdletBinding()]
param(
    [string]$ServerUser = "conceptodi",
    [string]$ServerHost = "conceptodigital.net",
    [int]$ServerPort    = 22,
    [string]$RemoteDir  = "/home/conceptodi/invited",
    [string]$RemotePhp  = "/usr/local/bin/php",
    [switch]$SkipBuild,
    [switch]$BuildOnly,
    [switch]$IncludeBuild,
    [switch]$DryRun,
    [switch]$ClearCache,
    [switch]$InitCommit,
    [switch]$Yes
)

$ErrorActionPreference = "Stop"

# --- Configuracion de archivos/carpetas protegidos (NO se suben ni sobrescriben en servidor) ---
$ProtectedPatterns = @(
    '^\.env$',
    '^\.env\.(?!example$).+$',
    '^public/\.htaccess$',
    '^public/storage(/|$)',
    '^public/build(/|$)',
    '^public/hot$',
    '^storage(/|$)',
    '^vendor(/|$)',
    '^node_modules(/|$)',
    '^\.git(/|$)',
    '^composer\.phar$',
    '^error_log$',
    '\.sql$',
    '^(deploy\.(ps1|bat)|copiar_nuevos\.bat|modificados\.bat|respaldo\.bat)$',
    '^\.deploy_.*$'
)

function Test-IsProtected {
    param([string]$RelPath)
    foreach ($pattern in $ProtectedPatterns) {
        if ($RelPath -match $pattern) {
            return $true
        }
    }
    return $false
}

function Fail {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
    exit 1
}

# 1. Verificar que estamos en la raiz del proyecto
$ProjectRoot = (Get-Location).Path
if (-not (Test-Path (Join-Path $ProjectRoot "package.json")) -or -not (Test-Path (Join-Path $ProjectRoot "artisan"))) {
    Fail "Ejecuta este script desde la raiz del proyecto (por ejemplo D:\cd_Systems\invited)."
}

# Verificar herramientas requeridas en Windows
foreach ($cmd in @("git", "tar.exe", "ssh.exe", "scp.exe")) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Fail "No se encontro '$cmd' en PATH. En Windows 10/11 habilita OpenSSH Client."
    }
}

$StateFile = Join-Path $ProjectRoot ".git\last_deploy_commit"
$HasGit = Test-Path (Join-Path $ProjectRoot ".git")

if ($InitCommit) {
    if (-not $HasGit) { Fail "No existe repositorio Git (.git) en esta carpeta." }
    $head = (& git rev-parse HEAD 2>$null).Trim()
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($head)) {
        Fail "No se pudo obtener el commit HEAD actual."
    }
    [System.IO.File]::WriteAllText($StateFile, $head, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "[OK] Commit base de despliegue guardado: $head" -ForegroundColor Green
    Write-Host "A partir de ahora solo se subiran archivos nuevos o modificados respecto a ese punto." -ForegroundColor Gray
    exit 0
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  DEPLOY INVITED -> ${ServerUser}@${ServerHost}:${RemoteDir}" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# 2. Compilar frontend (Vite)
$ShouldUploadBuild = (-not $SkipBuild) -or $BuildOnly -or $IncludeBuild
if (-not $SkipBuild) {
    Write-Host "[1/4] Compilando frontend (npm run build)..." -ForegroundColor Yellow
    if ($DryRun) {
        Write-Host "  (DryRun) Omitiendo ejecucion real de npm run build." -ForegroundColor DarkGray
    } else {
        & npm run build
        if ($LASTEXITCODE -ne 0) {
            Fail "La compilacion de Vite (npm run build) fallo. No se subio nada al servidor."
        }
    }
} else {
    Write-Host "[1/4] Compilacion omitida (-SkipBuild)." -ForegroundColor DarkGray
}

# 3. Detectar archivos modificados/nuevos
Write-Host ""
Write-Host "[2/4] Detectando archivos modificados..." -ForegroundColor Yellow

$CandidateSet = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::Ordinal)
$DeletedSet   = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::Ordinal)

if (-not $BuildOnly) {
    if (-not $HasGit) {
        Fail "No se encontro carpeta .git. Inicializa Git o usa -BuildOnly."
    }

    # A) Archivos modificados o nuevos sin commitear
    $uncommitted = & git -c core.quotepath=false ls-files -m -o --exclude-standard 2>$null
    if ($LASTEXITCODE -eq 0 -and $uncommitted) {
        foreach ($line in $uncommitted) {
            $norm = ($line -replace '\\', '/').Trim()
            if ($norm) { [void]$CandidateSet.Add($norm) }
        }
    }

    # A2) Archivos eliminados sin commitear (solo advertencia)
    $deletedUncommitted = & git -c core.quotepath=false ls-files -d 2>$null
    if ($LASTEXITCODE -eq 0 -and $deletedUncommitted) {
        foreach ($line in $deletedUncommitted) {
            $norm = ($line -replace '\\', '/').Trim()
            if ($norm) { [void]$DeletedSet.Add($norm) }
        }
    }

    # B) Archivos commiteados desde el ultimo deploy (por si corriste "guarda el proyecto" antes)
    if (Test-Path $StateFile) {
        $lastCommit = ([System.IO.File]::ReadAllText($StateFile)).Trim()
        if ($lastCommit) {
            & git cat-file -e "${lastCommit}^{commit}" 2>$null
            if ($LASTEXITCODE -eq 0) {
                $committedDiff = & git -c core.quotepath=false diff --name-only --diff-filter=ACMRT $lastCommit HEAD 2>$null
                if ($LASTEXITCODE -eq 0 -and $committedDiff) {
                    foreach ($line in $committedDiff) {
                        $norm = ($line -replace '\\', '/').Trim()
                        if ($norm) { [void]$CandidateSet.Add($norm) }
                    }
                }
                $committedDel = & git -c core.quotepath=false diff --name-only --diff-filter=D $lastCommit HEAD 2>$null
                if ($LASTEXITCODE -eq 0 -and $committedDel) {
                    foreach ($line in $committedDel) {
                        $norm = ($line -replace '\\', '/').Trim()
                        if ($norm) { [void]$DeletedSet.Add($norm) }
                    }
                }
            } else {
                Write-Host "  [AVISO] El commit previo ($lastCommit) ya no existe; usando solo cambios sin commitear." -ForegroundColor DarkYellow
            }
        }
    } else {
        Write-Host "  [INFO] No existe .git/last_deploy_commit (primera ejecucion)." -ForegroundColor DarkCyan
        Write-Host "         Se detectaran cambios sin commitear + public/build." -ForegroundColor DarkCyan
        Write-Host "         Tip: ejecuta 'deploy.bat -InitCommit' una vez si tu local y servidor ya estan iguales." -ForegroundColor DarkGray
    }
}

$FilesToUpload = New-Object 'System.Collections.Generic.List[string]'
$SkippedProtected = New-Object 'System.Collections.Generic.List[string]'

foreach ($rel in ($CandidateSet | Sort-Object)) {
    if (Test-IsProtected -RelPath $rel) {
        if ($rel -notmatch '^public/build(/|$)') {
            $SkippedProtected.Add($rel)
        }
        continue
    }
    $full = Join-Path $ProjectRoot ($rel -replace '/', '\')
    if (Test-Path -LiteralPath $full -PathType Leaf) {
        $FilesToUpload.Add($rel)
    }
}

# Verificar public/build si corresponde
$BuildDir = Join-Path $ProjectRoot "public\build"
$HasBuildDir = Test-Path -LiteralPath $BuildDir -PathType Container
if ($ShouldUploadBuild -and -not $HasBuildDir -and -not $DryRun) {
    Fail "No existe public/build/. Ejecuta sin -SkipBuild o verifica Vite."
}

# Mostrar resumen
if ($FilesToUpload.Count -gt 0) {
    Write-Host "  Archivos de codigo a subir ($($FilesToUpload.Count)):" -ForegroundColor Green
    foreach ($f in $FilesToUpload) {
        Write-Host "    + $f" -ForegroundColor Gray
    }
} else {
    Write-Host "  No hay archivos de codigo modificados fuera de public/build." -ForegroundColor Gray
}

if ($ShouldUploadBuild) {
    Write-Host "  Bundle frontend a subir (reemplazo limpio):" -ForegroundColor Green
    Write-Host "    + public/build/" -ForegroundColor Gray
}

if ($SkippedProtected.Count -gt 0) {
    Write-Host "  Protegidos (NO se subiran):" -ForegroundColor DarkYellow
    foreach ($f in $SkippedProtected) {
        Write-Host "    x $f" -ForegroundColor DarkYellow
    }
}

if ($DeletedSet.Count -gt 0) {
    $warnDel = @($DeletedSet | Where-Object { -not (Test-IsProtected -RelPath $_) } | Sort-Object)
    if ($warnDel.Count -gt 0) {
        Write-Host "  [AVISO] Archivos eliminados localmente (NO se borran automaticamente en servidor):" -ForegroundColor Magenta
        foreach ($f in $warnDel) {
            Write-Host "    - $f" -ForegroundColor Magenta
        }
    }
}

if ($FilesToUpload.Count -eq 0 -and -not $ShouldUploadBuild) {
    Write-Host ""
    Write-Host "[OK] Nada para subir." -ForegroundColor Green
    exit 0
}

# Detectar si hace falta limpiar cache de Laravel y/o avisar sobre composer.lock
$NeedCacheClear = [bool]$ClearCache
$ComposerChanged = $false
foreach ($f in $FilesToUpload) {
    if ($f -match '^(app|config|routes|bootstrap|resources/views)/' -or $f -eq 'composer.lock') {
        $NeedCacheClear = $true
    }
    if ($f -eq 'composer.lock') {
        $ComposerChanged = $true
    }
}

if ($ComposerChanged) {
    Write-Host ""
    Write-Host "  [AVISO] Cambio 'composer.lock'. Si agregaste paquetes PHP, ejecuta en el servidor:" -ForegroundColor Yellow
    Write-Host "          cd $RemoteDir && $RemotePhp composer.phar install --no-dev" -ForegroundColor Yellow
}

if ($DryRun) {
    Write-Host ""
    Write-Host "[DRY-RUN] Simulacion completada. No se subio nada." -ForegroundColor Cyan
    if ($NeedCacheClear) {
        Write-Host "          En ejecucion real se correria: $RemotePhp artisan optimize:clear" -ForegroundColor DarkGray
    }
    exit 0
}

if (-not $Yes) {
    Write-Host ""
    $confirm = Read-Host "Continuar y subir al servidor? (S/N)"
    if ($confirm -notmatch '^[sSyY]') {
        Write-Host "Operacion cancelada." -ForegroundColor Yellow
        exit 0
    }
}

# 4. Empaquetar en archivos temporales y subir
Write-Host ""
Write-Host "[3/4] Empaquetando y subiendo por SSH/SCP..." -ForegroundColor Yellow

$Stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$TempDir = Join-Path ([System.IO.Path]::GetTempPath()) "invited_deploy_$Stamp"
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

$CodeTarName  = "invited_code_$Stamp.tar.gz"
$BuildTarName = "invited_build_$Stamp.tar.gz"
$LocalTars = New-Object 'System.Collections.Generic.List[string]'

try {
    $HasCodeTar = $false
    $HasBuildTar = $false

    if ($FilesToUpload.Count -gt 0) {
        $ListFile = Join-Path $TempDir "files.txt"
        $CodeTarPath = Join-Path $TempDir $CodeTarName
        # UTF-8 sin BOM para que bsdtar en Windows lea bien el primer archivo
        [System.IO.File]::WriteAllLines($ListFile, $FilesToUpload, (New-Object System.Text.UTF8Encoding($false)))
        & tar.exe -czf $CodeTarPath -T $ListFile
        if ($LASTEXITCODE -ne 0) { Fail "Error empaquetando archivos de codigo." }
        $LocalTars.Add($CodeTarPath)
        $HasCodeTar = $true
    }

    if ($ShouldUploadBuild -and $HasBuildDir) {
        $BuildTarPath = Join-Path $TempDir $BuildTarName
        & tar.exe -czf $BuildTarPath -C $BuildDir .
        if ($LASTEXITCODE -ne 0) { Fail "Error empaquetando public/build." }
        $LocalTars.Add($BuildTarPath)
        $HasBuildTar = $true
    }

    $RemoteTarget = "${ServerUser}@${ServerHost}"
    $ScpArgs = @("-P", "$ServerPort") + $LocalTars.ToArray() + @("${RemoteTarget}:/tmp/")
    & scp.exe @ScpArgs
    if ($LASTEXITCODE -ne 0) { Fail "Error subiendo archivos por SCP." }

    Write-Host ""
    Write-Host "[4/4] Aplicando cambios en el servidor..." -ForegroundColor Yellow

    $CodeFlag  = if ($HasCodeTar)  { "1" } else { "0" }
    $BuildFlag = if ($HasBuildTar) { "1" } else { "0" }
    $CacheFlag = if ($NeedCacheClear) { "1" } else { "0" }

    $RemoteScript = @"
set -e
cd '$RemoteDir'
if [ "$CodeFlag" = "1" ]; then
    tar -xzf '/tmp/$CodeTarName' -C .
    rm -f '/tmp/$CodeTarName'
fi
if [ "$BuildFlag" = "1" ]; then
    rm -rf public/build_new public/build_old
    mkdir -p public/build_new
    tar -xzf '/tmp/$BuildTarName' -C public/build_new
    chmod -R 755 public/build_new
    if [ -d public/build ]; then mv public/build public/build_old; fi
    mv public/build_new public/build
    rm -rf public/build_old
    rm -f '/tmp/$BuildTarName'
fi
if [ "$CacheFlag" = "1" ]; then
    '$RemotePhp' artisan optimize:clear
fi
echo "DEPLOY_OK"
"@
    # Normalizar saltos de linea a LF para bash remoto
    $RemoteScript = $RemoteScript -replace "`r`n", "`n"

    $RemoteScript | & ssh.exe -p $ServerPort $RemoteTarget "tr -d '\r' | bash -s"
    if ($LASTEXITCODE -ne 0) {
        Fail "Error aplicando los cambios en el servidor."
    }

    # Guardar ultimo commit desplegado (solo si no fue -BuildOnly)
    if (-not $BuildOnly -and $HasGit) {
        $head = (& git rev-parse HEAD 2>$null).Trim()
        if ($LASTEXITCODE -eq 0 -and $head) {
            [System.IO.File]::WriteAllText($StateFile, $head, (New-Object System.Text.UTF8Encoding($false)))
        }
    }

    Write-Host ""
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "  [EXITO] Deploy completado en $RemoteDir" -ForegroundColor Green
    Write-Host "  Archivos protegidos (.env, .htaccess, storage) intactos." -ForegroundColor Green
    Write-Host "  Recuerda: Git/GitHub NO se modifico (usa 'guarda el proyecto')." -ForegroundColor Gray
    Write-Host "==========================================================" -ForegroundColor Green
}
finally {
    if (Test-Path $TempDir) {
        Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
