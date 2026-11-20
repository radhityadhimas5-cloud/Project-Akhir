import React, { useState, useEffect, useMemo } from 'react';
import {
  Boxes,
  Package,
  Scale,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Search,
  Filter,
  RefreshCw,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Warehouse,
} from 'lucide-react';
import { staffAPI, treasurerAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatRupiah, formatWeight, formatDate } from '../utils/formatters';
import Loading from '../components/Loading';

export default function WarehouseStock() {
  const [stockList, setStockList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const { isBendahara, isAdmin } = useAuth();

  const loadStock = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      // Both staff and treasurer API have getWarehouseStock
      const res = isBendahara || isAdmin
        ? await treasurerAPI.getWarehouseStock()
        : await staffAPI.getWarehouseStock();

      if (res.success && Array.isArray(res.data)) {
        setStockList(res.data);
      }
    } catch (err) {
      console.error('Failed to load warehouse stock:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStock();
  }, []);

  const categories = useMemo(() => {
    const set = new Set();
    stockList.forEach((s) => {
      if (s.category_name) set.add(s.category_name);
    });
    return Array.from(set);
  }, [stockList]);

  const filteredStock = useMemo(() => {
    return stockList.filter((s) => {
      const searchLower = searchTerm.toLowerCase();
      const matchSearch =
        (s.waste_name && s.waste_name.toLowerCase().includes(searchLower)) ||
        (s.category_name && s.category_name.toLowerCase().includes(searchLower)) ||
        (s.waste_id && s.waste_id.toLowerCase().includes(searchLower));

      const matchCat =
        categoryFilter === 'ALL' || s.category_name === categoryFilter;

      return matchSearch && matchCat;
    });
  }, [stockList, searchTerm, categoryFilter]);

  // Aggregate stats
  const totalStockKg = useMemo(() => {
    return stockList.reduce((acc, s) => acc + (parseFloat(s.current_stock_kg) || 0), 0);
  }, [stockList]);

  const totalInKg = useMemo(() => {
    return stockList.reduce((acc, s) => acc + (parseFloat(s.total_in_kg) || 0), 0);
  }, [stockList]);

  const totalOutKg = useMemo(() => {
    return stockList.reduce((acc, s) => acc + (parseFloat(s.total_out_kg) || 0), 0);
  }, [stockList]);

  const totalInventoryValue = useMemo(() => {
    return stockList.reduce((acc, s) => {
      const kg = parseFloat(s.current_stock_kg) || 0;
      const buyPrice = parseInt(s.buy_price_per_kg, 10) || 0;
      return acc + Math.round(kg * buyPrice);
    }, 0);
  }, [stockList]);

  const getStockStatusBadge = (kg) => {
    if (kg >= 50) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Siap Jual ke Pengepul</span>
        </span>
      );
    }
    if (kg > 10) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <Package className="w-3 h-3 text-blue-600" />
          <span>Tersedia</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <AlertTriangle className="w-3 h-3 text-amber-600" />
        <span>Stok Menipis</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Warehouse className="w-3.5 h-3.5 text-emerald-600" />
            <span>Inventaris Gudang Bank Sampah</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Stok Sampah Terpilah di Gudang
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Monitoring stok riil dari hasil penimbangan nasabah oleh petugas, serta riwayat barang keluar yang siap dijual ke pengepul.
          </p>
        </div>

        <button
          onClick={() => loadStock(true)}
          disabled={refreshing}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer self-start md:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Perbarui Stok</span>
        </button>
      </div>

      {/* 4 KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Stok Tersedia</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{formatWeight(totalStockKg)}</p>
            <span className="text-[11px] text-emerald-600 font-semibold block mt-1">Siap disortir & dipress</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Masuk (Inbound)</span>
            <p className="text-2xl font-extrabold text-blue-600 mt-0.5">{formatWeight(totalInKg)}</p>
            <span className="text-[11px] text-slate-500 block mt-1 flex items-center gap-1">
              <ArrowDownRight className="w-3.5 h-3.5 text-blue-600" /> Hasil setoran nasabah
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Keluar (Outbound)</span>
            <p className="text-2xl font-extrabold text-purple-600 mt-0.5">{formatWeight(totalOutKg)}</p>
            <span className="text-[11px] text-slate-500 block mt-1 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-purple-600" /> Terjual ke pengepul
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Estimasi Nilai Modal Stok</span>
            <p className="text-xl font-extrabold text-emerald-700 font-mono mt-0.5">{formatRupiah(totalInventoryValue)}</p>
            <span className="text-[11px] text-slate-500 block mt-1">Berdasarkan HPP beli nasabah</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari jenis sampah (PET, Kardus, Seng, Alumunium, Minyak)..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stock Table */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <Loading message="Memuat data stok gudang..." />
        </div>
      ) : filteredStock.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-md mx-auto">
          <Boxes className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Tidak Ada Data Stok</h3>
          <p className="text-xs text-slate-500 mt-1">
            Tidak ada jenis sampah yang cocok dengan filter atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200/80">
                <tr>
                  <th className="py-3.5 px-4">Jenis Sampah</th>
                  <th className="py-3.5 px-3">Kategori</th>
                  <th className="py-3.5 px-3 text-right">Harga Beli/kg</th>
                  <th className="py-3.5 px-3 text-right">Est. Harga Jual/kg</th>
                  <th className="py-3.5 px-3 text-right">Total Masuk</th>
                  <th className="py-3.5 px-3 text-right">Total Terjual</th>
                  <th className="py-3.5 px-4 text-right">Stok Gudang</th>
                  <th className="py-3.5 px-4 text-center">Status Stok</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredStock.map((item) => {
                  const currentKg = parseFloat(item.current_stock_kg) || 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 text-xs sm:text-sm">{item.waste_name}</p>
                        <span className="font-mono text-[10px] text-slate-400">{item.waste_id}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px] font-semibold">
                          {item.category_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-medium text-slate-600">
                        {formatRupiah(item.buy_price_per_kg)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-emerald-700">
                        {formatRupiah(item.est_sell_price_per_kg)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-blue-600">
                        +{formatWeight(item.total_in_kg)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-purple-600">
                        -{formatWeight(item.total_out_kg)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 text-sm">
                        {formatWeight(currentKg)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {getStockStatusBadge(currentKg)}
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
  );
}
