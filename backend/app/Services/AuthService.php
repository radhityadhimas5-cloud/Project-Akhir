<?php

namespace App\Services;

use App\Repositories\UserRepository;

class AuthService
{
    protected UserRepository $userRepository;

    public function __construct(UserRepository $userRepository)
    {
        $this->userRepository = $userRepository;
    }

    public function login(string $email, string $password): array
    {
        $user = $this->userRepository->findByEmail($email);

        if (!$user) {
            return [
                'success' => false,
                'message' => 'Email atau kata sandi tidak ditemukan.',
                'status' => 401,
            ];
        }

        if ($user['password'] !== $password && !password_verify($password, $user['password'])) {
            return [
                'success' => false,
                'message' => 'Kata sandi yang Anda masukkan salah.',
                'status' => 401,
            ];
        }

        if (isset($user['status']) && $user['status'] !== 'active') {
            return [
                'success' => false,
                'message' => 'Akun Anda sedang dinonaktifkan. Silakan hubungi Administrator.',
                'status' => 403,
            ];
        }

        // Generate temporary development token
        $payload = [
            'id' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role'],
            'name' => $user['name'],
            'timestamp' => time(),
        ];
        $token = 'dev_token_' . base64_encode(json_encode($payload));

        $safeUser = $user;
        unset($safeUser['password']);

        if (!empty($user['customer_id'])) {
            $customer = app(\App\Repositories\CustomerRepository::class)->find($user['customer_id']);
            if ($customer) {
                $safeUser['balance'] = intval($customer['balance'] ?? 0);
                $safeUser['points'] = intval($customer['points'] ?? 0);
            }
        }

        return [
            'success' => true,
            'message' => 'Login berhasil! Selamat datang kembali, ' . $user['name'],
            'data' => [
                'token' => $token,
                'user' => $safeUser,
            ],
            'status' => 200,
        ];
    }

    public function getUserFromToken(?string $token): ?array
    {
        if (!$token) {
            return null;
        }

        if (str_starts_with($token, 'Bearer ')) {
            $token = substr($token, 7);
        }

        if (!str_starts_with($token, 'dev_token_')) {
            return null;
        }

        $encoded = substr($token, 10);
        $json = base64_decode($encoded);
        $payload = json_decode($json, true);

        if (!$payload || !isset($payload['id'])) {
            return null;
        }

        $user = $this->userRepository->find($payload['id']);
        if (!$user || ($user['status'] ?? '') !== 'active') {
            return null;
        }

        unset($user['password']);

        if (!empty($user['customer_id'])) {
            $customer = app(\App\Repositories\CustomerRepository::class)->find($user['customer_id']);
            if ($customer) {
                $user['balance'] = intval($customer['balance'] ?? 0);
                $user['points'] = intval($customer['points'] ?? 0);
            }
        }

        return $user;
    }

    public function register(array $data): array
    {
        $name = trim($data['name'] ?? '');
        $email = strtolower(trim($data['email'] ?? ''));
        $password = trim($data['password'] ?? '');
        $role = $data['role'] ?? 'User';
        $phone = trim($data['phone'] ?? '');
        $address = trim($data['address'] ?? '');

        if (empty($name) || empty($email) || empty($password)) {
            return [
                'success' => false,
                'message' => 'Nama lengkap, email, dan kata sandi wajib diisi.',
                'status' => 422,
            ];
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return [
                'success' => false,
                'message' => 'Format email tidak valid.',
                'status' => 422,
            ];
        }

        if (strlen($password) < 6) {
            return [
                'success' => false,
                'message' => 'Kata sandi minimal 6 karakter.',
                'status' => 422,
            ];
        }

        $existing = $this->userRepository->findByEmail($email);
        if ($existing) {
            return [
                'success' => false,
                'message' => 'Email ini sudah terdaftar. Silakan gunakan email lain atau langsung masuk.',
                'status' => 422,
            ];
        }

        $customerId = null;
        if ($role === 'User' || $role === 'Customer') {
            try {
                $customerRepo = app(\App\Repositories\CustomerRepository::class);
                $newCust = $customerRepo->create([
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'address' => $address,
                    'type' => 'Individual',
                    'status' => 'active',
                    'balance' => 0,
                    'points' => 0,
                    'registration_date' => date('Y-m-d'),
                ]);
                $customerId = $newCust['id'] ?? null;
            } catch (\Throwable $e) {
                // If customer creation fails, continue user registration
            }
        }

        $userData = [
            'name' => $name,
            'email' => $email,
            'password' => password_hash($password, PASSWORD_BCRYPT),
            'role' => $role,
            'phone' => $phone,
            'address' => $address,
            'customer_id' => $customerId,
            'status' => 'active',
            'avatar' => 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        ];

        $newUser = $this->userRepository->create($userData);
        $safeUser = $newUser;
        unset($safeUser['password']);

        return [
            'success' => true,
            'message' => 'Pendaftaran akun berhasil! Silakan masuk dengan akun baru Anda.',
            'data' => $safeUser,
            'status' => 201,
        ];
    }

    public function getSupabaseStatus(): array
    {
        $supabase = app(\App\Services\SupabaseService::class);
        return $supabase->testConnection();
    }
}

