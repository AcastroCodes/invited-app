import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, exec } from 'node:child_process';
import readline from 'node:readline';

const isWin = process.platform === 'win32';

// Detecta la mejor IP local ignorando adaptadores virtuales
function getLocalIp() {
    const interfaces = os.networkInterfaces();
    let bestIp = '127.0.0.1';
    for (const name of Object.keys(interfaces)) {
        if (/vEthernet|VirtualBox|VMware|WSL|Loopback|Hyper-V|Default Switch/i.test(name)) {
            continue;
        }
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                if (iface.address.startsWith('192.168.')) {
                    return iface.address;
                }
                if (iface.address.startsWith('10.') && bestIp === '127.0.0.1') {
                    bestIp = iface.address;
                }
            }
        }
    }
    return bestIp;
}

// Comprueba exhaustivamente si un puerto TCP está ocupado (en IPv4, IPv6 o bind)
function isPortTaken(port) {
    return new Promise((resolve) => {
        const client4 = net.connect({ port, host: '127.0.0.1' })
            .on('connect', () => { client4.destroy(); resolve(true); })
            .on('error', () => {
                const client6 = net.connect({ port, host: '::1' })
                    .on('connect', () => { client6.destroy(); resolve(true); })
                    .on('error', () => {
                        const s = net.createServer();
                        s.unref();
                        s.once('error', () => resolve(true));
                        s.once('listening', () => s.close(() => resolve(false)));
                        s.listen(port, '0.0.0.0');
                    });
            });
    });
}

// Encuentra el primer puerto libre a partir de startPort
async function findFreePort(startPort, maxTries = 50) {
    for (let port = startPort; port < startPort + maxTries; port++) {
        const taken = await isPortTaken(port);
        if (!taken) return port;
    }
    return startPort;
}

// Resuelve el binario exacto de PHP (priorizando PHP 8.4 instalado en WAMP)
function getPhpBinary() {
    if (isWin) {
        const wampPhpDir = 'C:\\wamp64\\bin\\php';
        if (fs.existsSync(wampPhpDir)) {
            try {
                const entries = fs.readdirSync(wampPhpDir);
                // 1. Buscar versiones 8.4.x (ordenadas de mayor a menor)
                const php84Versions = entries
                    .filter((dir) => /^php8\.4/i.test(dir))
                    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

                for (const dir of php84Versions) {
                    const exePath = path.join(wampPhpDir, dir, 'php.exe');
                    if (fs.existsSync(exePath)) {
                        return exePath;
                    }
                }

                // 2. Si no hay 8.4.x, buscar versiones superiores (>= 8.5)
                const higherVersions = entries
                    .filter((dir) => /^php(8\.[5-9]|\d{2,})/i.test(dir))
                    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

                for (const dir of higherVersions) {
                    const exePath = path.join(wampPhpDir, dir, 'php.exe');
                    if (fs.existsSync(exePath)) {
                        return exePath;
                    }
                }
            } catch (_) {}
        }
    }
    return 'php';
}

// Finaliza un proceso y su árbol de subprocesos
function killProcess(proc) {
    if (!proc || !proc.pid) return;
    try {
        if (isWin) {
            exec(`taskkill /pid ${proc.pid} /T /F`, () => {});
        } else {
            proc.kill('SIGTERM');
        }
    } catch (_) {}
}

// Actualiza automáticamente el archivo .env con la IP, puertos y dominios requeridos
function updateEnv(ip, vitePort, laravelPort) {
    const envPath = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;

    let envContent = fs.readFileSync(envPath, 'utf-8');

    if (envContent.includes('APP_URL=')) {
        envContent = envContent.replace(/^APP_URL=.*/m, `APP_URL=https://localhost:${vitePort}`);
    } else {
        envContent += `\nAPP_URL=https://localhost:${vitePort}`;
    }

    if (envContent.includes('VITE_DEV_DOMAIN=')) {
        envContent = envContent.replace(/^VITE_DEV_DOMAIN=.*/m, `VITE_DEV_DOMAIN=${ip}`);
    } else {
        envContent += `\nVITE_DEV_DOMAIN=${ip}`;
    }

    const statefulDomains = `localhost,localhost:8000,localhost:5173,localhost:${vitePort},127.0.0.1,127.0.0.1:8000,127.0.0.1:5173,127.0.0.1:${vitePort},127.0.0.1:${laravelPort},${ip},${ip}:8000,${ip}:5173,${ip}:${vitePort},${ip}:${laravelPort}`;
    if (envContent.includes('SANCTUM_STATEFUL_DOMAINS=')) {
        envContent = envContent.replace(/^SANCTUM_STATEFUL_DOMAINS=.*/m, `SANCTUM_STATEFUL_DOMAINS="${statefulDomains}"`);
    } else {
        envContent += `\nSANCTUM_STATEFUL_DOMAINS="${statefulDomains}"`;
    }

    fs.writeFileSync(envPath, envContent, 'utf-8');
}

async function main() {
    const ip = getLocalIp();

    const defaultVitePort = 5173;
    const freeVitePort = await findFreePort(defaultVitePort);

    const defaultLaravelPort = 8081;
    const freeLaravelPort = await findFreePort(defaultLaravelPort);

    updateEnv(ip, freeVitePort, freeLaravelPort);

    const phpBinary = getPhpBinary();
    const viteBin = path.resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');

    console.clear();
    console.log('\x1b[36m%s\x1b[0m', '══════════════════════════════════════════════════════════════════');
    console.log('\x1b[1m\x1b[32m  🚀 INVITED - Servidor de Desarrollo Unificado (Laravel + React)\x1b[0m');
    console.log('\x1b[36m%s\x1b[0m', '══════════════════════════════════════════════════════════════════');
    console.log(`  \x1b[33m➜\x1b[0m  \x1b[1mFrontend Local (HTTPS):\x1b[0m  \x1b[32m\x1b[1mhttps://localhost:${freeVitePort}\x1b[0m ${freeVitePort !== defaultVitePort ? `\x1b[90m(Puerto ${defaultVitePort} ocupado por otro proyecto, asignado ${freeVitePort})\x1b[0m` : ''}`);
    console.log(`  \x1b[33m➜\x1b[0m  \x1b[1mFrontend Red (Móvil):\x1b[0m    \x1b[36mhttps://${ip}:${freeVitePort}\x1b[0m`);
    console.log(`  \x1b[33m➜\x1b[0m  \x1b[1mBackend API (Laravel):\x1b[0m   \x1b[35mhttp://127.0.0.1:${freeLaravelPort}\x1b[0m ${freeLaravelPort !== defaultLaravelPort ? `\x1b[90m(Puerto ${defaultLaravelPort} ocupado, asignado ${freeLaravelPort})\x1b[0m` : ''}`);
    console.log(`  \x1b[33m➜\x1b[0m  \x1b[1mAcceso / Login:\x1b[0m          \x1b[36mhttps://localhost:${freeVitePort}/login\x1b[0m`);
    console.log(`  \x1b[33m➜\x1b[0m  \x1b[1mDashboard:\x1b[0m               \x1b[36mhttps://localhost:${freeVitePort}/dashboard\x1b[0m`);
    console.log(`  \x1b[33m➜\x1b[0m  \x1b[1mConfigurador Eventos:\x1b[0m    \x1b[36mhttps://localhost:${freeVitePort}/events/1/config\x1b[0m`);
    console.log('\x1b[90m  Presiona Ctrl+C para detener ambos servidores simultáneamente.\x1b[0m');
    console.log('\x1b[36m%s\x1b[0m\n', '══════════════════════════════════════════════════════════════════');

    // 1. Iniciar PHP Artisan Serve
    const phpEnv = { ...process.env, PORT: `${freeLaravelPort}`, FORCE_COLOR: '1' };
    delete phpEnv.PHP_CLI_SERVER_WORKERS;

    const phpProc = spawn(phpBinary, ['artisan', 'serve', '--host=0.0.0.0', `--port=${freeLaravelPort}`], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: phpEnv,
    });

    const prefixPhp = '\x1b[36m[laravel]\x1b[0m ';
    const phpRlOut = readline.createInterface({ input: phpProc.stdout });
    phpRlOut.on('line', (line) => {
        if (!line.trim()) return;
        if (line.includes('Server running on')) {
            console.log(`${prefixPhp}\x1b[32mServidor API listo en http://127.0.0.1:${freeLaravelPort}\x1b[0m`);
        } else if (!line.includes('Press Ctrl+C')) {
            console.log(`${prefixPhp}${line}`);
        }
    });

    const phpRlErr = readline.createInterface({ input: phpProc.stderr });
    phpRlErr.on('line', (line) => {
        if (!line.trim()) return;
        if (!line.includes('xdebug.log')) {
            console.error(`${prefixPhp}\x1b[31m${line}\x1b[0m`);
        }
    });

    // 2. Iniciar Vite con el puerto libre detectado
    const viteProc = spawn(process.execPath, [viteBin, '--port', `${freeVitePort}`], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, VITE_PORT: `${freeVitePort}`, LARAVEL_PORT: `${freeLaravelPort}`, FORCE_COLOR: '1' },
    });

    const prefixVite = '\x1b[35m[vite]\x1b[0m ';
    const viteRlOut = readline.createInterface({ input: viteProc.stdout });
    viteRlOut.on('line', (line) => {
        if (!line.trim()) return;
        console.log(`${prefixVite}${line}`);
    });

    const viteRlErr = readline.createInterface({ input: viteProc.stderr });
    viteRlErr.on('line', (line) => {
        if (!line.trim()) return;
        console.error(`${prefixVite}\x1b[31m${line}\x1b[0m`);
    });

    // Limpieza de procesos y archivo public/hot al presionar Ctrl+C
    let isExiting = false;
    const cleanup = () => {
        if (isExiting) return;
        isExiting = true;
        console.log('\n\x1b[33mCerrando servidores de Laravel y Vite...\x1b[0m');

        killProcess(phpProc);
        killProcess(viteProc);

        const hotFile = path.resolve(process.cwd(), 'public', 'hot');
        if (fs.existsSync(hotFile)) {
            try {
                fs.unlinkSync(hotFile);
            } catch (_) {}
        }

        setTimeout(() => process.exit(0), 400);
    };

    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('exit', cleanup);

    phpProc.on('close', (code) => {
        if (!isExiting && code !== 0 && code !== null) {
            console.log(`${prefixPhp}\x1b[31mEl servidor de PHP terminó con código ${code}\x1b[0m`);
        }
    });

    viteProc.on('close', (code) => {
        if (!isExiting && code !== 0 && code !== null) {
            console.log(`${prefixVite}\x1b[31mVite terminó con código ${code}\x1b[0m`);
        }
    });
}

main().catch((err) => {
    console.error('Error al inicializar el servidor de desarrollo:', err);
    process.exit(1);
});
