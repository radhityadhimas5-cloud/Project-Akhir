import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Recycle,
  Scale,
  DollarSign,
  Gift,
  Plus,
  ArrowRight,
  TrendingUp,
  ReceiptText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  Leaf,
  Bell,
  Coins,
  ChevronRight,
  Printer,
  HelpCircle,
  RefreshCw,
  MapPin,
  Calendar,
  Layers,
  Award,
} from 'lucide-react';
import { userPortalAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import ReceiptModal from '../../components/ReceiptModal';
import { formatRupiah, formatWeight, formatDate, formatDateTime } from '../../utils/formatters';

export default function UserDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const { user: authUser } = useAuth();
  const navigate = useNavigate();

  const fetchDashboard = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await userPortalAPI.getDashboard();
      if (res.success && res.data) {
        setDashboardData(res.data);
      } else {
        setError(res.message || 'Gagal memuat ringkasan data nasabah.');
      }
    } catch (err) {
      console.error('Error fetching user dashboard:', err);
      setError('Terjadi kendala saat menghubungkan ke server SampahPay.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center shadow-xs">
        <Loading message="Memuat beranda nasabah SampahPay..." />
      </div>
    );
  }

  if (error && !dashboardData) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-md mx-auto shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Gagal Memuat Dashboard</h3>
        <p className="text-xs text-slate-500 mt-1 mb-6 leading-relaxed">{error}</p>
        <button
          onClick={() => fetchDashboard(false)}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Coba Muat Ulang</span>
        </button>
      </div>
    );
  }

  const { user, summary, category_breakdown, recent_transactions, recent_requests, notifications } =
    dashboardData || {};

  const displayName = user?.name || authUser?.name || 'Nasabah SampahPay';

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('selesai') || s.includes('completed')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Selesai</span>
        </span>
      );
    }
    if (s.includes('proses') || s.includes('menunggu')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>{status || 'Menunggu'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        <span>{status || 'Draft'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. HERO WELCOME CARD */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-emerald-900/10 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -right-10 -bottom-10 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-emerald-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Portal Nasabah SampahPay</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Halo, {displayName}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              Setiap sampah terpilah yang Anda setorkan adalah kontribusi nyata untuk kelestarian lingkungan dan menghasilkan nilai tabungan ekonomi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => fetchDashboard(true)}
              disabled={refreshing}
              className="p-3 bg-white/15 hover:bg-white/25 text-white rounded-2xl transition-all cursor-pointer"
              title="Perbarui Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <Link
              to="/user/waste?action=deposit"
              className="px-5 py-3 bg-white text-emerald-950 font-bold rounded-2xl text-xs sm:text-sm shadow-md hover:bg-emerald-50 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Setor Sampah Sekarang</span>
            </Link>

            <Link
              to="/user/rewards"
              className="px-4 py-3 bg-emerald-900/60 hover:bg-emerald-900/80 text-white font-semibold rounded-2xl text-xs sm:text-sm border border-emerald-500/30 transition-all flex items-center gap-1.5"
            >
              <Coins className="w-4 h-4 text-amber-300" />
              <span>Tukar Poin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. FOUR SUMMARY METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sampah Disetor"
          value={formatWeight(summary?.total_weight_kg || 0)}
          icon={Scale}
          color="emerald"
          subtitle="Akumulasi material terpilah"
        />
        <StatCard
          title="Total Saldo Terkumpul"
          value={formatRupiah(summary?.total_earnings_idr || 0)}
          icon={DollarSign}
          color="blue"
          subtitle="Tabungan hasil daur ulang"
        />
        <StatCard
          title="Poin Tersedia"
          value={`${(summary?.available_points || 0).toLocaleString('id-ID')} Poin`}
          icon={Coins}
          color="amber"
          subtitle="Dapat ditukar reward & pulsa"
        />
        <StatCard
          title="Frekuensi Setoran"
          value={`${summary?.total_transactions || 0} Transaksi`}
          icon={ReceiptText}
          color="purple"
          subtitle="Riwayat penimbangan resmi"
        />
      </div>

      {/* 3. ACTIVE DEPOSIT REQUESTS (If Any) */}
      {recent_requests && recent_requests.length > 0 && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Status Permohonan Setoran Terkini
                </h3>
                <p className="text-xs text-slate-500">
                  Permohonan armada jemput dan jadwal yang sedang diproses oleh petugas
                </p>
              </div>
            </div>
            <Link
              to="/user/waste?action=deposit"
              className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajukan Lagi</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {recent_requests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:border-emerald-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs text-slate-800">{req.id}</span>
                    {getStatusBadge(req.status)}
                  </div>
                  <p className="font-semibold text-slate-900 text-xs sm:text-sm mt-1.5">
                    {req.type} • {req.category_name || 'Campuran Anorganik'}
                  </p>

                  <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {formatDate(req.pickup_date)} ({req.pickup_time})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-slate-400" />
                      <span>Estimasi Berat: ~{req.estimated_weight} kg</span>
                    </div>
                    {req.address && (
                      <div className="flex items-start gap-1.5 text-[11px] text-slate-500 line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="truncate">{req.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Diajukan: {formatDateTime(req.created_at)}</span>
                  <span className="text-emerald-700 font-bold">Armada SampahPay</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. ENVIRONMENTAL IMPACT & QUICK SHORTCUTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Environmental Impact Widget (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Leaf className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Dampak Aksi Hijau Anda</h3>
                <p className="text-[11px] text-slate-400">Kontribusi lingkungan nyata yang telah Anda ciptakan</p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              Eco Verified
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
              <span className="text-xs text-emerald-800 font-semibold block">Karbon Dioksida Dicegah:</span>
              <span className="text-2xl font-black font-mono text-emerald-700 block mt-1">
                ~{summary?.co2_avoided_kg || 0} kg CO₂
              </span>
              <p className="text-[11px] text-slate-500 mt-1">
                Mencegah pelepasan gas rumah kaca ke atmosfer
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-100">
              <span className="text-xs text-teal-800 font-semibold block">Setara Menanam:</span>
              <span className="text-2xl font-black font-mono text-teal-700 block mt-1">
                ~{summary?.trees_equivalent || 0} Pohon
              </span>
              <p className="text-[11px] text-slate-500 mt-1">
                Kapasitas serapan emisi selama 1 tahun pertumbuhan
              </p>
            </div>
          </div>

          {/* Category Breakdown Chips */}
          {category_breakdown && category_breakdown.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-500 block mb-2">
                Distribusi Kategori Sampah yang Disetor:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {category_breakdown.map((cat, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700"
                  >
                    <Layers className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-semibold">{cat.name}:</span>
                    <span className="font-mono text-slate-900 font-bold">{formatWeight(cat.weight)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 flex items-center justify-between">
            <span>Standar konversi teruji: 1 kg sampah daur ulang = 1.5 kg CO₂ avoided</span>
            <Link to="/user/waste" className="text-emerald-600 font-bold hover:underline flex items-center gap-0.5">
              Katalog Sampah <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Quick Access Menu Cards (5 cols) */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
          <Link
            to="/user/waste"
            className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Recycle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">
                Katalog Sampah & Harga
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Lihat harga Rp/kg terbaru</p>
            </div>
          </Link>

          <Link
            to="/user/waste?action=deposit"
            className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3 group-hover:bg-teal-600 group-hover:text-white transition-colors">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-700">
                Jemput Sampah
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Ajukan armada ke rumah</p>
            </div>
          </Link>

          <Link
            to="/user/rewards"
            className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-amber-700">
                Tukar Poin & Saldo
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Tarik DANA, pulsa, sembako</p>
            </div>
          </Link>

          <Link
            to="/user/history"
            className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-purple-700">
                Struk & Riwayat
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Semua riwayat setoran</p>
            </div>
          </Link>
        </div>
      </div>

      {/* 5. RECENT TRANSACTIONS & NOTIFICATIONS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Transactions List (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Aktivitas Penyetoran Terakhir</h3>
              <p className="text-xs text-slate-400">Riwayat sampah yang telah ditimbang dan diverifikasi</p>
            </div>
            <Link
              to="/user/history"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1"
            >
              <span>Lihat Semua</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recent_transactions && recent_transactions.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recent_transactions.map((trx) => (
                <div
                  key={trx.id}
                  onClick={() => setSelectedReceipt(trx)}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 rounded-2xl px-3 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 font-bold group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <Recycle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-slate-900">{trx.id}</span>
                        {getStatusBadge(trx.status)}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {trx.items && trx.items.map((it) => `${it.waste_name} (${formatWeight(it.weight)})`).join(', ')}
                      </p>
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        {formatDateTime(trx.date || trx.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col sm:items-end justify-between items-center">
                    <span className="text-sm font-extrabold text-emerald-700 font-mono">
                      +{formatRupiah(trx.total_amount)}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono font-medium text-slate-500">
                        {formatWeight(trx.total_weight)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedReceipt(trx);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        title="Cetak Struk Resmi"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Recycle className="w-6 h-6" />
              </div>
              <p className="text-xs font-semibold text-slate-700">Belum Ada Riwayat Penyetoran</p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Mulai setorkan sampah terpilah pertama Anda dan kumpulkan saldo rupiah serta poin reward!
              </p>
              <Link
                to="/user/waste?action=deposit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-emerald-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajukan Setor Sekarang</span>
              </Link>
            </div>
          )}
        </div>

        {/* Notifications & Tips Widget (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Pemberitahuan Terbaru</h3>
              </div>
              <Link to="/user/notifications" className="text-[11px] font-bold text-emerald-600 hover:underline">
                Semua
              </Link>
            </div>

            <div className="space-y-3 pt-1">
              {notifications && notifications.length > 0 ? (
                notifications.slice(0, 3).map((notif) => (
                  <div
                    key={notif.id}
                    className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1 hover:bg-emerald-50/40 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 leading-snug">{notif.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-slate-400 block pt-1">{notif.time}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-4">Tidak ada notifikasi baru.</p>
              )}
            </div>
          </div>

          {/* Hotline / Help Box */}
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-3xl p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-900 font-bold">
              <HelpCircle className="w-4 h-4 text-emerald-600" />
              <span>Butuh Bantuan Penjemputan?</span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Tim kurir dan armada resmi SampahPay siap menjemput sampah daur ulang Anda. Hubungi customer service melalui WhatsApp di <strong>0811-4455-667</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {selectedReceipt && (
        <ReceiptModal
          isOpen={!!selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          transaction={selectedReceipt}
        />
      )}
    </div>
  );
}
