import { useState, useEffect } from 'react';
import {
  Trash2,
  FolderTree,
  Users2,
  ReceiptText,
  DollarSign,
  Calendar,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Receipt,
  RefreshCw,
  Truck,
  Boxes,
  Wallet,
  PiggyBank,
  Clock3,
  Scale,
  UserCog,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { dashboardAPI, staffAPI, treasurerAPI, userAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import StatCard from '../components/StatCard';
import Loading from '../components/Loading';
import ReceiptModal from '../components/ReceiptModal';
import { formatRupiah, formatWeight } from '../utils/formatters';

// Register ChartJS modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Dashboard() {
  const { user, isAdmin, isStaff, isBendahara } = useAuth();

  const [loading, setLoading] = useState(true);
  const [period] = useState('monthly');
  const [data, setData] = useState(null);
  const [staffData, setStaffData] = useState(null);
  const [treasurerData, setTreasurerData] = useState(null);
  const [monitoringUsers, setMonitoringUsers] = useState([]);
  const [adminViewMode, setAdminViewMode] = useState('overview'); // 'overview' | 'staff' | 'treasurer'
  const [selectedTrxForReceipt, setSelectedTrxForReceipt] = useState(null);

  const loadDashboardRequests = async () => {
    const [overviewRes, staffRes, treasurerRes, usersRes] = await Promise.all([
      dashboardAPI.getDashboard(period),
      isStaff || isAdmin ? staffAPI.getDashboard().catch(() => null) : Promise.resolve(null),
      isBendahara || isAdmin ? treasurerAPI.getDashboard().catch(() => null) : Promise.resolve(null),
      isAdmin ? userAPI.getAll().catch(() => null) : Promise.resolve(null),
    ]);

    return { overviewRes, staffRes, treasurerRes, usersRes };
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const { overviewRes, staffRes, treasurerRes, usersRes } = await loadDashboardRequests();
      if (overviewRes?.success) setData(overviewRes.data);
      if (staffRes?.success) setStaffData(staffRes.data);
      if (treasurerRes?.success) setTreasurerData(treasurerRes.data);
      if (usersRes?.success) setMonitoringUsers(usersRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      dashboardAPI.getDashboard(period),
      isStaff || isAdmin ? staffAPI.getDashboard().catch(() => null) : Promise.resolve(null),
      isBendahara || isAdmin ? treasurerAPI.getDashboard().catch(() => null) : Promise.resolve(null),
      isAdmin ? userAPI.getAll().catch(() => null) : Promise.resolve(null),
    ])
      .then(([overviewRes, staffRes, treasurerRes, usersRes]) => {
        if (!active) return;
        if (overviewRes?.success) setData(overviewRes.data);
        if (staffRes?.success) setStaffData(staffRes.data);
        if (treasurerRes?.success) setTreasurerData(treasurerRes.data);
        if (usersRes?.success) setMonitoringUsers(usersRes.data || []);
      })
      .catch((err) => {
        console.error('Failed to load dashboard:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [period, isAdmin, isStaff, isBendahara]);

  if (loading && !data && !staffData && !treasurerData) {
    return <Loading message="Memuat analitik dan statistik dashboard..." />;
  }

  // Current view role detection
  const isViewingTreasurer = isBendahara || (isAdmin && adminViewMode === 'treasurer');
  const isViewingStaff = (isStaff && !isAdmin) || (isAdmin && adminViewMode === 'staff');

  const metrics = data?.metrics || {};
  const charts = data?.charts || {};

  const accountCounts = monitoringUsers.reduce(
    (acc, u) => {
      const r = (u.role || '').trim().toLowerCase();
      if (r === 'user' || r === 'customer') acc.nasabah += 1;
      else if (r === 'staff') acc.staff += 1;
      else if (r === 'bendahara') acc.bendahara += 1;
      return acc;
    },
    { nasabah: 0, staff: 0, bendahara: 0 }
  );

  // Line Chart: Collection Trends
  const trendLineData = {
    labels: charts.trends?.labels || [],
    datasets: [
      {
        label: 'Bobot Sampah (kg)',
        data: charts.trends?.weights || [],
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#10B981',
        pointRadius: 4,
      },
    ],
  };

  // Doughnut Chart: Categories Distribution
  const categoryLabels = (charts.categories || []).map((c) => c.name);
  const categoryWeights = (charts.categories || []).map((c) => c.weight);
  const categoryColors = (charts.categories || []).map((c) => c.color || '#10B981');

  const categoryDoughnutData = {
    labels: categoryLabels,
    datasets: [
      {
        data: categoryWeights.length > 0 ? categoryWeights : [1],
        backgroundColor: categoryColors.length > 0 ? categoryColors : ['#E2E8F0'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  // Treasurer Financial Bar Chart (Income vs Expense)
  const treasurerFinancialData = {
    labels: ['Pemasukan Penjualan', 'HPP Modal Beli', 'Biaya Operasional', 'Laba Bersih'],
    datasets: [
      {
        label: 'Nominal Keuangan (Rp)',
        data: [
          treasurerData?.summary?.total_sales_income || 0,
          treasurerData?.summary?.total_cogs_sold || 0,
          treasurerData?.summary?.total_operational_expenses || 0,
          Math.max(0, treasurerData?.summary?.net_profit || 0),
        ],
        backgroundColor: ['#10B981', '#3B82F6', '#EF4444', '#8B5CF6'],
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              {isViewingTreasurer
                ? 'Dashboard Keuangan & Penjualan Sampah'
                : isViewingStaff
                ? 'Dashboard Operasional Petugas Kasir'
                : isAdmin
                ? 'Dashboard Monitoring Akun & Aktivitas'
                : 'Ringkasan Pengelolaan & Daur Ulang'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {user?.role || 'Pengguna'}
            </span>
            {isAdmin && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                Mode Monitoring (Read-Only)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isAdmin
              ? 'Pemantauan read-only status akun dan ringkasan aktivitas Nasabah, Staff, serta Bendahara.'
              : 'Data operasional dan finansial bank sampah SampahPay terintegrasi secara realtime.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Admin Multi-view Mode Switcher */}
          {isAdmin && (
            <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-semibold text-slate-600">
              <button
                onClick={() => setAdminViewMode('overview')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  adminViewMode === 'overview' ? 'bg-white text-emerald-700 shadow-xs' : 'hover:text-slate-900'
                }`}
              >
                Ikhtisar Umum
              </button>
              <button
                onClick={() => setAdminViewMode('staff')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  adminViewMode === 'staff' ? 'bg-white text-emerald-700 shadow-xs' : 'hover:text-slate-900'
                }`}
              >
                Petugas
              </button>
              <button
                onClick={() => setAdminViewMode('treasurer')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  adminViewMode === 'treasurer' ? 'bg-white text-emerald-700 shadow-xs' : 'hover:text-slate-900'
                }`}
              >
                Bendahara
              </button>
            </div>
          )}

          <button
            onClick={fetchAllData}
            title="Muat ulang data"
            className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* VIEW A: BENDAHARA / TREASURER DASHBOARD */}
      {isViewingTreasurer && (
        <div className="space-y-6">
          {/* 6 KPI Cards for Treasurer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              title="Total Pemasukan"
              value={formatRupiah(treasurerData?.summary?.total_sales_income || 0)}
              icon={DollarSign}
              color="emerald"
              subtitle="Dari penjualan pengepul"
            />
            <StatCard
              title="Modal Beli (HPP)"
              value={formatRupiah(treasurerData?.summary?.total_cogs_sold || 0)}
              icon={Receipt}
              color="blue"
              subtitle="Sampah nasabah terjual"
            />
            <StatCard
              title="Biaya Operasional"
              value={formatRupiah(treasurerData?.summary?.total_operational_expenses || 0)}
              icon={Wallet}
              color="purple"
              subtitle="BBM, upah, sewa gudang"
            />
            <StatCard
              title="Keuntungan Bersih"
              value={formatRupiah(treasurerData?.summary?.net_profit || 0)}
              icon={TrendingUp}
              color="emerald"
              subtitle="Laba bersih bank sampah"
            />
            <StatCard
              title="Total Stok Gudang"
              value={formatWeight(treasurerData?.summary?.total_stock_kg || 0)}
              icon={Boxes}
              color="amber"
              subtitle="Komoditas siap jual"
            />
            <StatCard
              title="Saldo Seluruh Nasabah"
              value={formatRupiah(treasurerData?.summary?.total_customer_balance || 0)}
              icon={PiggyBank}
              color="blue"
              subtitle="Kewajiban tabungan nasabah"
            />
          </div>

          {/* Treasurer Charts & Quick Shortcuts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Financial Chart (7 cols) */}
            <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">Struktur Keuangan & Arus Kas</h3>
                  <p className="text-xs text-slate-400">Komparasi pendapatan, modal, operasional, dan laba bersih</p>
                </div>
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="h-64">
                <Bar
                  data={treasurerFinancialData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: (val) => `Rp ${Number(val).toLocaleString('id-ID')}`,
                        },
                        grid: { color: '#F1F5F9' },
                      },
                      x: { grid: { display: false } },
                    },
                  }}
                />
              </div>
            </div>

            {/* Quick Actions for Treasurer / Read-Only Monitoring Cards for Admin (5 cols) */}
            {isAdmin ? (
              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Penjualan Pengepul</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Dikelola oleh akun Bendahara (read-only)
                    </p>
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                    <Boxes className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Stok Gudang</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatWeight(treasurerData?.summary?.total_stock_kg || 0)} siap jual
                    </p>
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Biaya Operasional</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatRupiah(treasurerData?.summary?.total_operational_expenses || 0)} tercatat
                    </p>
                  </div>
                </div>

                <Link
                  to="/users?role=Bendahara"
                  className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-purple-300 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-purple-700">
                      Monitoring Akun Bendahara
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Lihat detail akun bendahara</p>
                  </div>
                </Link>
              </div>
            ) : (
              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                <Link
                  to="/waste-sales"
                  className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">
                      Jual Sampah ke Pengepul
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Catat penjualan & potong stok</p>
                  </div>
                </Link>

                <Link
                  to="/warehouse-stock"
                  className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                    <Boxes className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-amber-700">
                      Cek Stok Gudang
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Pantau kg siap jual</p>
                  </div>
                </Link>

                <Link
                  to="/expenses"
                  className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-rose-700">
                      Biaya Operasional
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Catat BBM & upah sortir</p>
                  </div>
                </Link>

                <Link
                  to="/treasury/profit-and-withdrawals"
                  className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                    <PiggyBank className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-purple-700">
                      Bagi Hasil & Penarikan
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Cairkan saldo & SHU</p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW B: STAFF / OPERATIONAL DASHBOARD */}
      {isViewingStaff && (
        <div className="space-y-6">
          {/* 5 KPI Cards for Staff */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              title="Pengajuan Masuk"
              value={staffData?.summary?.total_requests || 0}
              icon={Truck}
              color="blue"
              subtitle="Drop Off & Pick Up"
            />
            <StatCard
              title="Menunggu Konfirmasi"
              value={staffData?.summary?.pending_requests || 0}
              icon={Clock3}
              color="amber"
              subtitle="Perlu diverifikasi petugas"
            />
            <StatCard
              title="Jadwal Penjemputan"
              value={staffData?.summary?.scheduled_pickups || 0}
              icon={Calendar}
              color="purple"
              subtitle="Armada siap meluncur"
            />
            <StatCard
              title="Total Sampah Diterima"
              value={formatWeight(staffData?.summary?.total_waste_received_kg || 0)}
              icon={Scale}
              color="emerald"
              subtitle="Akumulasi hasil timbangan"
            />
            <StatCard
              title="Stok Gudang Tersedia"
              value={formatWeight(staffData?.summary?.current_warehouse_stock_kg || 0)}
              icon={Boxes}
              color="emerald"
              subtitle="Siap dipacking & press"
            />
          </div>

          {/* Staff Recent Incoming Requests & Action Callout */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isAdmin
                    ? 'Monitoring Pengajuan Setoran Terbaru'
                    : 'Pengajuan Setoran Terbaru yang Perlu Ditindaklanjuti'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Pantauan status pengajuan dan jadwal timbangan yang diproses oleh Staff.'
                    : 'Konfirmasi jadwal dan catat hasil timbangan aktual nasabah'}
                </p>
              </div>
              {isAdmin ? (
                <Link
                  to="/users?role=Staff"
                  className="text-xs font-bold text-purple-700 hover:underline flex items-center gap-1"
                >
                  <span>Monitoring Akun Staff</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  to="/deposit-requests"
                  className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
                >
                  <span>Buka Antarmuka Timbangan</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {staffData?.recent_requests && staffData.recent_requests.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {staffData.recent_requests.slice(0, 4).map((req) => (
                  <div key={req.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                        <Truck className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">{req.id}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            {req.status}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-800 mt-0.5">{req.customer_name} ({req.type})</p>
                        <span className="text-[11px] text-slate-400">Est: ~{req.estimated_weight} kg • {req.address}</span>
                      </div>
                    </div>

                    {isAdmin ? (
                      <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold self-start sm:self-center">
                        Read-Only
                      </span>
                    ) : (
                      <Link
                        to="/deposit-requests"
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs self-start sm:self-center"
                      >
                        Proses Timbangan
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Tidak ada pengajuan setoran yang menunggu.</p>
            )}
          </div>
        </div>
      )}

      {/* VIEW C: GENERAL OVERVIEW (Standard / Master Admin) */}
      {!isViewingTreasurer && !isViewingStaff && (
        <div className="space-y-6">
          {/* 6 Key Statistics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              title="Total Sampah"
              value={formatWeight(metrics.total_waste_kg)}
              icon={Trash2}
              color="emerald"
              subtitle="Terkumpul di sistem"
            />
            <StatCard
              title="Nilai Transaksi"
              value={formatRupiah(metrics.total_transaction_value)}
              icon={DollarSign}
              color="blue"
              subtitle="Disalurkan ke nasabah"
            />
            <StatCard
              title="Total Transaksi"
              value={metrics.total_transactions || 0}
              icon={ReceiptText}
              color="amber"
              subtitle="Setoran tercatat"
            />
            <StatCard
              title="Mitra / Nasabah"
              value={metrics.total_customers || 0}
              icon={Users2}
              color="purple"
              subtitle="Nasabah terdaftar"
            />
            <StatCard
              title="Kategori Sampah"
              value={metrics.total_categories || 0}
              icon={FolderTree}
              color="emerald"
              subtitle="Kategori aktif"
            />
            <StatCard
              title="Setoran Hari Ini"
              value={formatWeight(metrics.waste_collected_today_kg)}
              icon={Clock}
              color="blue"
              subtitle="Tercatat hari ini"
            />
          </div>

          {/* Chart Visualizations Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trend Line Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">Tren Pengumpulan Sampah</h3>
                  <p className="text-xs text-slate-400">Total berat sampah masuk ({period})</p>
                </div>
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="h-64">
                <Line
                  data={trendLineData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: { callback: (val) => `${val} kg` },
                        grid: { color: '#F1F5F9' },
                      },
                      x: { grid: { display: false } },
                    },
                  }}
                />
              </div>
            </div>

            {/* Categories Distribution (Doughnut) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">Distribusi Kategori Sampah</h3>
                  <p className="text-xs text-slate-400">Proporsi timbulan berdasarkan material</p>
                </div>
                <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                  <FolderTree className="w-4 h-4" />
                </span>
              </div>
              <div className="h-64 flex items-center justify-center">
                <Doughnut
                  data={categoryDoughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'right',
                        labels: { boxWidth: 12, font: { size: 11 } },
                      },
                    },
                    cutout: '68%',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Admin-Only Account Monitoring Summary Section */}
          {isAdmin && (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Monitoring Akun Nasabah, Staff & Bendahara
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ringkasan akun terdaftar yang dipantau secara read-only oleh Administrator.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/customers"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    <span>Monitoring Nasabah</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/users"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                  >
                    <span>Lihat Semua Akun</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link
                  to="/users?role=User"
                  className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 hover:border-emerald-400 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-800">Akun Nasabah</p>
                    <p className="text-2xl font-extrabold text-emerald-900 mt-1">
                      {accountCounts.nasabah}
                    </p>
                  </div>
                  <Users2 className="w-8 h-8 text-emerald-600/80" />
                </Link>

                <Link
                  to="/users?role=Staff"
                  className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/70 hover:border-blue-400 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-blue-800">Akun Staff</p>
                    <p className="text-2xl font-extrabold text-blue-900 mt-1">
                      {accountCounts.staff}
                    </p>
                  </div>
                  <UserCog className="w-8 h-8 text-blue-600/80" />
                </Link>

                <Link
                  to="/users?role=Bendahara"
                  className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/70 hover:border-amber-400 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-800">Akun Bendahara</p>
                    <p className="text-2xl font-extrabold text-amber-900 mt-1">
                      {accountCounts.bendahara}
                    </p>
                  </div>
                  <PiggyBank className="w-8 h-8 text-amber-600/80" />
                </Link>
              </div>

              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-2.5">Nama</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Peran</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monitoringUsers.slice(0, 6).map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{u.name}</td>
                        <td className="px-4 py-2.5 text-slate-500">{u.email}</td>
                        <td className="px-4 py-2.5 font-semibold">
                          {(u.role || '').toLowerCase() === 'user' ? 'Nasabah' : u.role}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              u.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {u.status === 'active' ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {monitoringUsers.length === 0 && (
                      <tr>
                        <td colSpan="4" className="px-4 py-6 text-center text-slate-400">
                          Belum ada data akun pengguna.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Printable Receipt Modal */}
      {selectedTrxForReceipt && (
        <ReceiptModal
          isOpen={!!selectedTrxForReceipt}
          onClose={() => setSelectedTrxForReceipt(null)}
          transaction={selectedTrxForReceipt}
        />
      )}
    </div>
  );
}
