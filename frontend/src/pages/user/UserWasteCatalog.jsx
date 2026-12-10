import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Recycle,
  Search,
  Filter,
  Plus,
  Truck,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Info,
  Scale,
  Leaf,
  Layers,
  ArrowRight,
  Camera,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { wasteAPI, categoryAPI, userPortalAPI } from '../../services/api';
import Loading from '../../components/Loading';
import Modal from '../../components/Modal';
import WasteDepositMap, { DEPOSIT_LOCATIONS } from '../../components/WasteDepositMap';
import WasteScannerModal from '../../components/WasteScannerModal';
import { formatRupiah } from '../../utils/formatters';

export default function UserWasteCatalog() {
  const [wasteItems, setWasteItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Deposit Request Modal State
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedWaste, setScannedWaste] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [depositForm, setDepositForm] = useState({
    type: 'Penjemputan (Pick Up)',
    category_id: '',
    estimated_weight: 10,
    pickup_date: '',
    pickup_time: '09:00 - 12:00 WIB',
    address: '',
    notes: '',
  });

  const location = useLocation();

  useEffect(() => {
    async function loadCatalog() {
      setLoading(true);
      try {
        const [wasteRes, catRes, userRes] = await Promise.all([
          wasteAPI.getAll(),
          categoryAPI.getAll(),
          userPortalAPI.getDashboard(),
        ]);
        if (wasteRes.success) setWasteItems(wasteRes.data || []);
        if (catRes.success) setCategories(catRes.data || []);
        if (userRes.success && userRes.data?.user) {
          setDepositForm((prev) => ({
            ...prev,
            address: userRes.data.user.address || '',
          }));
        }
      } catch (err) {
        console.error('Failed to load waste catalog:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCatalog();
  }, []);

  // Check if ?action=deposit was passed in URL query
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'deposit') {
      setIsDepositModalOpen(true);
    }
  }, [location.search]);

  const handleOpenDepositModal = (preferredCategoryId = '') => {
    setDepositForm((prev) => ({
      ...prev,
      category_id: preferredCategoryId || (categories[0]?.id || ''),
      pickup_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    }));
    setSuccessMessage('');
    setErrorMessage('');
    setIsDepositModalOpen(true);
  };

  const handleScanComplete = (result) => {
    setScannedWaste(result);
    setSuccessMessage('');
    setErrorMessage('');

    // Auto-match category from scan result
    if (result?.category && categories.length > 0) {
      const catLower = result.category.toLowerCase();
      const matchedCat = categories.find((c) => {
        const nameLower = c.name.toLowerCase();
        return nameLower.includes(catLower) || catLower.includes(nameLower);
      });
      if (matchedCat) {
        setDepositForm((prev) => ({
          ...prev,
          category_id: matchedCat.id,
        }));
      }
    }

    // Open deposit modal to complete submission
    setIsDepositModalOpen(true);
  };

  const handleSubmitDeposit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!depositForm.address.trim()) {
      setErrorMessage('Alamat lokasi wajib diisi.');
      return;
    }
    if (!depositForm.pickup_date) {
      setErrorMessage('Pilih tanggal rencana penyetoran / penjemputan.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await userPortalAPI.createDepositRequest(depositForm);
      if (res.success) {
        setSuccessMessage('Permohonan setor sampah berhasil dikirim! Tim SampahPay akan segera memverifikasi dan menghubungi Anda.');
        setTimeout(() => {
          setIsDepositModalOpen(false);
          setSuccessMessage('');
        }, 2500);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Gagal mengajukan permohonan setor sampah.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredWaste = wasteItems.filter((item) => {
    const matchCategory = selectedCategory === 'all' || item.category_id === selectedCategory;
    const matchSearch =
      searchQuery === '' ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.category_name && item.category_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCategory && matchSearch;
  });

  if (loading) {
    return <Loading message="Memuat katalog harga jenis sampah..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
            <Recycle className="w-3.5 h-3.5 text-emerald-600" />
            <span>Katalog & Acuan Standar Harga</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Katalog Sampah Daur Ulang
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl leading-relaxed">
            Periksa kategori sampah yang diterima oleh Bank Sampah SampahPay, standar kondisi pemilahan, dan acuan harga per kilogram (Rp/kg).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsScannerOpen(true)}
            className="px-4 py-3 bg-white border border-emerald-300 hover:bg-emerald-50 active:scale-95 text-emerald-700 font-bold rounded-2xl text-xs sm:text-sm shadow-xs transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4 text-emerald-600" />
            <span>Scan Kelayakan Sampah</span>
          </button>

          <button
            onClick={() => handleOpenDepositModal()}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-2xl text-xs sm:text-sm shadow-sm shadow-emerald-600/30 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Ajukan Setor Sampah</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama sampah (misal: botol, kardus)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/20 font-medium"
          />
        </div>

        {/* Quick Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            Semua ({wasteItems.length})
          </button>
          {categories.map((c) => {
            const count = wasteItems.filter((w) => w.category_id === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  selectedCategory === c.id
                    ? 'bg-emerald-600 text-white shadow-xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: c.color || '#10B981' }}
                />
                <span>{c.name}</span>
                {count > 0 && <span className="opacity-70 text-[10px]">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Waste Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredWaste.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                  style={{
                    backgroundColor: `${item.category_color || '#10B981'}18`,
                    color: item.category_color || '#10B981',
                  }}
                >
                  {item.category_name}
                </span>
                <span className="text-[10px] font-mono text-slate-400">{item.id}</span>
              </div>

              <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors mb-1.5">
                {item.name}
              </h3>

              <p className="text-xs text-slate-500 leading-relaxed line-clamp-3 mb-4">
                {item.description || 'Kondisi bersih, dipilah dari material organik dan kontaminan basah.'}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Acuan Harga Beli</span>
                <span className="text-base font-black text-emerald-700 font-mono">
                  {formatRupiah(item.price_per_kg)} <span className="text-xs font-normal text-slate-500">/ kg</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleOpenDepositModal(item.category_id)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Setor Ini</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Titik Lokasi Penyetoran Sampah (Interactive Map) */}
      <div className="mt-8">
        <WasteDepositMap />
      </div>

      {/* Deposit Request Modal */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Formulir Permohonan Setor Sampah"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmitDeposit} className="space-y-4">
          {successMessage && (
            <div className="p-3.5 bg-emerald-100 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* AI Kelayakan Scan Verification Box */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              scannedWaste
                ? scannedWaste.verdict === 'LAYAK'
                  ? 'bg-emerald-50/90 border-emerald-300'
                  : scannedWaste.verdict === 'PERLU_TINDAKAN'
                  ? 'bg-amber-50/90 border-amber-300'
                  : 'bg-rose-50/90 border-rose-300'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                    scannedWaste
                      ? scannedWaste.verdict === 'LAYAK'
                        ? 'bg-emerald-600 text-white'
                        : scannedWaste.verdict === 'PERLU_TINDAKAN'
                        ? 'bg-amber-500 text-white'
                        : 'bg-rose-600 text-white'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900">
                      {scannedWaste ? scannedWaste.verdict_label : 'Cek Kelayakan Sampah (AI Scanner)'}
                    </h4>
                    {scannedWaste && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          scannedWaste.verdict === 'LAYAK'
                            ? 'bg-emerald-600 text-white'
                            : scannedWaste.verdict === 'PERLU_TINDAKAN'
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {scannedWaste.verdict}
                      </span>
                    )}
                  </div>

                  {scannedWaste ? (
                    <div className="mt-1 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-800">
                        {scannedWaste.item_name} • Kebersihan: {scannedWaste.cleanliness_score}%
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {scannedWaste.verdict_message}
                      </p>
                      {scannedWaste.preparation_tips && scannedWaste.preparation_tips.length > 0 && (
                        <div className="text-[10px] text-emerald-900 font-medium pt-0.5">
                          💡 Tips: {scannedWaste.preparation_tips[0]}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Pindai sampah Anda dengan kamera untuk memastikan sampah bersih & memenuhi syarat sebelum disetor.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{scannedWaste ? 'Scan Ulang' : 'Pindai Sampah'}</span>
              </button>
            </div>
          </div>

          {/* Service Type Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Pilihan Metode Setor *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDepositForm({ ...depositForm, type: 'Penjemputan (Pick Up)' })}
                className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                  depositForm.type.includes('Pick Up')
                    ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-bold'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <Truck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs block font-bold">Pick Up (Jemput)</span>
                  <span className="text-[10px] text-slate-500 font-normal">Armada datang ke lokasi</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDepositForm({ ...depositForm, type: 'Setor Mandiri (Drop Off)' })}
                className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                  depositForm.type.includes('Drop Off')
                    ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-bold'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <MapPin className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs block font-bold">Drop Off (Mandiri)</span>
                  <span className="text-[10px] text-slate-500 font-normal">Antar ke bank sampah</span>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kategori Sampah Dominan *
              </label>
              <select
                value={depositForm.category_id}
                onChange={(e) => setDepositForm({ ...depositForm, category_id: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
              >
                <option value="">Semua Campuran Terpilah</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Perkiraan Berat Total (kg) *
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={depositForm.estimated_weight}
                onChange={(e) => setDepositForm({ ...depositForm, estimated_weight: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rencana Tanggal *
              </label>
              <input
                type="date"
                required
                value={depositForm.pickup_date}
                onChange={(e) => setDepositForm({ ...depositForm, pickup_date: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Waktu Pelayanan
              </label>
              <select
                value={depositForm.pickup_time}
                onChange={(e) => setDepositForm({ ...depositForm, pickup_time: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
              >
                <option value="09:00 - 12:00 WIB">Pagi (09:00 - 12:00 WIB)</option>
                <option value="13:00 - 16:00 WIB">Siang (13:00 - 16:00 WIB)</option>
                <option value="16:00 - 18:00 WIB">Sore (16:00 - 18:00 WIB)</option>
              </select>
            </div>
          </div>

          {depositForm.type.includes('Drop Off') && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pilih Titik Lokasi Bank Sampah Tujuan Drop-Off
              </label>
              <select
                onChange={(e) => {
                  const loc = DEPOSIT_LOCATIONS.find((l) => l.id === e.target.value);
                  if (loc) {
                    setDepositForm({ ...depositForm, address: `${loc.name} (${loc.address})` });
                  }
                }}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              >
                <option value="">-- Rekomendasi Lokasi Drop-Off --</option>
                {DEPOSIT_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} — {loc.openHours.split('|')[0]}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {depositForm.type.includes('Drop Off') ? 'Lokasi Bank Sampah Tujuan *' : 'Alamat Penjemputan Armada *'}
            </label>
            <textarea
              rows="2"
              required
              value={depositForm.address}
              onChange={(e) => setDepositForm({ ...depositForm, address: e.target.value })}
              placeholder={
                depositForm.type.includes('Drop Off')
                  ? 'Contoh: Bank Sampah Induk SampahPay PENS Sukolilo Surabaya...'
                  : 'Tuliskan alamat lengkap rumah/kantor untuk penjemputan armada...'
              }
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={depositForm.notes}
              onChange={(e) => setDepositForm({ ...depositForm, notes: e.target.value })}
              placeholder="Contoh: Sampah sudah dipres rapi di garasi depan..."
              className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsDepositModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Kirim Permohonan Setor</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Waste Scanner Modal for Pre-Deposit Verification */}
      <WasteScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanComplete={handleScanComplete}
      />
    </div>
  );
}
