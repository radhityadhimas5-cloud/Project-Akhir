<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SupabaseService
{
    protected ?string $url;
    protected ?string $key;

    public function __construct()
    {
        $rawUrl = config('services.supabase.url') ?: env('SUPABASE_URL');
        $rawKey = config('services.supabase.key') ?: env('SUPABASE_KEY');

        $cleanUrl = !empty($rawUrl) ? rtrim(trim($rawUrl), '/') : null;
        if ($cleanUrl) {
            $cleanUrl = preg_replace('#/rest/v1$#i', '', $cleanUrl);
        }

        $this->url = $cleanUrl;
        $this->key = !empty($rawKey) ? trim($rawKey) : null;
    }

    /**
     * Check if Supabase credentials are configured in .env
     */
    public function isConfigured(): bool
    {
        return !empty($this->url) && !empty($this->key);
    }

    public function getUrl(): ?string
    {
        return $this->url;
    }

    /**
     * Common headers for Supabase PostgREST requests
     */
    protected function headers(): array
    {
        return [
            'apikey' => $this->key,
            'Authorization' => 'Bearer ' . $this->key,
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
            'Prefer' => 'return=representation',
        ];
    }

    /**
     * Test Supabase connection and check table readiness
     */
    public function testConnection(): array
    {
        if (!$this->isConfigured()) {
            return [
                'success' => false,
                'configured' => false,
                'connected' => false,
                'message' => 'Supabase belum dikonfigurasi. Silakan isi SUPABASE_URL dan SUPABASE_KEY pada file .env.',
            ];
        }

        try {
            $endpoint = "{$this->url}/rest/v1/users?select=id&limit=1";
            $response = Http::withHeaders($this->headers())
                ->timeout(5)
                ->get($endpoint);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'configured' => true,
                    'connected' => true,
                    'table_ready' => true,
                    'url' => $this->url,
                    'message' => 'Koneksi ke database Supabase berhasil dan tabel "users" siap digunakan.',
                ];
            }

            if ($response->status() === 404 || str_contains($response->body(), 'relation "public.users" does not exist')) {
                return [
                    'success' => true,
                    'configured' => true,
                    'connected' => true,
                    'table_ready' => false,
                    'url' => $this->url,
                    'message' => 'Terhubung ke Supabase, namun tabel "users" belum dibuat. Silakan jalankan script SQL migrasi.',
                ];
            }

            return [
                'success' => false,
                'configured' => true,
                'connected' => false,
                'status' => $response->status(),
                'error' => $response->body(),
                'message' => 'Koneksi ke Supabase gagal: ' . $response->reason(),
            ];
        } catch (\Throwable $e) {
            Log::warning('Supabase connection test failed: ' . $e->getMessage());
            return [
                'success' => false,
                'configured' => true,
                'connected' => false,
                'message' => 'Gagal menghubungi server Supabase: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Query rows from a table
     */
    public function get(string $table, array $params = []): array
    {
        if (!$this->isConfigured()) {
            return [];
        }

        try {
            $endpoint = "{$this->url}/rest/v1/{$table}";
            $response = Http::withHeaders($this->headers())
                ->timeout(6)
                ->get($endpoint, $params);

            if ($response->successful()) {
                return $response->json() ?? [];
            }

            Log::warning("Supabase GET {$table} returned {$response->status()}: " . $response->body());
            return [];
        } catch (\Throwable $e) {
            Log::error("Supabase GET {$table} error: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Find a single record by column
     */
    public function findBy(string $table, string $column, string $value): ?array
    {
        if (!$this->isConfigured()) {
            return null;
        }

        try {
            $endpoint = "{$this->url}/rest/v1/{$table}?{$column}=eq." . urlencode($value) . "&select=*&limit=1";
            $response = Http::withHeaders($this->headers())
                ->timeout(6)
                ->get($endpoint);

            if ($response->successful()) {
                $rows = $response->json();
                if (is_array($rows) && count($rows) > 0) {
                    return $rows[0];
                }
            }

            return null;
        } catch (\Throwable $e) {
            Log::error("Supabase findBy {$table}.{$column} error: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Find a record by primary key 'id'
     */
    public function find(string $table, string $id): ?array
    {
        return $this->findBy($table, 'id', $id);
    }

    /**
     * Insert a record into a table
     */
    public function insert(string $table, array $data): ?array
    {
        if (!$this->isConfigured()) {
            return null;
        }

        try {
            $endpoint = "{$this->url}/rest/v1/{$table}";
            $response = Http::withHeaders($this->headers())
                ->timeout(8)
                ->post($endpoint, $data);

            if ($response->successful()) {
                $inserted = $response->json();
                if (is_array($inserted) && count($inserted) > 0) {
                    return $inserted[0];
                }
                return $data;
            }

            Log::error("Supabase insert {$table} error {$response->status()}: " . $response->body());
            return null;
        } catch (\Throwable $e) {
            Log::error("Supabase insert {$table} exception: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Update a record in a table by id
     */
    public function update(string $table, string $id, array $data): ?array
    {
        if (!$this->isConfigured()) {
            return null;
        }

        try {
            $endpoint = "{$this->url}/rest/v1/{$table}?id=eq." . urlencode($id);
            $response = Http::withHeaders($this->headers())
                ->timeout(8)
                ->patch($endpoint, $data);

            if ($response->successful()) {
                $updated = $response->json();
                if (is_array($updated) && count($updated) > 0) {
                    return $updated[0];
                }
                return array_merge(['id' => $id], $data);
            }

            Log::error("Supabase update {$table} error {$response->status()}: " . $response->body());
            return null;
        } catch (\Throwable $e) {
            Log::error("Supabase update {$table} exception: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Delete a record in a table by id
     */
    public function delete(string $table, string $id): bool
    {
        if (!$this->isConfigured()) {
            return false;
        }

        try {
            $endpoint = "{$this->url}/rest/v1/{$table}?id=eq." . urlencode($id);
            $response = Http::withHeaders($this->headers())
                ->timeout(6)
                ->delete($endpoint);

            return $response->successful();
        } catch (\Throwable $e) {
            Log::error("Supabase delete {$table} exception: " . $e->getMessage());
            return false;
        }
    }
}

