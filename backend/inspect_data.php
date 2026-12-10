<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$store = json_decode(file_get_contents(__DIR__ . '/storage/app/temporary_store.json'), true);
echo "=== temporary_store.json keys & counts ===\n";
foreach ($store as $k => $v) {
    echo "  {$k}: " . (is_array($v) ? count($v) : gettype($v)) . "\n";
}

$supa = $app->make(App\Services\SupabaseService::class);
if ($supa->isConfigured()) {
    echo "\n=== Supabase customers ===\n";
    print_r($supa->get('customers', ['select' => 'id,name,email,balance,points']));
}
