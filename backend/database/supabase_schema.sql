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

-- 2. Create table 'customers' (Data Rekening Nasabah & Tabungan Sampah)
CREATE TABLE IF NOT EXISTS public.customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    type TEXT DEFAULT 'Individual', -- 'Individual', 'Bisnis', 'Instansi'
    status TEXT DEFAULT 'active',
    balance NUMERIC DEFAULT 0,
    points NUMERIC DEFAULT 0,
    registration_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row Level Security (RLS) & Add Permissions
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Allow read, insert, update via Anon & Service Role Key
DROP POLICY IF EXISTS "Allow all access on users" ON public.users;
CREATE POLICY "Allow all access on users" ON public.users
    FOR ALL
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all access on customers" ON public.customers;
CREATE POLICY "Allow all access on customers" ON public.customers
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- 4. Initial Seed Data (Akun Demo & Bawaan)
-- Password default semua akun ini: password123
INSERT INTO public.users (id, name, email, password, role, status, phone, avatar)
VALUES
    ('USR-001', 'Radhitya Dhimas Ardyansyah', 'admin@sampahpay.com', 'password123', 'Administrator', 'active', '+62 812-3456-7890', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
    ('USR-002', 'Imania Ambarwati', 'staff@sampahpay.com', 'password123', 'Staff', 'active', '+62 813-9876-5432', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'),
    ('USR-003', 'Rebyo Bintara Valensa', 'bendahara@sampahpay.com', 'password123', 'Bendahara', 'active', '+62 813-2233-4455', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'),
    ('USR-004', 'Ahmad Fauzi', 'user@sampahpay.com', 'password123', 'User', 'active', '0812-3456-7890', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'),
    ('USR-005', 'Dewi Sartika', 'dewi.sartika@yahoo.com', 'password123', 'User', 'active', '0819-8765-4321', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.customers (id, name, email, phone, address, type, status, balance, points)
VALUES
    ('CUST-001', 'Ahmad Fauzi', 'user@sampahpay.com', '0812-3456-7890', 'Jl. Sukolilo No. 12, Surabaya', 'Individual', 'active', 285000, 1420),
    ('CUST-002', 'Dewi Sartika', 'dewi.sartika@yahoo.com', '0819-8765-4321', 'Jl. Gebang Wetan No. 45, Sukolilo, Surabaya', 'Individual', 'active', 150000, 750)
ON CONFLICT (id) DO NOTHING;

