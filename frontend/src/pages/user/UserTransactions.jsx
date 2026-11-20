import React, { useState, useEffect, useMemo } from 'react';
import {
  ReceiptText,
  Search,
  Filter,
  Calendar,
  Scale,
  Coins,
  Eye,
  Download,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { userPortalAPI } from '../../services/api';
import { formatRupiah, formatWeight, formatDate } from '../../utils/formatters';
import ReceiptModal from '../../components/ReceiptModal';
import Loading from '../../components/Loading';

export default function UserTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await userPortalAPI.getTransactions();
      if (res.success && Array.isArray(res.data)) {
        setTransactions(res.data);
      }
    } catch (err) {
      console.error('Failed to load user transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter transactions by search and status
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const searchLower = searchTerm.toLowerCase();
      const matchSearch =
        (t.id && t.id.toLowerCase().includes(searchLower)) ||
        (t.notes && t.notes.toLowerCase().includes(searchLower)) ||
        (t.items &&
          t.items.some(
            (it) =>
              (it.waste_name && it.waste_name.toLowerCase().includes(searchLower)) ||
              (it.category_name && it.category_name.toLowerCase().includes(searchLower))
          ));

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'COMPLETED' && (t.status === 'Completed' || t.status === 'Selesai')) ||
        (statusFilter === 'PENDING' && (t.status === 'Pending' || t.status === 'Menunggu')) ||
        (statusFilter === 'CANCELLED' && (t.status === 'Cancelled' || t.status === 'Dibatalkan'));

      return matchSearch && matchStatus;
    });
  }, [transactions, searchTerm, statusFilter]);

  // Aggregate stats
  const totalWeight = useMemo(() => {
    return transactions.reduce((acc, t) => acc + (parseFloat(t.total_weight) || 0), 0);
  }, [transactions]);

  const totalEarnings = useMemo(() => {
    return transactions.reduce((acc, t) => acc + (parseInt(t.total_amount, 10) || 0), 0);
  }, [transactions]);

  const openReceipt = (transaction) => {
    setSelectedTransaction(transaction);
    setReceiptModalOpen(true);
  };

  const openDetail = (transaction) => {
    setSelectedTransaction(transaction);
    setDetailModalOpen(true);
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'completed' || s === 'selesai') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle className="w-3 h-3 text-emerald-600" />
          <span>Selesai</span>
        </span>
      );
    }
    if (s === 'pending' || s === 'menunggu') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>Menunggu</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <AlertCircle className="w-3 h-3 text-rose-600" />
        <span>{status || 'Dibatalkan'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Title & Stats Overview */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-emerald-900/10 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-emerald-100 uppercase tracking-wider mb-3">
            <ReceiptText className="w-3.5 h-3.5 text-emerald-300" />
            <span>Buku Catatan Tabungan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Riwayat Setoran Sampah
          </h1>
          <p className="mt-2 text-emerald-100 text-xs sm:text-sm leading-relaxed">
            Semua catatan penimbangan, rincian jenis sampah yang disetorkan, serta cetak struk digital Anda tersimpan dengan transparan dan aman.
          </p>
        </div>

        {/* Aggregate Mini Cards inside Header */}
        <div className="relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-emerald-600/50">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-emerald-200 uppercase font-semibold">Total Setoran</p>
              <p className="text-xl font-extrabold text-white mt-0.5">{transactions.length} Kali</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/30 flex items-center justify-center text-emerald-200">
              <RefreshCw className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-emerald-200 uppercase font-semibold">Total Bobot Terkelola</p>
              <p className="text-xl font-extrabold text-white mt-0.5">{formatWeight(totalWeight)}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/30 flex items-center justify-center text-emerald-200">
              <Scale className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-emerald-200 uppercase font-semibold">Total Saldo Terkumpul</p>
              <p className="text-xl font-extrabold text-emerald-200 mt-0.5 font-mono">
                {formatRupiah(totalEarnings)}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/30 flex items-center justify-center text-emerald-200">
              <Coins className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Decorative background elements */}
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari ID transaksi (TRX-...), jenis sampah, atau catatan..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Semua ({transactions.length})
          </button>
          <button
            onClick={() => setStatusFilter('COMPLETED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'COMPLETED'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Selesai
          </button>
          <button
            onClick={() => setStatusFilter('PENDING')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'PENDING'
                ? 'bg-amber-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Menunggu
          </button>
        </div>
      </div>

      {/* 3. Transaction List */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <Loading message="Memuat riwayat setoran nasabah..." />
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <ReceiptText className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Belum Ada Transaksi Ditemukan</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchTerm || statusFilter !== 'ALL'
              ? 'Tidak ada transaksi yang cocok dengan kata kunci atau filter status yang Anda pilih.'
              : 'Anda belum memiliki transaksi setoran sampah. Silakan kunjungi menu Katalog & Setor untuk mengajukan permohonan setoran pertama Anda!'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTransactions.map((trx) => {
            const itemCount = trx.items?.length || 0;
            return (
              <div
                key={trx.id}
                className="bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all group flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                {/* Left Info */}
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <ReceiptText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {trx.id}
                      </span>
                      {getStatusBadge(trx.status)}
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(trx.date || trx.created_at)}
                      </span>
                    </div>

                    {/* Items chips */}
                    <div className="flex items-center gap-1.5 flex-wrap mt-2">
                      {trx.items && trx.items.length > 0 ? (
                        trx.items.map((it, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px]"
                          >
                            <span className="font-medium">{it.waste_name}</span>
                            <span className="text-slate-400">({formatWeight(it.weight)})</span>
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500">Penyetoran material daur ulang</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Summary & Action Buttons */}
                <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <p className="text-[11px] text-slate-400 uppercase font-semibold">
                      {formatWeight(trx.total_weight)}
                    </p>
                    <p className="text-base font-extrabold text-emerald-700 font-mono">
                      +{formatRupiah(trx.total_amount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openDetail(trx)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Lihat Rincian Item"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Rincian</span>
                    </button>

                    <button
                      onClick={() => openReceipt(trx)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs shadow-emerald-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                      title="Cetak Struk Resmi"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Struk</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Detail Modal */}
      {detailModalOpen && selectedTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Rincian Transaksi</h3>
                  <p className="text-[11px] font-mono text-slate-500">{selectedTransaction.id}</p>
                </div>
              </div>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Tanggal</span>
                  <span className="font-semibold text-slate-800">
                    {formatDate(selectedTransaction.date || selectedTransaction.created_at)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Status</span>
                  <span>{getStatusBadge(selectedTransaction.status)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total Berat</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {formatWeight(selectedTransaction.total_weight)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total Saldo Diterima</span>
                  <span className="font-bold text-emerald-700 font-mono text-sm">
                    {formatRupiah(selectedTransaction.total_amount)}
                  </span>
                </div>
              </div>

              {/* Items Breakdown Table */}
              <div>
                <h4 className="font-bold text-slate-800 mb-2">Daftar Material Sampah</h4>
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Jenis Sampah</th>
                        <th className="py-2.5 px-3 text-right">Berat</th>
                        <th className="py-2.5 px-3 text-right">Harga/kg</th>
                        <th className="py-2.5 px-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {selectedTransaction.items && selectedTransaction.items.length > 0 ? (
                        selectedTransaction.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3">
                              <p className="font-bold text-slate-800">{item.waste_name}</p>
                              <span className="text-[10px] text-slate-400">{item.category_name}</span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-medium">
                              {formatWeight(item.weight)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                              {formatRupiah(item.price_per_kg)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                              {formatRupiah(item.subtotal)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="py-4 text-center text-slate-400">
                            Tidak ada item rincian.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedTransaction.notes && (
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 text-xs text-amber-800">
                  <span className="font-bold block mb-0.5">Catatan Petugas:</span>
                  <p>{selectedTransaction.notes}</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  setDetailModalOpen(false);
                  openReceipt(selectedTransaction);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Buka Struk Lengkap</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Thermal Receipt Printable Modal */}
      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        transaction={selectedTransaction}
      />
    </div>
  );
}
