import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Plus,
  Search,
  Filter,
  Calendar,
  Building2,
  Boxes,
  Scale,
  Receipt,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileText,
  Printer,
  Sparkles,
} from 'lucide-react';
import { treasurerAPI, wasteAPI } from '../services/api';
import { formatRupiah, formatWeight, formatDate } from '../utils/formatters';
import Loading from '../components/Loading';
import Modal from '../components/Modal';

export default function WasteSales() {
  const [salesList, setSalesList] = useState([]);
  const [pengepulList, setPengepulList] = useState([]);
  const [stockList, setStockList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [pengepulFilter, setPengepulFilter] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  // New Sale Form
  const [form, setForm] = useState({
    pengepul_id: '',
    waste_id: '',
    weight_kg: '',
    sell_price_per_kg: '',
    sale_date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const [salesRes, pengepulRes, stockRes] = await Promise.all([
        treasurerAPI.getSales(),
        treasurerAPI.getPengepul(),
        treasurerAPI.getWarehouseStock(),
      ]);

      if (salesRes.success) setSalesList(salesRes.data || []);
      if (pengepulRes.success) setPengepulList(pengepulRes.data || []);
      if (stockRes.success) setStockList(stockRes.data || []);
    } catch (err) {
      console.error('Error loading sales data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Selected waste stock helper
  const selectedStockItem = useMemo(() => {
    return stockList.find((s) => s.waste_id === form.waste_id);
  }, [stockList, form.waste_id]);

  // Live calculations for modal
  const weight = parseFloat(form.weight_kg) || 0;
  const sellPrice = parseInt(form.sell_price_per_kg, 10) || 0;
  const buyPrice = selectedStockItem ? parseInt(selectedStockItem.buy_price_per_kg, 10) : 0;
  const totalSaleAmount = Math.round(weight * sellPrice);
  const totalCogs = Math.round(weight * buyPrice);
  const grossProfit = totalSaleAmount - totalCogs;

  const filteredSales = useMemo(() => {
    return salesList.filter((s) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        (s.invoice_number && s.invoice_number.toLowerCase().includes(q)) ||
        (s.pengepul_name && s.pengepul_name.toLowerCase().includes(q)) ||
        (s.waste_name && s.waste_name.toLowerCase().includes(q)) ||
        (s.id && s.id.toLowerCase().includes(q));

      const matchPengepul =
        pengepulFilter === 'ALL' || s.pengepul_id === pengepulFilter;

      return matchSearch && matchPengepul;
    });
  }, [salesList, searchTerm, pengepulFilter]);

  // Aggregate Metrics
  const totalRevenue = useMemo(() => {
    return salesList.reduce((acc, s) => acc + (parseInt(s.total_sale_amount, 10) || 0), 0);
  }, [salesList]);

  const totalCogsSold = useMemo(() => {
    return salesList.reduce((acc, s) => acc + (parseInt(s.total_cogs, 10) || 0), 0);
  }, [salesList]);

  const totalGrossProfit = useMemo(() => {
    return salesList.reduce((acc, s) => acc + (parseInt(s.gross_profit, 10) || 0), 0);
  }, [salesList]);

  const totalWeightSold = useMemo(() => {
    return salesList.reduce((acc, s) => acc + (parseFloat(s.weight_kg) || 0), 0);
  }, [salesList]);

  const handleOpenCreateModal = () => {
    const firstStock = stockList.find((s) => parseFloat(s.current_stock_kg) > 0) || stockList[0] || {};
    const firstPengepul = pengepulList[0] || {};

    setForm({
      pengepul_id: firstPengepul.id || '',
      waste_id: firstStock.waste_id || '',
      weight_kg: firstStock.current_stock_kg ? Math.min(50, firstStock.current_stock_kg) : '',
      sell_price_per_kg: firstStock.est_sell_price_per_kg || 5000,
      sale_date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleWasteChange = (wasteId) => {
    const target = stockList.find((s) => s.waste_id === wasteId);
    setForm((prev) => ({
      ...prev,
      waste_id: wasteId,
      sell_price_per_kg: target?.est_sell_price_per_kg || prev.sell_price_per_kg,
    }));
  };

  const handleSubmitSale = async (e) => {
    e.preventDefault();
    if (!form.pengepul_id || !form.waste_id || weight <= 0 || sellPrice <= 0) {
      setErrorMessage('Pengepul, jenis sampah, berat (kg), dan harga jual per kg wajib diisi dengan benar.');
      return;
    }

    const availableKg = parseFloat(selectedStockItem?.current_stock_kg) || 0;
    if (weight > availableKg) {
      setErrorMessage(`Berat yang dijual (${weight} kg) melebihi stok gudang yang tersedia (${availableKg} kg).`);
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await treasurerAPI.createSale(form);
      if (res.success) {
        setIsModalOpen(false);
        setSuccessBanner(res.message);
        loadData(true);
        setTimeout(() => setSuccessBanner(''), 7000);
      } else {
        setErrorMessage(res.message || 'Gagal mencatat transaksi penjualan.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem saat menyimpan penjualan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 text-purple-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
            <span>Komersialisasi & Penjualan Sampah</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Penjualan Stok Sampah ke Pengepul
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Catat penjualan komoditas sampah terpilah kepada mitra industri, potong otomatis stok gudang, dan hitung laba kotor secara transparan.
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
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Catat Penjualan ke Pengepul</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs sm:text-sm font-semibold">{successBanner}</p>
        </div>
      )}

      {/* 4 Financial Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Penerimaan Penjualan</span>
            <p className="text-2xl font-black text-slate-900 font-mono mt-0.5">{formatRupiah(totalRevenue)}</p>
            <span className="text-[11px] text-emerald-600 font-semibold block mt-1">Omzet kotor dari pengepul</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Modal Beli (HPP)</span>
            <p className="text-2xl font-black text-blue-600 font-mono mt-0.5">{formatRupiah(totalCogsSold)}</p>
            <span className="text-[11px] text-slate-500 block mt-1">Biaya tabungan nasabah</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Laba Kotor Penjualan</span>
            <p className="text-2xl font-black text-purple-700 font-mono mt-0.5">+{formatRupiah(totalGrossProfit)}</p>
            <span className="text-[11px] text-purple-600 font-semibold block mt-1">Selisih harga jual vs beli</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Bobot Terjual</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{formatWeight(totalWeightSold)}</p>
            <span className="text-[11px] text-slate-500 block mt-1">{salesList.length} Transaksi Faktur</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Scale className="w-5 h-5" />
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
            placeholder="Cari no faktur (INV-SLS-...), nama mitra pengepul, atau jenis sampah..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={pengepulFilter}
          onChange={(e) => setPengepulFilter(e.target.value)}
          className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="ALL">Semua Mitra Pengepul</option>
          {pengepulList.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Sales Transactions Table */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <Loading message="Memuat riwayat transaksi penjualan sampah..." />
        </div>
      ) : filteredSales.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-md mx-auto">
          <TrendingUp className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Belum Ada Transaksi Penjualan</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Catat penjualan komoditas sampah gudang ke pengepul untuk menghasilkan pendapatan bank sampah.
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs"
          >
            + Catat Penjualan
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200/80">
                <tr>
                  <th className="py-3.5 px-4">Faktur / Tanggal</th>
                  <th className="py-3.5 px-3">Mitra Pengepul</th>
                  <th className="py-3.5 px-3">Komoditas Sampah</th>
                  <th className="py-3.5 px-3 text-right">Berat Terjual</th>
                  <th className="py-3.5 px-3 text-right">Harga Jual/kg</th>
                  <th className="py-3.5 px-3 text-right">Total Penjualan</th>
                  <th className="py-3.5 px-3 text-right">HPP Modal</th>
                  <th className="py-3.5 px-4 text-right">Laba Kotor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-slate-900 block text-xs">{s.invoice_number}</span>
                      <span className="text-[10px] text-slate-400">{formatDate(s.sale_date)}</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-slate-800 text-xs">{s.pengepul_name}</p>
                      <span className="text-[10px] text-slate-400 font-mono">{s.pengepul_id}</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-semibold text-slate-800">{s.waste_name}</p>
                      <span className="text-[10px] text-slate-500">{s.category_name}</span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                      {formatWeight(s.weight_kg)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      {formatRupiah(s.sell_price_per_kg)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-black text-slate-900 text-xs sm:text-sm">
                      {formatRupiah(s.total_sale_amount)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-500 text-[11px]">
                      {formatRupiah(s.total_cogs)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-black text-emerald-700 text-xs sm:text-sm">
                      +{formatRupiah(s.gross_profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record New Sale Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Catat Transaksi Penjualan ke Pengepul"
          size="lg"
        >
          <form onSubmit={handleSubmitSale} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Mitra Pengepul Tujuan <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.pengepul_id}
                  onChange={(e) => setForm({ ...form, pengepul_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Pilih Mitra Pengepul --</option>
                  {pengepulList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.accepted_materials})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Transaksi Penjualan
                </label>
                <input
                  type="date"
                  required
                  value={form.sale_date}
                  onChange={(e) => setForm({ ...form, sale_date: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Jenis Komoditas Sampah Gudang <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.waste_id}
                  onChange={(e) => handleWasteChange(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Pilih Jenis Sampah Gudang --</option>
                  {stockList.map((stk) => (
                    <option key={stk.waste_id} value={stk.waste_id}>
                      {stk.waste_name} [Stok Tersedia: {stk.current_stock_kg} kg] (HPP Beli: Rp {stk.buy_price_per_kg}/kg)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Jumlah Berat Dijual (kg) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={form.weight_kg}
                    onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                    placeholder="0.0"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    kg
                  </span>
                </div>
                {selectedStockItem && (
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Maksimal stok tersedia di gudang: <strong>{selectedStockItem.current_stock_kg} kg</strong>
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Harga Jual ke Pengepul (Rp/kg) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min="100"
                    required
                    value={form.sell_price_per_kg}
                    onChange={(e) => setForm({ ...form, sell_price_per_kg: e.target.value })}
                    placeholder="Contoh: 6200"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                {selectedStockItem && (
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Modal beli dari nasabah: {formatRupiah(selectedStockItem.buy_price_per_kg)}/kg
                  </span>
                )}
              </div>
            </div>

            {/* Live Calculation Preview Card */}
            <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200 space-y-2 text-xs">
              <span className="text-[11px] font-bold uppercase text-emerald-900 block border-b border-emerald-200 pb-1">
                Kalkulasi Finansial Penjualan Otomatis:
              </span>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <span className="text-[10px] text-slate-500 block">Total Penerimaan (Omzet)</span>
                  <span className="font-mono font-black text-slate-900 text-sm block">
                    {formatRupiah(totalSaleAmount)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Total Modal Beli (HPP)</span>
                  <span className="font-mono font-bold text-slate-600 text-sm block">
                    {formatRupiah(totalCogs)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-800 font-bold block">Estimasi Laba Kotor</span>
                  <span className="font-mono font-black text-emerald-700 text-sm block">
                    +{formatRupiah(grossProfit)}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan Transaksi / Nomor DO
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Misal: Truk Colt Diesel armada pembeli, nota timbangan No. 892..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
              />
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
                <span>{submitting ? 'Menyimpan...' : 'Konfirmasi Penjualan & Potong Stok'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
