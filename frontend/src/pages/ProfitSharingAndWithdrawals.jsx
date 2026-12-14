import { useState, useEffect } from 'react';
import {
  Coins,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { treasurerAPI } from '../services/api';
import { formatRupiah, formatDateTime } from '../utils/formatters';
import Loading from '../components/Loading';
import Modal from '../components/Modal';

export default function ProfitSharingAndWithdrawals() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      const wdrRes = await treasurerAPI.getWithdrawals();
      if (wdrRes.success) setWithdrawals(wdrRes.data || []);
    } catch (err) {
      console.error('Error loading withdrawals data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    treasurerAPI
      .getWithdrawals()
      .then((wdrRes) => {
        if (active && wdrRes.success) {
          setWithdrawals(wdrRes.data || []);
        }
      })
      .catch((err) => {
        console.error('Error loading withdrawals data:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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

  const pendingCount = withdrawals.filter((w) => w.status === 'Menunggu Persetujuan').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            <span>Tata Kelola Keuangan & Tabungan</span>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Pencairan Saldo Nasabah
            </h1>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-400 text-slate-900">
                {pendingCount} Menunggu
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Kelola dan verifikasi permohonan pencairan tabungan saldo nasabah secara transparan.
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

      {/* Withdrawals Table */}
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
