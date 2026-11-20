import React, { useState, useEffect, useMemo } from 'react';
import {
  Coins,
  DollarSign,
  PieChart,
  Percent,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  Users2,
  Wallet,
  ArrowRight,
  TrendingUp,
  FileText,
  Calendar,
  Sparkles,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { treasurerAPI } from '../services/api';
import { formatRupiah, formatDate, formatDateTime } from '../utils/formatters';
import Loading from '../components/Loading';
import Modal from '../components/Modal';

export default function ProfitSharingAndWithdrawals() {
  const [activeTab, setActiveTab] = useState('withdrawals'); // 'withdrawals' | 'profit-sharing'
  const [dashboardData, setDashboardData] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Profit Sharing form state
  const [period, setPeriod] = useState(`Periode ${new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' })}`);
  const [custPercent, setCustPercent] = useState(30);
  const [opsPercent, setOpsPercent] = useState(40);
  const [bankPercent, setBankPercent] = useState(30);
  const [executingSHU, setExecutingSHU] = useState(false);

  // Process Withdrawal modal state
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [actionType, setActionType] = useState('approve'); // 'approve' | 'reject'
  const [processNotes, setProcessNotes] = useState('');
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);
  const [processingWithdrawal, setProcessingWithdrawal] = useState(false);

  const [successBanner, setSuccessBanner] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const [dashRes, wdrRes, distRes] = await Promise.all([
        treasurerAPI.getDashboard(),
        treasurerAPI.getWithdrawals(),
        treasurerAPI.getProfitDistributions(),
      ]);

      if (dashRes.success) setDashboardData(dashRes.data || null);
      if (wdrRes.success) setWithdrawals(wdrRes.data || []);
      if (distRes.success) setDistributions(distRes.data || []);
    } catch (err) {
      console.error('Error loading treasury data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const netProfit = useMemo(() => {
    return Math.max(0, dashboardData?.summary?.net_profit || 0);
  }, [dashboardData]);

  // Calculated allocations for SHU
  const custAllocation = Math.round(netProfit * (custPercent / 100));
  const opsAllocation = Math.round(netProfit * (opsPercent / 100));
  const bankAllocation = Math.round(netProfit * (bankPercent / 100));
  const totalPercentage = custPercent + opsPercent + bankPercent;

  const handleOpenProcess = (wdr, action) => {
    setSelectedWithdrawal(wdr);
    setActionType(action);
    setProcessNotes('');
    setErrorMessage('');
    setIsProcessModalOpen(true);
  };

  const handleConfirmProcessWithdrawal = async (e) => {
    e.preventDefault();
    if (!selectedWithdrawal) return;

    setProcessingWithdrawal(true);
    setErrorMessage('');

    try {
      const res = await treasurerAPI.processWithdrawal(selectedWithdrawal.id, {
        action: actionType,
        admin_notes: processNotes,
      });

      if (res.success) {
        setIsProcessModalOpen(false);
        setSuccessBanner(res.message);
        loadData(true);
        setTimeout(() => setSuccessBanner(''), 7000);
      } else {
        setErrorMessage(res.message || 'Gagal memproses penarikan saldo.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem saat memproses penarikan.');
    } finally {
      setProcessingWithdrawal(false);
    }
  };

  const handleExecuteProfitDistribution = async (e) => {
    e.preventDefault();
    if (totalPercentage !== 100) {
      alert('Total persentase alokasi harus tepat 100%.');
      return;
    }

    if (netProfit <= 0) {
      alert('Laba bersih saat ini belum mencukupi untuk dialokasikan bagi hasil.');
      return;
    }

    if (!window.confirm(`Yakin ingin mengeksekusi pembagian keuntungan ${period} sebesar ${formatRupiah(custAllocation)} untuk nasabah aktif? Saldo tabungan nasabah akan bertambah secara otomatis.`)) {
      return;
    }

    setExecutingSHU(true);
    try {
      const res = await treasurerAPI.distributeProfit({
        period,
        customer_percentage: custPercent,
        operational_percentage: opsPercent,
        bank_percentage: bankPercent,
      });

      if (res.success) {
        setSuccessBanner(res.message);
        loadData(true);
        setTimeout(() => setSuccessBanner(''), 8000);
      } else {
        alert(res.message || 'Gagal membagikan keuntungan.');
      }
    } catch (err) {
      alert(err.message || 'Terjadi kesalahan saat membagikan keuntungan.');
    } finally {
      setExecutingSHU(false);
    }
  };

  const getWithdrawalBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('disetujui') || s.includes('cair')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Disetujui & Dicairkan</span>
        </span>
      );
    }
    if (s.includes('menunggu')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>Menunggu Persetujuan</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3 text-rose-600" />
        <span>Ditolak</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            <span>Tata Kelola Keuangan & Tabungan</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Pencairan Saldo & Pembagian Keuntungan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Kelola permohonan penarikan tabungan nasabah serta alokasikan sisa hasil usaha (SHU) keuntungan penjualan sampah secara transparan.
          </p>
        </div>

        <button
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer self-start md:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Perbarui Data</span>
        </button>
      </div>

      {/* Success Notification Alert */}
      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs sm:text-sm font-semibold">{successBanner}</p>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveTab('withdrawals')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'withdrawals'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Permohonan Penarikan Saldo Nasabah</span>
          {withdrawals.filter((w) => w.status === 'Menunggu Persetujuan').length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-900">
              {withdrawals.filter((w) => w.status === 'Menunggu Persetujuan').length} Baru
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('profit-sharing')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'profit-sharing'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <PieChart className="w-4 h-4" />
          <span>Alokasi Bagi Hasil Keuntungan (SHU)</span>
        </button>
      </div>

      {/* TAB 1: WITHDRAWALS MANAGEMENT */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Daftar Permohonan Pencairan Tabungan Nasabah
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Nasabah dapat mengajukan pencairan tabungan hasil penyetoran sampah via transfer bank, e-wallet, atau kas tunai.
            </p>

            {loading ? (
              <Loading message="Memuat daftar penarikan saldo..." />
            ) : withdrawals.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Wallet className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="font-semibold text-slate-700 text-sm">Belum Ada Permohonan Penarikan</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Permohonan pencairan saldo yang diajukan nasabah akan muncul di tabel ini.
                </p>
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                      <tr>
                        <th className="py-3.5 px-4">ID / Tanggal</th>
                        <th className="py-3.5 px-3">Nama Nasabah</th>
                        <th className="py-3.5 px-3">Metode & Akun Tujuan</th>
                        <th className="py-3.5 px-3 text-right">Nominal Pencairan</th>
                        <th className="py-3.5 px-3 text-center">Status</th>
                        <th className="py-3.5 px-4 text-center">Aksi Bendahara</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {withdrawals.map((w) => {
                        const isPending = w.status === 'Menunggu Persetujuan';
                        return (
                          <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4">
                              <span className="font-mono font-bold text-slate-900 block">{w.id}</span>
                              <span className="text-[10px] text-slate-400">
                                {formatDateTime(w.requested_at)}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <p className="font-bold text-slate-800 text-xs sm:text-sm">{w.customer_name}</p>
                              <span className="font-mono text-[10px] text-slate-400">{w.customer_id}</span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-semibold mb-1">
                                {w.method}
                              </span>
                              <p className="font-mono text-slate-800 font-medium text-xs">{w.destination_account}</p>
                              {w.notes && (
                                <p className="text-[11px] text-slate-500 italic mt-0.5">{w.notes}</p>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono font-black text-slate-900 text-sm">
                              {formatRupiah(w.amount)}
                            </td>
                            <td className="py-3.5 px-3 text-center">
                              {getWithdrawalBadge(w.status)}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {isPending ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenProcess(w, 'approve')}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                  >
                                    Setujui
                                  </button>
                                  <button
                                    onClick={() => handleOpenProcess(w, 'reject')}
                                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    Tolak
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">
                                  {w.processed_by || 'Selesai'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PROFIT SHARING (SHU) MANAGEMENT */}
      {activeTab === 'profit-sharing' && (
        <div className="space-y-6">
          {/* Net Profit Summary Box */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-emerald-200 uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                <span>Kalkulator Sisa Hasil Usaha (SHU)</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Laba Bersih Tersedia: {formatRupiah(netProfit)}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/80 mt-1 leading-relaxed">
                Diperoleh dari Total Penjualan Sampah ke Pengepul dikurangi Total Modal Beli Sampah dan Total Biaya Operasional.
              </p>
            </div>

            <div className="relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-emerald-700/60">
              <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-semibold block">Total Penjualan Pengepul</span>
                <span className="text-lg font-bold font-mono text-white mt-0.5 block">
                  {formatRupiah(dashboardData?.summary?.total_sales_income || 0)}
                </span>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-semibold block">Total HPP Modal Terjual</span>
                <span className="text-lg font-bold font-mono text-white mt-0.5 block">
                  {formatRupiah(dashboardData?.summary?.total_cogs_sold || 0)}
                </span>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-semibold block">Total Biaya Operasional</span>
                <span className="text-lg font-bold font-mono text-rose-300 mt-0.5 block">
                  -{formatRupiah(dashboardData?.summary?.total_operational_expenses || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Allocation Sliders & Configuration */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Pengaturan Persentase Alokasi Keuntungan</h3>
                <p className="text-xs text-slate-500">
                  Tentukan pembagian hak keuntungan antara dana cadangan operasional, kas bank sampah, dan bagi hasil nasabah.
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                totalPercentage === 100 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}>
                Total: {totalPercentage}% {totalPercentage === 100 ? '(Valid)' : '(Harus 100%)'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Box 1: Hak Nasabah */}
              <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-emerald-900">Bagi Hasil Nasabah (SHU)</span>
                    <span className="text-sm font-extrabold text-emerald-700 font-mono">{custPercent}%</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Dibagikan secara proporsional ke saldo tabungan nasabah aktif berdasarkan kontribusi berat sampah.
                  </p>
                </div>
                <div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={custPercent}
                    onChange={(e) => setCustPercent(parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="mt-2 pt-2 border-t border-emerald-200/60 flex items-center justify-between text-xs font-mono font-bold text-emerald-800">
                    <span>Estimasi Alokasi:</span>
                    <span>{formatRupiah(custAllocation)}</span>
                  </div>
                </div>
              </div>

              {/* Box 2: Dana Operasional */}
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-blue-900">Dana Cadangan Operasional</span>
                    <span className="text-sm font-extrabold text-blue-700 font-mono">{opsPercent}%</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Untuk pemeliharaan armada kendaraan, bahan bakar, alat timbangan, dan gaji tenaga sortir.
                  </p>
                </div>
                <div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={opsPercent}
                    onChange={(e) => setOpsPercent(parseInt(e.target.value, 10))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="mt-2 pt-2 border-t border-blue-200/60 flex items-center justify-between text-xs font-mono font-bold text-blue-800">
                    <span>Estimasi Alokasi:</span>
                    <span>{formatRupiah(opsAllocation)}</span>
                  </div>
                </div>
              </div>

              {/* Box 3: Kas Cadangan Bank */}
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-amber-900">Kas & Likuiditas Bank Sampah</span>
                    <span className="text-sm font-extrabold text-amber-700 font-mono">{bankPercent}%</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Sebagai cadangan kas liquid untuk mengantisipasi fluktuasi harga komoditas dan ekspansi unit.
                  </p>
                </div>
                <div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={bankPercent}
                    onChange={(e) => setBankPercent(parseInt(e.target.value, 10))}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <div className="mt-2 pt-2 border-t border-amber-200/60 flex items-center justify-between text-xs font-mono font-bold text-amber-800">
                    <span>Estimasi Alokasi:</span>
                    <span>{formatRupiah(bankAllocation)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="w-full sm:w-auto">
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Periode Pembagian:</label>
                <input
                  type="text"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 w-full sm:w-72"
                />
              </div>

              <button
                onClick={handleExecuteProfitDistribution}
                disabled={executingSHU || totalPercentage !== 100 || netProfit <= 0}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/30 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{executingSHU ? 'Mendistribusikan...' : 'Eksekusi Pembagian Keuntungan Nasabah'}</span>
              </button>
            </div>
          </div>

          {/* Past Distributions Table */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Riwayat Distribusi Keuntungan (SHU)
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Catatan historis pembagian hasil keuntungan usaha kepada nasabah bank sampah.
            </p>

            {distributions.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                Belum ada riwayat pembagian keuntungan.
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">ID / Tanggal</th>
                      <th className="py-3 px-3">Periode</th>
                      <th className="py-3 px-3 text-right">Laba Bersih</th>
                      <th className="py-3 px-3 text-right">Hak Nasabah (%)</th>
                      <th className="py-3 px-3 text-right">Dana Dibagikan</th>
                      <th className="py-3 px-3 text-center">Nasabah Penerima</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {distributions.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {d.id}
                          <span className="text-[10px] text-slate-400 block font-normal">
                            {formatDate(d.created_at)}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-slate-800">
                          {d.period}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-medium">
                          {formatRupiah(d.total_net_profit)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700">
                          {d.distribution_percentage}%
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-black text-emerald-700">
                          {formatRupiah(d.total_distributed_amount)}
                        </td>
                        <td className="py-3.5 px-3 text-center font-bold text-slate-800">
                          {d.recipients_count} Nasabah
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>{d.status}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Process Withdrawal Modal */}
      {isProcessModalOpen && selectedWithdrawal && (
        <Modal
          isOpen={isProcessModalOpen}
          onClose={() => setIsProcessModalOpen(false)}
          title={`Konfirmasi ${actionType === 'approve' ? 'Persetujuan' : 'Penolakan'} Penarikan Saldo`}
        >
          <form onSubmit={handleConfirmProcessWithdrawal} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Nama Nasabah:</span>
                <span className="font-bold text-slate-900">{selectedWithdrawal.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nominal Pencairan:</span>
                <span className="font-bold font-mono text-emerald-700 text-sm">
                  {formatRupiah(selectedWithdrawal.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode & Akun Tujuan:</span>
                <span className="font-mono text-slate-800 font-semibold">{selectedWithdrawal.destination_account}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan Petugas Bendahara (Opsional)
              </label>
              <textarea
                rows={2}
                value={processNotes}
                onChange={(e) => setProcessNotes(e.target.value)}
                placeholder={actionType === 'approve' ? 'Misal: Bukti transfer terlampir No. Ref TRF-882...' : 'Alasan penolakan pencairan...'}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsProcessModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingWithdrawal}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer disabled:opacity-50 ${
                  actionType === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                    : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25'
                }`}
              >
                {processingWithdrawal
                  ? 'Memproses...'
                  : actionType === 'approve'
                  ? 'Konfirmasi Pencairan Dana'
                  : 'Tolak Permohonan'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
