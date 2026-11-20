import React, { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  MapPin,
  Calendar,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  Clock3,
  AlertCircle,
  XCircle,
  Plus,
  Scale,
  DollarSign,
  ReceiptText,
  Eye,
  RefreshCw,
  User,
  Phone,
  FileText,
  Printer,
  ChevronRight,
  Boxes,
  Sparkles,
} from 'lucide-react';
import { staffAPI, wasteAPI, categoryAPI } from '../services/api';
import { formatRupiah, formatWeight, formatDate, formatDateTime } from '../utils/formatters';
import Loading from '../components/Loading';
import Modal from '../components/Modal';
import ReceiptModal from '../components/ReceiptModal';

export default function DepositRequests() {
  const [requests, setRequests] = useState([]);
  const [wasteItems, setWasteItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Modals state
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isWeighModalOpen, setIsWeighModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [verifiedTransaction, setVerifiedTransaction] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // Schedule Form
  const [scheduleForm, setScheduleForm] = useState({
    status: 'Disetujui',
    pickup_date: '',
    pickup_time: '09:00 - 12:00 WIB',
    admin_notes: '',
  });

  // Weighing & Verification Form State
  const [weighItems, setWeighItems] = useState([
    { waste_id: '', weight: '', price_per_kg: 0 },
  ]);
  const [weighNotes, setWeighNotes] = useState('');
  const [submittingWeigh, setSubmittingWeigh] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const [reqRes, wasteRes, catRes] = await Promise.all([
        staffAPI.getDepositRequests(),
        wasteAPI.getAll(),
        categoryAPI.getAll(),
      ]);

      if (reqRes.success) setRequests(reqRes.data || []);
      if (wasteRes.success) setWasteItems(wasteRes.data || []);
      if (catRes.success) setCategories(catRes.data || []);
    } catch (err) {
      console.error('Error loading deposit requests:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Waste price map
  const wasteMap = useMemo(() => {
    const map = {};
    wasteItems.forEach((w) => {
      map[w.id] = w;
    });
    return map;
  }, [wasteItems]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const searchLower = searchTerm.toLowerCase();
      const matchSearch =
        (r.id && r.id.toLowerCase().includes(searchLower)) ||
        (r.customer_name && r.customer_name.toLowerCase().includes(searchLower)) ||
        (r.address && r.address.toLowerCase().includes(searchLower)) ||
        (r.category_name && r.category_name.toLowerCase().includes(searchLower));

      const matchStatus =
        statusFilter === 'ALL' ||
        (r.status || '').toLowerCase() === statusFilter.toLowerCase();

      const matchType =
        typeFilter === 'ALL' ||
        (r.type || '').toLowerCase().includes(typeFilter.toLowerCase());

      return matchSearch && matchStatus && matchType;
    });
  }, [requests, searchTerm, statusFilter, typeFilter]);

  // Aggregate stats
  const pendingCount = requests.filter((r) =>
    ['menunggu konfirmasi', 'menunggu'].includes((r.status || '').toLowerCase())
  ).length;

  const scheduledCount = requests.filter((r) =>
    ['disetujui', 'dalam proses'].includes((r.status || '').toLowerCase())
  ).length;

  const completedCount = requests.filter((r) =>
    ['selesai', 'completed'].includes((r.status || '').toLowerCase())
  ).length;

  // Actions
  const handleOpenSchedule = (req) => {
    setSelectedRequest(req);
    setScheduleForm({
      status: req.status === 'Menunggu Konfirmasi' ? 'Disetujui' : req.status,
      pickup_date: req.pickup_date || new Date().toISOString().split('T')[0],
      pickup_time: req.pickup_time || '09:00 - 12:00 WIB',
      admin_notes: req.admin_notes || '',
    });
    setIsScheduleModalOpen(true);
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;

    try {
      const res = await staffAPI.updateRequestStatus(selectedRequest.id, scheduleForm);
      if (res.success) {
        setSuccessBanner(`Pengajuan ${selectedRequest.id} berhasil diperbarui.`);
        setIsScheduleModalOpen(false);
        loadData(true);
        setTimeout(() => setSuccessBanner(''), 6000);
      }
    } catch (err) {
      alert(err.message || 'Gagal memperbarui status pengajuan.');
    }
  };

  const handleOpenWeigh = (req) => {
    setSelectedRequest(req);
    setErrorMessage('');
    // Prefill first item if wasteItems exist
    const defaultWaste = wasteItems[0] || {};
    setWeighItems([
      {
        waste_id: defaultWaste.id || '',
        weight: req.estimated_weight || 5,
        price_per_kg: defaultWaste.price_per_kg || 4000,
      },
    ]);
    setWeighNotes(`Penyetoran dari permohonan ${req.id} (${req.type}).`);
    setIsWeighModalOpen(true);
  };

  const handleWeighItemChange = (index, field, value) => {
    setWeighItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      if (field === 'waste_id') {
        const wasteObj = wasteMap[value];
        if (wasteObj) {
          updated[index].price_per_kg = wasteObj.price_per_kg || 3000;
        }
      }
      return updated;
    });
  };

  const handleAddWeighItem = () => {
    const defaultWaste = wasteItems[0] || {};
    setWeighItems((prev) => [
      ...prev,
      {
        waste_id: defaultWaste.id || '',
        weight: '',
        price_per_kg: defaultWaste.price_per_kg || 4000,
      },
    ]);
  };

  const handleRemoveWeighItem = (index) => {
    if (weighItems.length <= 1) return;
    setWeighItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const totalCalculatedWeight = useMemo(() => {
    return weighItems.reduce((acc, it) => acc + (parseFloat(it.weight) || 0), 0);
  }, [weighItems]);

  const totalCalculatedAmount = useMemo(() => {
    return weighItems.reduce((acc, it) => {
      const w = parseFloat(it.weight) || 0;
      const p = parseInt(it.price_per_kg, 10) || 0;
      return acc + Math.round(w * p);
    }, 0);
  }, [weighItems]);

  const handleSubmitWeighAndVerify = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;

    if (weighItems.some((it) => !it.waste_id || !it.weight || parseFloat(it.weight) <= 0)) {
      setErrorMessage('Pastikan semua baris penimbangan telah memilih jenis sampah dan mengisi berat aktual.');
      return;
    }

    setSubmittingWeigh(true);
    setErrorMessage('');

    try {
      const payload = {
        items: weighItems.map((it) => ({
          waste_id: it.waste_id,
          weight: parseFloat(it.weight),
          price_per_kg: parseInt(it.price_per_kg, 10),
        })),
        notes: weighNotes,
      };

      const res = await staffAPI.weighAndVerify(selectedRequest.id, payload);
      if (res.success) {
        setIsWeighModalOpen(false);
        setSuccessBanner(res.message);
        loadData(true);
        if (res.data?.transaction) {
          setVerifiedTransaction(res.data.transaction);
          setIsReceiptOpen(true);
        }
      } else {
        setErrorMessage(res.message || 'Gagal memverifikasi transaksi.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem saat verifikasi penimbangan.');
    } finally {
      setSubmittingWeigh(false);
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('selesai') || s.includes('completed')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Selesai</span>
        </span>
      );
    }
    if (s.includes('disetujui') || s.includes('proses')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <Clock className="w-3 h-3 text-blue-600" />
          <span>{status}</span>
        </span>
      );
    }
    if (s.includes('menunggu')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock3 className="w-3 h-3 text-amber-600" />
          <span>Menunggu Konfirmasi</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3 text-rose-600" />
        <span>{status || 'Ditolak'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Truck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Operasional Penerimaan Sampah</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Pengajuan Setoran & Timbangan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Konfirmasi permohonan penjemputan armada, jadwal drop off, catat hasil penimbangan aktual, dan verifikasi otomatis tabungan nasabah.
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

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Menunggu Konfirmasi</span>
            <p className="text-2xl font-extrabold text-amber-600 mt-0.5">{pendingCount} Pengajuan</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock3 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dijadwalkan / Proses</span>
            <p className="text-2xl font-extrabold text-blue-600 mt-0.5">{scheduledCount} Armada</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Selesai Ditimbang</span>
            <p className="text-2xl font-extrabold text-emerald-700 mt-0.5">{completedCount} Selesai</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari ID pengajuan (REQ-...), nama nasabah, atau alamat..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">Semua Status</option>
            <option value="Menunggu Konfirmasi">Menunggu Konfirmasi</option>
            <option value="Disetujui">Disetujui / Dijadwalkan</option>
            <option value="Dalam Proses">Dalam Proses</option>
            <option value="Selesai">Selesai Ditimbang</option>
            <option value="Ditolak">Ditolak</option>
          </select>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">Semua Metode</option>
            <option value="Pick Up">Penjemputan (Pick Up)</option>
            <option value="Drop Off">Setor Mandiri (Drop Off)</option>
          </select>
        </div>
      </div>

      {/* Requests Table / Cards */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <Loading message="Memuat daftar pengajuan setoran sampah..." />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-md mx-auto">
          <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Tidak Ada Pengajuan Ditemukan</h3>
          <p className="text-xs text-slate-500 mt-1">
            Belum ada pengajuan setoran yang sesuai dengan kriteria filter saat ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRequests.map((req) => {
            const isCompleted = (req.status || '').toLowerCase() === 'selesai';
            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
              >
                {/* Left Info */}
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                      req.type?.includes('Pick Up')
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        : 'bg-teal-50 text-teal-700 border-teal-100'
                    }`}
                  >
                    <Truck className="w-5 h-5" />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {req.id}
                      </span>
                      {getStatusBadge(req.status)}
                      <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {req.type}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>{req.customer_name}</span>
                      {req.customer_phone && (
                        <span className="text-xs font-normal text-slate-500 font-mono">
                          ({req.customer_phone})
                        </span>
                      )}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDate(req.pickup_date)}</span>
                        {req.pickup_time && <span>({req.pickup_time})</span>}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <Scale className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Est: ~{req.estimated_weight} kg</span>
                      </span>
                      {req.actual_weight && (
                        <span className="font-bold text-emerald-700">
                          (Aktual: {formatWeight(req.actual_weight)})
                        </span>
                      )}
                    </div>

                    {req.address && (
                      <p className="text-xs text-slate-500 flex items-start gap-1 pt-1 line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="truncate">{req.address}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="w-full lg:w-auto flex items-center justify-between lg:justify-end gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  {!isCompleted ? (
                    <>
                      <button
                        onClick={() => handleOpenSchedule(req)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Atur Jadwal & Status"
                      >
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>Jadwal</span>
                      </button>

                      <button
                        onClick={() => handleOpenWeigh(req)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/20 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Timbang Sampah & Verifikasi Tabungan"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>Timbang & Verifikasi</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                        Total: {formatRupiah(req.total_amount)}
                      </span>
                      <span className="text-xs text-slate-400">
                        Petugas: {req.verified_by || 'Staff'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule / Status Modal */}
      {isScheduleModalOpen && selectedRequest && (
        <Modal
          isOpen={isScheduleModalOpen}
          onClose={() => setIsScheduleModalOpen(false)}
          title={`Atur Status Permohonan (${selectedRequest.id})`}
        >
          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Status Pengajuan <span className="text-rose-500">*</span>
              </label>
              <select
                value={scheduleForm.status}
                onChange={(e) => setScheduleForm({ ...scheduleForm, status: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Menunggu Konfirmasi">Menunggu Konfirmasi</option>
                <option value="Disetujui">Disetujui (Jadwalkan)</option>
                <option value="Dalam Proses">Dalam Proses (Armada Meluncur)</option>
                <option value="Ditolak">Ditolak</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Penjemputan / Setor
                </label>
                <input
                  type="date"
                  value={scheduleForm.pickup_date}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, pickup_date: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Slot Waktu Kedatangan
                </label>
                <select
                  value={scheduleForm.pickup_time}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, pickup_time: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="09:00 - 12:00 WIB">Pagi (09:00 - 12:00 WIB)</option>
                  <option value="13:00 - 16:00 WIB">Siang (13:00 - 16:00 WIB)</option>
                  <option value="16:00 - 18:00 WIB">Sore (16:00 - 18:00 WIB)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan Petugas / Alasan Penolakan
              </label>
              <textarea
                rows={2}
                value={scheduleForm.admin_notes}
                onChange={(e) => setScheduleForm({ ...scheduleForm, admin_notes: e.target.value })}
                placeholder="Misal: Kurir Pak Joko armada pickup No. Pol B 1234 XYZ..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Simpan Jadwal
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Weighing & Verification Modal */}
      {isWeighModalOpen && selectedRequest && (
        <Modal
          isOpen={isWeighModalOpen}
          onClose={() => setIsWeighModalOpen(false)}
          title={`Penimbangan Aktual: ${selectedRequest.id} - ${selectedRequest.customer_name}`}
          size="lg"
        >
          <form onSubmit={handleSubmitWeighAndVerify} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Nasabah</span>
                <span className="font-bold text-slate-900">{selectedRequest.customer_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Metode & Perkiraan</span>
                <span className="font-semibold text-slate-800">
                  {selectedRequest.type} (~{selectedRequest.estimated_weight} kg)
                </span>
              </div>
            </div>

            {/* Weighing items list */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-800">
                  Item Penimbangan Sampah Aktual
                </label>
                <button
                  type="button"
                  onClick={handleAddWeighItem}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris Sampah</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {weighItems.map((item, idx) => {
                  const subtotal = Math.round((parseFloat(item.weight) || 0) * (parseInt(item.price_per_kg, 10) || 0));
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200 flex flex-col sm:flex-row items-center gap-3 text-xs"
                    >
                      <div className="flex-1 w-full sm:w-auto">
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Jenis Sampah
                        </label>
                        <select
                          value={item.waste_id}
                          onChange={(e) => handleWeighItemChange(idx, 'waste_id', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-1 focus:ring-emerald-500"
                        >
                          {wasteItems.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name} ({formatRupiah(w.price_per_kg)}/kg)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="w-full sm:w-28">
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Berat Aktual (kg)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={item.weight}
                          onChange={(e) => handleWeighItemChange(idx, 'weight', e.target.value)}
                          placeholder="0.0"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="w-full sm:w-32">
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Harga Beli/kg
                        </label>
                        <input
                          type="number"
                          value={item.price_per_kg}
                          onChange={(e) => handleWeighItemChange(idx, 'price_per_kg', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="w-full sm:w-32 text-right">
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Subtotal
                        </label>
                        <span className="font-mono font-bold text-emerald-700 block py-1.5">
                          {formatRupiah(subtotal)}
                        </span>
                      </div>

                      {weighItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveWeighItem(idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Hapus baris"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Total Summary Box */}
            <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-[11px] text-emerald-800 uppercase font-semibold block">
                  Total Berat Ditimbang
                </span>
                <span className="text-base font-extrabold text-slate-900 font-mono">
                  {formatWeight(totalCalculatedWeight)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-emerald-800 uppercase font-semibold block">
                  Total Nilai Tabungan Nasabah
                </span>
                <span className="text-lg font-black text-emerald-700 font-mono">
                  {formatRupiah(totalCalculatedAmount)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan Penimbangan (Opsional)
              </label>
              <input
                type="text"
                value={weighNotes}
                onChange={(e) => setWeighNotes(e.target.value)}
                placeholder="Catatan kondisi material, nomor timbangan..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsWeighModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingWeigh}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/25 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittingWeigh ? 'Menyimpan...' : 'Verifikasi & Tambah Saldo'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Printable Receipt Modal */}
      {verifiedTransaction && (
        <ReceiptModal
          isOpen={isReceiptOpen}
          onClose={() => setIsReceiptOpen(false)}
          transaction={verifiedTransaction}
        />
      )}
    </div>
  );
}
