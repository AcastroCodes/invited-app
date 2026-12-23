<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class RawayanaController extends Controller
{
    public function funciones(Request $request)
    {
        $idsParam = $request->query('ids', '3274,3286,3287,3292');
        $ids = array_values(array_filter(array_map('trim', explode(',', $idsParam)), fn ($v) => ctype_digit($v)));

        $results = [];
        foreach ($ids as $id) {
            try {
                $response = Http::timeout(8)
                    ->withoutVerifying()
                    ->withHeaders([
                        'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                        'Accept' => 'application/json, text/plain, */*',
                        'Referer' => 'https://ticketsve.ticketmundo.com.ve/',
                        'Origin' => 'https://ticketsve.ticketmundo.com.ve',
                    ])
                    ->get("https://api.ticketmundo.com/api/FuncionSkin/{$id}/es");

                if ($response->successful()) {
                    $results[] = [
                        'id' => $id,
                        'ok' => true,
                        'data' => $response->json(),
                    ];
                } else {
                    $results[] = [
                        'id' => $id,
                        'ok' => false,
                        'status' => $response->status(),
                        'error' => 'HTTP ' . $response->status(),
                    ];
                }
            } catch (\Throwable $e) {
                $results[] = [
                    'id' => $id,
                    'ok' => false,
                    'error' => $e->getMessage(),
                ];
            }
        }

        return response()->json(['results' => $results]);
    }

    public function discover(Request $request)
    {
        $from = max(1, (int) $request->query('from', 3270));
        $to = min($from + 60, (int) $request->query('to', 3315));
        $ids = range($from, $to);

        $responses = Http::pool(function ($pool) use ($ids) {
            foreach ($ids as $id) {
                $pool->as((string) $id)
                    ->timeout(6)
                    ->withoutVerifying()
                    ->withHeaders([
                        'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                        'Accept' => 'application/json, text/plain, */*',
                        'Referer' => 'https://ticketsve.ticketmundo.com.ve/',
                        'Origin' => 'https://ticketsve.ticketmundo.com.ve',
                    ])
                    ->get("https://api.ticketmundo.com/api/FuncionSkin/{$id}/es");
            }
        });

        $results = [];
        foreach ($ids as $id) {
            $res = $responses[(string) $id] ?? null;
            if ($res instanceof \Illuminate\Http\Client\Response && $res->successful()) {
                $json = $res->json();
                $funciones = $json['Funciones'] ?? [];
                $nombre = strtolower((string) ($funciones[0]['EventoNombre'] ?? ''));
                if (str_contains($nombre, 'after') || str_contains($nombre, 'rawayana')) {
                    $results[] = [
                        'id' => (string) $id,
                        'ok' => true,
                        'data' => $json,
                    ];
                }
            }
        }

        return response()->json(['results' => $results]);
    }

    public function mapa(string $id)
    {
        if (!ctype_digit($id)) {
            return response()->json(['error' => 'ID inválido'], 400);
        }

        try {
            $response = Http::timeout(8)
                ->withoutVerifying()
                ->get("https://cdn.ticketmundo.live/ztest-mapa/{$id}.xml");

            if ($response->successful()) {
                return response($response->body(), 200)
                    ->header('Content-Type', 'text/plain; charset=utf-8');
            }

            return response()->json(['error' => 'HTTP ' . $response->status()], $response->status());
        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function reservas(string $funcionId)
    {
        if (!ctype_digit($funcionId)) {
            return response()->json(['error' => 'ID inválido'], 400);
        }

        try {
            $dt = now()->format('Y-m-d H:i:s');
            $response = Http::timeout(8)
                ->withoutVerifying()
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                    'Accept' => 'application/json, text/plain, */*',
                    'Referer' => 'https://ticketsve.ticketmundo.com.ve/',
                ])
                ->get('https://rsv-api-1.ticketmundo.live/api/reservas', [
                    'function_id' => $funcionId,
                    'user_id' => 0,
                    'datetime' => $dt,
                ]);

            if ($response->successful()) {
                return response()->json(['ok' => true, 'data' => $response->json()]);
            }

            return response()->json(['ok' => false, 'status' => $response->status()], $response->status());
        } catch (\Throwable $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
        }
    }
}
