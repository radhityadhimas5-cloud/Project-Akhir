import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  DollarSign,
  Plus,
  Search,
  Filter,
  Calendar,
  FileText,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Truck,
  Users2,
  Building,
  Zap,
  Wrench,
  Receipt,
} from 'lucide-react';
import { treasurerAPI } from '../services/api';
import { formatRupiah, formatDate } from '../utils/formatters';
import Loading from '../components/Loading';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function OperationalExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  const [form, setForm] = useState({
    category: 'Transportasi & BBM',
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
    description: '',
    payment_method: 'Kas Tunai',
    receipt_ref: '',
  });

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await treasurerAPI.getExpenses();
      if (res.success && Array.isArray(res.data)) {
        setExpenses(res.data);
      }
    } catch (err) {
      console.error('Error loading expenses:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const categories = [
    'Transportasi & BBM',
    'Tenaga Kerja / Sortir',
    'Sewa & Pemeliharaan Gudang',
    'Listrik & Air',
    'Alat & Perlengkapan',
    'Lainnya',
  ];

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        (e.description && e.description.toLowerCase().includes(q)) ||
        (e.receipt_ref && e.receipt_ref.toLowerCase().includes(q)) ||
        (e.id && e.id.toLowerCase().includes(q));

      const matchCat =
        categoryFilter === 'ALL' || e.category === categoryFilter;

      return matchSearch && matchCat;
    });
  }, [expenses, searchTerm, categoryFilter]);

  const totalExpenseAmount = useMemo(() => {
    return expenses.reduce((acc, e) => acc + (parseInt(e.amount, 10) || 0), 0);
  }, [expenses]);

  const handleOpenCreate = () => {
    setForm({
      category: 'Transportasi & BBM',
      amount: '',
      expense_date: new Date().toISOString().split('T')[0],
      description: '',
      payment_method: 'Kas Tunai',
      receipt_ref: `KWT-${Date.now().toString().slice(-5)}`,
    });
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleOpenDelete = (exp) => {
    setSelectedExpense(exp);
    setIsDeleteOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || parseInt(form.amount, 10) <= 0 || !form.description.trim()) {
      setErrorMessage('Nominal biaya dan keterangan pengeluaran wajib diisi.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await treasurerAPI.createExpense(form);
      if (res.success) {
        setIsModalOpen(false);
        setSuccessBanner(res.message);
        loadData(true);
        setTimeout(() => setSuccessBanner(''), 6000);
      } else {
        setErrorMessage(res.message || 'Gagal menyimpan pengeluaran.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem saat menyimpan pengeluaran.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedExpense) return;
    try {
      const res = await treasurerAPI.deleteExpense(selectedExpense.id);
      if (res.success) {
        setIsDeleteOpen(false);
        setSuccessBanner(res.message);
        loadData(true);
        setTimeout(() => setSuccessBanner(''), 6000);
      }
    } catch (err) {
      alert(err.message || 'Gagal menghapus pengeluaran.');
    }
  };

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'Transportasi & BBM':
        return <Truck className="w-4 h-4 text-emerald-600" />;
      case 'Tenaga Kerja / Sortir':
        return <Users2 className="w-4 h-4 text-blue-600" />;
      case 'Sewa & Pemeliharaan Gudang':
        return <Building className="w-4 h-4 text-amber-600" />;
      case 'Listrik & Air':
        return <Zap className="w-4 h-4 text-yellow-600" />;
      case 'Alat & Perlengkapan':
        return <Wrench className="w-4 h-4 text-teal-600" />;
      default:
        return <Receipt className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-50 text-rose-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Wallet className="w-3.5 h-3.5 text-rose-600" />
            <span>Manajemen Pengeluaran Kas</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Biaya Operasional Bank Sampah
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pencatatan rincian biaya penjemputan armada, upah tenaga pemilah, listrik, sewa gudang, dan pemeliharaan untuk perhitungan laba bersih.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
            title="Muat Ulang"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Catat Biaya Operasional</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs sm:text-sm font-semibold">{successBanner}</p>
        </div>
      )}

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Biaya Operasional</span>
            <p className="text-2xl font-black text-rose-600 font-mono mt-0.5">{formatRupiah(totalExpenseAmount)}</p>
            <span className="text-[11px] text-slate-500 block mt-1">Pengurang laba bersih kas</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Jumlah Bukti Pengeluaran</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{expenses.length} Kwitansi</p>
            <span className="text-[11px] text-slate-500 block mt-1">Tersimpan di buku kas</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Rata-rata Pengeluaran</span>
            <p className="text-xl font-black text-slate-800 font-mono mt-0.5">
              {formatRupiah(expenses.length > 0 ? Math.round(totalExpenseAmount / expenses.length) : 0)}
            </p>
            <span className="text-[11px] text-slate-500 block mt-1">Per transaksi kwitansi</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari uraian pengeluaran, nomor bukti kwitansi..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="ALL">Semua Kategori Biaya</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Expenses Table */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <Loading message="Memuat catatan biaya operasional..." />
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-md mx-auto">
          <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Belum Ada Biaya Operasional</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Catat pengeluaran operasional bank sampah untuk memantau arus kas secara akurat.
          </p>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs"
          >
            + Catat Biaya
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200/80">
                <tr>
                  <th className="py-3.5 px-4">ID / Tanggal</th>
                  <th className="py-3.5 px-3">Kategori Biaya</th>
                  <th className="py-3.5 px-3">Uraian Keterangan</th>
                  <th className="py-3.5 px-3">No. Kwitansi / Struk</th>
                  <th className="py-3.5 px-3">Metode Bayar</th>
                  <th className="py-3.5 px-4 text-right">Nominal Pengeluaran</th>
                  <th className="py-3.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-slate-900 block text-xs">{exp.id}</span>
                      <span className="text-[10px] text-slate-400">{formatDate(exp.expense_date)}</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700 text-xs font-semibold">
                        {getCategoryIcon(exp.category)}
                        <span>{exp.category}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-3 max-w-xs">
                      <p className="font-medium text-slate-800">{exp.description}</p>
                      <span className="text-[10px] text-slate-400">Dicatat: {exp.recorded_by}</span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-600 text-xs">
                      {exp.receipt_ref || '-'}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600">
                        {exp.payment_method}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-black text-rose-600 text-sm">
                      -{formatRupiah(exp.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleOpenDelete(exp)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Hapus Pengeluaran"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Catat Biaya Operasional Baru"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kategori Pengeluaran <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Pengeluaran <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={form.expense_date}
                  onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nominal Biaya (Rp) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min="1000"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="Contoh: 150000"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Kas Tunai">Kas Tunai (Petty Cash)</option>
                  <option value="Transfer Bank">Transfer Rekening Bank</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Uraian / Keterangan Biaya <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Misal: Pembelian solar armada penjemputan sampah wilayah Jaksel..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor Bukti Kwitansi / Struk (Opsional)
                </label>
                <input
                  type="text"
                  value={form.receipt_ref}
                  onChange={(e) => setForm({ ...form, receipt_ref: e.target.value })}
                  placeholder="KWT-2026-089"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/25 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Hapus Biaya Operasional"
        message={`Apakah Anda yakin ingin menghapus catatan biaya "${selectedExpense?.description}" senilai ${formatRupiah(selectedExpense?.amount)}?`}
        confirmText="Hapus Pengeluaran"
        cancelText="Batal"
        type="danger"
      />
    </div>
  );
}
