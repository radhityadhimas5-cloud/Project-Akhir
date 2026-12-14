-- ====================================================================
-- SampahPay Database Schema Migration for Supabase
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor)
-- ====================================================================

-- 1. Create table 'users' (Autentikasi Akun & Akses Peran)
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'User', -- 'Administrator', 'Staff', 'Bendahara', 'User'
    phone TEXT,
    address TEXT,
    avatar TEXT,
    status TEXT NOT NULL DEFAULT 'active', -- 'active', 'inactive'
    customer_id TEXT,
    balance NUMERIC DEFAULT 0,
    points NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS) & Add Permissions
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow read, insert, update via Anon & Service Role Key
DROP POLICY IF EXISTS "Allow all access on users" ON public.users;
CREATE POLICY "Allow all access on users" ON public.users
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- 3. Initial Seed Data (Akun Demo & Bawaan)
-- Password default semua akun ini: password123
INSERT INTO public.users (id, name, email, password, role, status, phone, avatar)
VALUES
    ('USR-001', 'Radhitya Dhimas Ardyansyah', 'admin@sampahpay.com', 'password123', 'Administrator', 'active', '+62 812-3456-7890', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
    ('USR-002', 'Imania Ambarwati', 'staff@sampahpay.com', 'password123', 'Staff', 'active', '+62 813-9876-5432', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'),
    ('USR-003', 'Rebyo Bintara Valensa', 'bendahara@sampahpay.com', 'password123', 'Bendahara', 'active', '+62 813-2233-4455', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80')
ON CONFLICT (email) DO NOTHING;

