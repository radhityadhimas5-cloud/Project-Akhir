import React, { useState, useEffect } from 'react';
import {
  Gift,
  Coins,
  Sparkles,
  Wallet,
  Phone,
  ShoppingBag,
  Leaf,
  CheckCircle2,
  Clock,
  ArrowRight,
  History,
  Info,
  Check,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  Receipt,
  Plus,
} from 'lucide-react';
import { userPortalAPI } from '../../services/api';
import { formatRupiah, formatDate, formatDateTime } from '../../utils/formatters';
import Loading from '../../components/Loading';
import Modal from '../../components/Modal';

export default function UserRewards() {
  const [activeTab, setActiveTab] = useState('points'); // 'points' | 'withdraw'
  const [rewardsData, setRewardsData] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [balanceHistory, setBalanceHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Points Redeem Modal State
  const [selectedReward, setSelectedReward] = useState(null);
  const [redeemModalOpen, setRedeemModalOpen] = useState(false);
  const [targetAccount, setTargetAccount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Withdrawal Form State
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('Transfer Bank / E-Wallet');
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [withdrawNotes, setWithdrawNotes] = useState('');
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [rewardRes, wdrRes, balRes] = await Promise.all([
        userPortalAPI.getRewards(),
        userPortalAPI.getWithdrawals(),
        userPortalAPI.getBalanceHistory(),
      ]);

      if (rewardRes.success && rewardRes.data) {
        setRewardsData(rewardRes.data);
      }
      if (wdrRes.success && Array.isArray(wdrRes.data)) {
        setWithdrawals(wdrRes.data);
      }
      if (balRes.success && balRes.data?.history) {
        setBalanceHistory(balRes.data.history);
      }
    } catch (err) {
      console.error('Failed to load rewards & balance data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleOpenRedeem = (reward) => {
    setSelectedReward(reward);
    setTargetAccount('');
    setErrorMessage('');
    setRedeemModalOpen(true);
  };

  const handleRedeemSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReward) return;

    if (!targetAccount.trim()) {
      setErrorMessage('Nomor tujuan atau akun penerima wajib diisi.');
      return;
    }

    if ((rewardsData?.available_points ?? 0) < selectedReward.points_required) {
      setErrorMessage('Poin Anda tidak mencukupi untuk melakukan penukaran reward ini.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const res = await userPortalAPI.redeemReward({
        reward_title: selectedReward.title,
        points_cost: selectedReward.points_required,
        target_account: targetAccount.trim(),
      });

      if (res.success) {
        setSuccessMessage(
          `Penukaran "${selectedReward.title}" berhasil diproses! Saldo/reward akan masuk ke ${targetAccount}.`
        );
        setRedeemModalOpen(false);
        fetchAllData();
        setTimeout(() => setSuccessMessage(''), 7000);
      } else {
        setErrorMessage(res.message || 'Gagal memproses penukaran reward.');
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Terjadi kesalahan sistem saat penukaran.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitWithdrawal = async (e) => {
    e.preventDefault();
    const amountNum = parseInt(withdrawAmount, 10) || 0;

    if (amountNum < 10000) {
      setErrorMessage('Batas minimal penarikan saldo adalah Rp 10.000.');
      return;
    }

    const currentBalance = rewardsData?.total_balance_idr ?? 0;
    if (amountNum > currentBalance) {
      setErrorMessage(`Saldo tabungan Anda (${formatRupiah(currentBalance)}) tidak mencukupi untuk ditarik.`);
      return;
    }

    if (!withdrawDestination.trim()) {
      setErrorMessage('Nomor rekening bank atau akun dompet digital wajib diisi.');
      return;
    }

    setSubmittingWithdraw(true);
    setErrorMessage('');

    try {
      const res = await userPortalAPI.createWithdrawal({
        amount: amountNum,
        method: withdrawMethod,
        destination_account: withdrawDestination.trim(),
        notes: withdrawNotes,
      });

      if (res.success) {
        setIsWithdrawModalOpen(false);
        setSuccessMessage(res.message);
        fetchAllData();
        setTimeout(() => setSuccessMessage(''), 7000);
      } else {
        setErrorMessage(res.message || 'Gagal mengajukan penarikan saldo.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem saat mengajukan penarikan.');
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const getRewardIcon = (iconName) => {
    switch (iconName) {
      case 'wallet':
        return <Wallet className="w-5 h-5 text-emerald-600" />;
      case 'phone':
        return <Phone className="w-5 h-5 text-blue-600" />;
      case 'shopping-bag':
        return <ShoppingBag className="w-5 h-5 text-amber-600" />;
      case 'leaf':
        return <Leaf className="w-5 h-5 text-teal-600" />;
      default:
        return <Gift className="w-5 h-5 text-emerald-600" />;
    }
  };

  const getWithdrawalBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('disetujui') || s.includes('cair')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Dicairkan</span>
        </span>
      );
    }
    if (s.includes('menunggu')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>Menunggu Bendahara</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <span>Ditolak</span>
      </span>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
        <Loading message="Memuat informasi saldo tabungan & poin reward Anda..." />
      </div>
    );
  }

  const availablePoints = rewardsData?.available_points ?? 0;
  const totalBalance = rewardsData?.total_balance_idr ?? 0;
  const catalog = rewardsData?.catalog || [];
  const redemptionHistory = rewardsData?.redemption_history || [];

  return (
    <div className="space-y-6">
      {/* Success Notification Alert */}
      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs sm:text-sm font-medium">{successMessage}</p>
        </div>
      )}

      {/* 1. Header Banner with Balance and Points Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Info Card */}
        <div className="lg:col-span-2 bg-gradient-to-tr from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-emerald-900/10 relative overflow-hidden flex flex-col justify-between">
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-emerald-100 uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Program Tabungan & Reward Sampah</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Poin & Saldo Tabungan SampahPay
            </h1>
            <p className="mt-2 text-emerald-100 text-xs sm:text-sm leading-relaxed">
              Hasil konversi dari setiap kilogram sampah yang Anda setorkan langsung menjadi saldo tabungan rupiah dan poin reward yang dapat ditarik tunai atau ditukarkan hadiah.
            </p>
          </div>

          <div className="relative z-10 mt-6 pt-5 border-t border-emerald-600/50 flex flex-wrap items-center gap-4 text-xs text-emerald-100">
            <span className="flex items-center gap-1.5 font-semibold">
              <Check className="w-4 h-4 text-emerald-300" /> 1 Poin per Rp 100 tabungan
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <Check className="w-4 h-4 text-emerald-300" /> Penarikan saldo bebas biaya admin
            </span>
          </div>

          <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Live Points & Balance Box */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Saldo Tabungan Anda
            </span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-700 font-mono mt-1 block">
              {formatRupiah(totalBalance)}
            </span>
            <p className="text-xs text-slate-500 mt-1">
              Dapat dicairkan ke rekening bank atau e-wallet Anda kapan saja.
            </p>
            <button
              onClick={() => {
                setErrorMessage('');
                setWithdrawAmount('');
                setWithdrawDestination('');
                setWithdrawNotes('');
                setIsWithdrawModalOpen(true);
              }}
              className="mt-3 w-full py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Tarik / Cairkan Saldo</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Poin Reward Tersedia
                </span>
                <span className="text-xl font-extrabold text-slate-900 font-mono mt-0.5 block">
                  {availablePoints.toLocaleString('id-ID')} Poin
                </span>
              </div>
              <button
                onClick={() => setActiveTab('points')}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Tukar Poin
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. TAB NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveTab('points')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'points'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>Katalog Penukaran Poin Reward</span>
        </button>

        <button
          onClick={() => setActiveTab('withdraw')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'withdraw'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Pencairan Saldo & Mutasi Tabungan</span>
          {withdrawals.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-800">
              {withdrawals.length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: POINTS CATALOG & REDEMPTION */}
      {activeTab === 'points' && (
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Katalog Penukaran Poin</h2>
                <p className="text-xs text-slate-500">
                  Tukarkan poin hijau Anda dengan hadiah pulsa, saldo dompet digital, atau donasi pohon.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalog.map((item) => {
                const canRedeem = availablePoints >= item.points_required;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-slate-200/80 hover:border-emerald-300 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                          {getRewardIcon(item.icon)}
                        </div>
                        <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold uppercase rounded-lg">
                          {item.category}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm mt-3.5 group-hover:text-emerald-700 transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                          Biaya Penukaran
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 font-mono">
                          {item.points_required.toLocaleString('id-ID')} Poin
                        </span>
                      </div>

                      <button
                        onClick={() => handleOpenRedeem(item)}
                        disabled={!canRedeem}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                          canRedeem
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs shadow-emerald-600/25 active:scale-95'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <span>{canRedeem ? 'Tukar Sekarang' : 'Poin Kurang'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Redemption History Table */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Riwayat Penukaran Reward
                </h3>
                <p className="text-xs text-slate-500">
                  Daftar transaksi penukaran poin Anda yang telah diproses sistem.
                </p>
              </div>
            </div>

            {redemptionHistory.length === 0 ? (
              <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                <Gift className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-semibold text-slate-700">Belum Ada Riwayat Penukaran</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Poin yang telah dikumpulkan dapat ditukarkan kapan saja dengan berbagai hadiah di atas.
                </p>
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-100 uppercase">
                    <tr>
                      <th className="py-3 px-4">ID / Tanggal</th>
                      <th className="py-3 px-4">Reward</th>
                      <th className="py-3 px-4">Akun Tujuan</th>
                      <th className="py-3 px-4 text-right">Poin</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {redemptionHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-mono">
                          <span className="font-bold text-slate-900 block">{item.id}</span>
                          <span className="text-[11px] text-slate-400">
                            {formatDate(item.created_at)}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {item.reward_title}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {item.target_account}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                          -{item.points_cost} Poin
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>{item.status || 'Berhasil'}</span>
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

      {/* TAB 2: SALDO WITHDRAWALS & MUTATION LEDGER */}
      {activeTab === 'withdraw' && (
        <div className="space-y-6">
          {/* Action Callout */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Pencairan Saldo Tabungan Bank Sampah</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ajukan pencairan dana tabungan hasil penyetoran sampah Anda ke rekening bank atau dompet digital tanpa biaya admin.
              </p>
            </div>
            <button
              onClick={() => {
                setErrorMessage('');
                setWithdrawAmount('');
                setWithdrawDestination('');
                setWithdrawNotes('');
                setIsWithdrawModalOpen(true);
              }}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/25 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Wallet className="w-4 h-4" />
              <span>+ Ajukan Penarikan Saldo</span>
            </button>
          </div>

          {/* Pending / Active Withdrawal Requests */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-1">
              Riwayat Permohonan Penarikan Saldo
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Status proses pencairan dana oleh tim bendahara SampahPay.
            </p>

            {withdrawals.length === 0 ? (
              <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                <Wallet className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-semibold text-slate-700">Belum Ada Permohonan Penarikan</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Klik tombol "+ Ajukan Penarikan Saldo" di atas jika Anda ingin mencairkan tabungan.
                </p>
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">ID / Tanggal</th>
                      <th className="py-3 px-4">Metode</th>
                      <th className="py-3 px-4">Rekening / Akun Tujuan</th>
                      <th className="py-3 px-4 text-right">Nominal</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {withdrawals.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {w.id}
                          <span className="text-[10px] text-slate-400 block font-normal">
                            {formatDateTime(w.requested_at)}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {w.method}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-700">
                          {w.destination_account}
                          {w.notes && (
                            <span className="text-[10px] text-slate-400 block font-sans">{w.notes}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-rose-600 text-sm">
                          -{formatRupiah(w.amount)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {getWithdrawalBadge(w.status)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Balance Mutation History */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-1">
              Buku Mutasi Saldo Tabungan
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Rekapitulasi lengkap pemasukan tabungan dari setoran sampah, bagi hasil, dan pengeluaran penarikan saldo.
            </p>

            {balanceHistory.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                Belum ada mutasi saldo tabungan.
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Uraian Transaksi</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-right">Nominal Mutasi</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {balanceHistory.map((item, idx) => {
                      const isIn = item.type === 'in';
                      return (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-mono text-slate-500">
                            {formatDate(item.date)}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {item.title}
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {item.category}
                          </td>
                          <td className={`py-3 px-4 text-right font-mono font-black text-sm ${
                            isIn ? 'text-emerald-700' : 'text-rose-600'
                          }`}>
                            {isIn ? `+${formatRupiah(item.amount)}` : `-${formatRupiah(item.amount)}`}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isIn
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Redeem Modal */}
      {redeemModalOpen && selectedReward && (
        <Modal
          isOpen={redeemModalOpen}
          onClose={() => setRedeemModalOpen(false)}
          title="Konfirmasi Penukaran Poin Reward"
        >
          <form onSubmit={handleRedeemSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Reward</span>
              <p className="font-bold text-slate-900 mt-0.5">{selectedReward.title}</p>
              <div className="flex justify-between mt-2 pt-2 border-t border-slate-200/60 font-semibold">
                <span className="text-slate-500">Poin Dibutuhkan:</span>
                <span className="font-mono text-emerald-700">{selectedReward.points_required} Poin</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nomor HP / Akun E-Wallet Penerima <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={targetAccount}
                onChange={(e) => setTargetAccount(e.target.value)}
                placeholder="Contoh: 0812-3456-7890 (DANA / GoPay / No. Seluler)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRedeemModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Klaim Reward'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Withdrawal Form Modal */}
      {isWithdrawModalOpen && (
        <Modal
          isOpen={isWithdrawModalOpen}
          onClose={() => setIsWithdrawModalOpen(false)}
          title="Permohonan Penarikan Saldo Tabungan"
        >
          <form onSubmit={handleSubmitWithdrawal} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs">
              <span className="text-emerald-800 font-semibold">Saldo Tersedia Saat Ini:</span>
              <span className="font-mono font-black text-emerald-800 text-sm">
                {formatRupiah(totalBalance)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nominal Pencairan (Rp) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="number"
                  min="10000"
                  max={totalBalance}
                  step="1000"
                  required
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Min. 10000"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Batas minimum pencairan tabungan adalah Rp 10.000.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Metode Pencairan Saldo <span className="text-rose-500">*</span>
              </label>
              <select
                value={withdrawMethod}
                onChange={(e) => setWithdrawMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Transfer Bank">Transfer Bank (BCA, Mandiri, BRI, BNI)</option>
                <option value="E-Wallet DANA / GoPay / OVO">Dompet Digital (DANA / GoPay / OVO)</option>
                <option value="Kas Tunai Langsung">Kas Tunai (Ambil di Unit Bank Sampah)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nomor Rekening / No. HP Akun Tujuan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={withdrawDestination}
                onChange={(e) => setWithdrawDestination(e.target.value)}
                placeholder="Contoh: BCA 1234567890 an. Budi Santoso / DANA 0812-3456-7890"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan Penarikan (Opsional)
              </label>
              <input
                type="text"
                value={withdrawNotes}
                onChange={(e) => setWithdrawNotes(e.target.value)}
                placeholder="Misal: Penarikan tabungan akhir bulan..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingWithdraw}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/25 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittingWithdraw ? 'Mengajukan...' : 'Kirim Permohonan Pencairan'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
