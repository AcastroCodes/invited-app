import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd());
    const devDomain = env.VITE_DEV_DOMAIN || 'localhost';
    const laravelPort = process.env.LARAVEL_PORT || env.LARAVEL_PORT || '8081';
    const vitePort = process.env.VITE_PORT || '5173';

    return {
        plugins: [
            laravel({
                input: ['resources/css/app.css', 'resources/js/app.jsx'],
                refresh: true,
            }),
            react(),
            tailwindcss(),
            basicSsl(),
        ],
        server: {
            host: '0.0.0.0',
            https: true,
            cors: true,
            strictPort: false,
            hmr: {
                host: 'localhost',
            },
            headers: {
                'Cross-Origin-Opener-Policy': 'same-origin',
                'Cross-Origin-Embedder-Policy': 'require-corp',
            },
            proxy: {
                '/api': `http://127.0.0.1:${laravelPort}`,
                '/sanctum': `http://127.0.0.1:${laravelPort}`,
                '/storage': `http://127.0.0.1:${laravelPort}`,
                '^/(?!(resources|node_modules|@vite|@react-refresh|vendor))': {
                    target: `http://127.0.0.1:${laravelPort}`,
                    changeOrigin: true,
                    xfwd: true,
                },
            },
        },
        optimizeDeps: {
            exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
        },
    };
});

