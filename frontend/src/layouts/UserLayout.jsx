import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Leaf,
  LayoutDashboard,
  Recycle,
  ReceiptText,
  Gift,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Plus,
  Coins,
  ChevronDown,
  Sparkles,
  Phone,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { userPortalAPI } from '../services/api';
import { formatRupiah } from '../utils/formatters';

export default function UserLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Load basic customer info for header badge (points and balance)
  useEffect(() => {
    async function loadHeaderSummary() {
      try {
        const res = await userPortalAPI.getDashboard();
        if (res.success && res.data) {
          setDashboardData(res.data);
        }
      } catch (err) {
        console.error('Failed to load user header summary:', err);
      }
    }
    loadHeaderSummary();
  }, [location.pathname]);

  const navLinks = [
    {
      to: '/user/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      to: '/user/waste',
      label: 'Katalog & Setor',
      icon: Recycle,
    },
    {
      to: '/user/history',
      label: 'Riwayat Setor',
      icon: ReceiptText,
    },
    {
      to: '/user/rewards',
      label: 'Poin & Saldo',
      icon: Gift,
    },
    {
      to: '/user/notifications',
      label: 'Notifikasi',
      icon: Bell,
      badge: 1,
    },
    {
      to: '/user/profile',
      label: 'Profil',
      icon: User,
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const points = dashboardData?.summary?.available_points ?? 0;
  const balance = dashboardData?.summary?.total_earnings_idr ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-800 pb-16 md:pb-0">
      {/* 1. TOP ANNOUNCEMENT / ECO IMPACT MINI BAR */}
      <div className="bg-emerald-950 text-emerald-200 text-xs py-1.5 px-4 hidden sm:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              <strong>Portal Nasabah SampahPay:</strong> Terima kasih telah aktif memilah sampah dan menjaga kelestarian bumi!
            </span>
          </div>
          <div className="flex items-center gap-4 text-emerald-300 text-xs">
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3" /> Bantuan & Hotline: 0811-4455-667
            </span>
          </div>
        </div>
      </div>

      {/* 2. MAIN USER NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          {/* Logo Brand */}
          <Link to="/user/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-600/25 group-hover:scale-105 transition-transform">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-slate-900 text-base leading-tight tracking-tight block">
                SampahPay
              </span>
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block -mt-0.5">
                Portal Nasabah
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all relative ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-2" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Header Status Badges & Quick Action */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Points & Saldo Badge */}
            <Link
              to="/user/rewards"
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 rounded-xl transition-colors cursor-pointer"
              title="Lihat Rincian Poin & Saldo Tabungan"
            >
              <div className="flex items-center gap-1 text-xs font-bold text-emerald-800">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>{points.toLocaleString('id-ID')} Poin</span>
              </div>
              <span className="text-slate-300">|</span>
              <span className="text-xs font-mono font-bold text-emerald-700">
                {formatRupiah(balance)}
              </span>
            </Link>

            {/* Quick Setor Action Button */}
            <Link
              to="/user/waste?action=deposit"
              className="hidden md:flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/25 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Setor Sampah</span>
            </Link>

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <img
                  src={
                    user?.avatar ||
                    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
                  }
                  alt={user?.name || 'User'}
                  className="w-8 h-8 rounded-xl object-cover ring-1 ring-slate-200"
                />
                <span className="hidden xl:block text-xs font-semibold text-slate-800 max-w-[120px] truncate">
                  {user?.name || 'Nasabah'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden xl:block" />
              </button>

              {/* User Dropdown Menu */}
              {userDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 animate-fadeIn"
                  onClick={() => setUserDropdownOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md">
                      Nasabah Resmi
                    </span>
                  </div>

                  <Link
                    to="/user/profile"
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Profil & Pengaturan Akun</span>
                  </Link>

                  <Link
                    to="/user/rewards"
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                  >
                    <Coins className="w-4 h-4 text-slate-400" />
                    <span>Tukar Saldo & Poin</span>
                  </Link>

                  <div className="pt-1 border-t border-slate-100 mt-1">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Keluar (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-4 pt-2 pb-5 bg-white border-b border-slate-200/80 space-y-2 animate-fadeIn">
            {/* Mobile Points Box */}
            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between mb-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-800 block">Saldo Tabungan</span>
                <span className="text-sm font-bold text-emerald-700 font-mono">{formatRupiah(balance)}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-emerald-800 block">Poin Reward</span>
                <span className="text-sm font-bold text-emerald-700 font-mono">{points} Poin</span>
              </div>
            </div>

            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold ${
                    isActive ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </Link>
              );
            })}

            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/user/waste?action=deposit"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                + Ajukan Setor Sampah
              </Link>
              <button
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl text-center text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 cursor-pointer"
              >
                Keluar dari Akun
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 3. MAIN PAGE CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 animate-fadeIn">
        <Outlet />
      </main>

      {/* 4. FOOTER */}
      <footer className="bg-white border-t border-slate-200/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Leaf className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-slate-800">SampahPay Portal Nasabah</span>
            <span>•</span>
            <span>Bank Sampah & Daur Ulang Digital</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Bantuan & Hotline: 0811-4455-667</span>
            <span>•</span>
            <span>contact@sampahpay.com</span>
          </div>
        </div>
      </footer>

      {/* 5. MOBILE BOTTOM NAVIGATION DOCK (Native App Feel on Mobile) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 py-1.5 flex items-center justify-around md:hidden">
        <Link
          to="/user/dashboard"
          className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl text-[10px] font-semibold ${
            location.pathname === '/user/dashboard' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Beranda</span>
        </Link>

        <Link
          to="/user/waste"
          className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl text-[10px] font-semibold ${
            location.pathname === '/user/waste' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          }`}
        >
          <Recycle className="w-4 h-4" />
          <span>Katalog</span>
        </Link>

        {/* Center Floating Deposit Button */}
        <Link
          to="/user/waste?action=deposit"
          className="flex flex-col items-center justify-center -mt-5 w-11 h-11 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 active:scale-95 transition-transform"
          title="Setor Sampah"
        >
          <Plus className="w-6 h-6" />
        </Link>

        <Link
          to="/user/history"
          className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl text-[10px] font-semibold ${
            location.pathname === '/user/history' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          }`}
        >
          <ReceiptText className="w-4 h-4" />
          <span>Riwayat</span>
        </Link>

        <Link
          to="/user/rewards"
          className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl text-[10px] font-semibold ${
            location.pathname === '/user/rewards' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>Poin</span>
        </Link>
      </div>
    </div>
  );
}
