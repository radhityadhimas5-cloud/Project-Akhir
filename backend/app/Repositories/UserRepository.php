<?php

namespace App\Repositories;

use App\Services\SupabaseService;

class UserRepository extends BaseTemporaryRepository
{
    protected string $collectionKey = 'users';
    protected string $idPrefix = 'USR';
    protected SupabaseService $supabaseService;

    public function __construct(?SupabaseService $supabaseService = null)
    {
        $this->supabaseService = $supabaseService ?? app(SupabaseService::class);
    }

    public function findByEmail(string $email): ?array
    {
        $cleanEmail = strtolower(trim($email));

        // 1. If Supabase configured, check Supabase first
        if ($this->supabaseService->isConfigured()) {
            $user = $this->supabaseService->findBy('users', 'email', $cleanEmail);
            if ($user) {
                return $user;
            }
        }

        // 2. Fallback to local store
        $users = parent::all();
        foreach ($users as $user) {
            if (isset($user['email']) && strtolower(trim($user['email'])) === $cleanEmail) {
                return $user;
            }
        }
        return null;
    }

    public function find(string $id): ?array
    {
        if ($this->supabaseService->isConfigured()) {
            $user = $this->supabaseService->find('users', $id);
            if ($user) {
                return $user;
            }
        }

        // Direct fallback to local store (avoid parent::find calling overridden $this->all())
        foreach (parent::all() as $user) {
            if (isset($user['id']) && $user['id'] === $id) {
                return $user;
            }
        }
        return null;
    }

    public function all(array $filters = []): array
    {
        $localUsers = parent::all($filters);

        if ($this->supabaseService->isConfigured()) {
            $supaUsers = $this->supabaseService->get('users', ['select' => '*']);
            if (!empty($supaUsers)) {
                $merged = [];
                foreach ($localUsers as $lu) {
                    if (isset($lu['id'])) {
                        $merged[$lu['id']] = $lu;
                    }
                }
                foreach ($supaUsers as $su) {
                    if (isset($su['id'])) {
                        $merged[$su['id']] = $su;
                    }
                }
                return array_values($merged);
            }
        }

        return $localUsers;
    }

    public function create(array $data): array
    {
        $localUser = parent::create($data);

        if ($this->supabaseService->isConfigured()) {
            $supabaseUser = $this->supabaseService->insert('users', $localUser);
            if ($supabaseUser) {
                return $supabaseUser;
            }
        }

        return $localUser;
    }

    public function update(string $id, array $data): ?array
    {
        $localUser = parent::update($id, $data);

        if ($this->supabaseService->isConfigured()) {
            $this->supabaseService->update('users', $id, $data);
        }

        return $localUser;
    }

    public function delete(string $id): bool
    {
        $res = parent::delete($id);
        if ($this->supabaseService->isConfigured()) {
            $this->supabaseService->delete('users', $id);
        }
        return $res;
    }

    public function getInitialData(): array
    {
        return [
            [
                'id' => 'USR-001',
                'name' => 'Radhitya Dhimas Ardyansyah',
                'email' => 'admin@sampahpay.com',
                'password' => 'password123',
                'role' => 'Administrator',
                'status' => 'active',
                'avatar' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                'phone' => '+62 812-3456-7890',
                'created_at' => '2026-01-01T08:00:00Z',
                'updated_at' => '2026-01-01T08:00:00Z',
            ],
            [
                'id' => 'USR-002',
                'name' => 'Imania Ambarwati',
                'email' => 'staff@sampahpay.com',
                'password' => 'password123',
                'role' => 'Staff',
                'status' => 'active',
                'avatar' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
                'phone' => '+62 813-9876-5432',
                'created_at' => '2026-01-15T09:30:00Z',
                'updated_at' => '2026-01-15T09:30:00Z',
            ],
            [
                'id' => 'USR-003',
                'name' => 'Rebyo Bintara Valensa',
                'email' => 'bendahara@sampahpay.com',
                'password' => 'password123',
                'role' => 'Bendahara',
                'status' => 'active',
                'avatar' => 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
                'phone' => '+62 813-2233-4455',
                'created_at' => '2026-01-15T10:00:00Z',
                'updated_at' => '2026-01-15T10:00:00Z',
            ],
            [
                'id' => 'USR-004',
                'name' => 'Ahmad Fauzi',
                'email' => 'user@sampahpay.com',
                'customer_id' => 'CUST-001',
                'password' => 'password123',
                'role' => 'User',
                'status' => 'active',
                'avatar' => 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
                'phone' => '0812-3456-7890',
                'created_at' => '2026-01-15T09:00:00Z',
                'updated_at' => '2026-01-15T09:00:00Z',
            ],
            [
                'id' => 'USR-005',
                'name' => 'Dewi Sartika',
                'email' => 'dewi.sartika@yahoo.com',
                'customer_id' => 'CUST-002',
                'password' => 'password123',
                'role' => 'User',
                'status' => 'active',
                'avatar' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
                'phone' => '0819-8765-4321',
                'created_at' => '2026-01-20T10:15:00Z',
                'updated_at' => '2026-01-20T10:15:00Z',
            ],
        ];
    }
}
