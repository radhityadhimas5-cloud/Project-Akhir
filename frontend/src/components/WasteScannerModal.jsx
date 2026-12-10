import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Droplets,
  Scale,
  DollarSign,
  Leaf,
  Info,
  Maximize2,
  SwitchCamera,
  Check,
} from 'lucide-react';
import { wasteScannerAPI } from '../services/api';

export default function WasteScannerModal({
  isOpen,
  onClose,
  onNavigateLocation,
  onNavigateCalc,
  onScanComplete,
}) {
  const [activeTab, setActiveTab] = useState('camera'); // 'camera' | 'upload' | 'samples'
  const [samples, setSamples] = useState([]);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisError, setAnalysisError] = useState(null);

  // Camera State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'environment' or 'user'

  // Upload State
  const [uploadedImage, setUploadedImage] = useState(null);
  const [uploadedBase64, setUploadedBase64] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Camera Management
  const startCamera = async () => {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser Anda belum mendukung akses kamera langsung. Silakan gunakan tab Unggah Foto.');
      return;
    }

    try {
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.error('Camera access error:', err);
      let msg = 'Izin kamera ditolak atau kamera tidak ditemukan.';
      if (err.name === 'NotAllowedError') {
        msg = 'Akses kamera ditolak oleh browser. Mohon izinkan kamera atau pilih opsi Unggah Foto.';
      } else if (err.name === 'NotFoundError') {
        msg = 'Perangkat kamera tidak terdeteksi. Silakan gunakan tab Unggah Foto atau Uji Sampel.';
      }
      setCameraError(msg);
      setCameraActive(false);
    }
  };

  const loadSamples = async () => {
    try {
      setIsLoadingSamples(true);
      const res = await wasteScannerAPI.getSamples();
      if (res.success && res.data) {
        setSamples(res.data);
      }
    } catch (err) {
      console.warn('Gagal memuat sample scanner:', err);
      // Fallback sample list
      setSamples([
        {
          id: 'sample-botol-pet',
          title: 'Botol Plastik PET Bening',
          category: 'Plastik (PET #1)',
          preview_image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&auto=format&fit=crop&q=80',
          condition: 'Bersih, tutup dipisah, tanpa sisa cairan',
        },
        {
          id: 'sample-kardus-kering',
          title: 'Kardus Box Coklat Bersih',
          category: 'Kertas & Karton',
          preview_image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=600&auto=format&fit=crop&q=80',
          condition: 'Kering, dilipat rapi, tanpa perekat plastik berlebih',
        },
        {
          id: 'sample-kaleng-soda',
          title: 'Kaleng Minuman Aluminium',
          category: 'Logam (Aluminium #41)',
          preview_image: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80',
          condition: 'Kosong namun belum dipipihkan',
        },
        {
          id: 'sample-styrofoam-minyak',
          title: 'Kemasan Styrofoam Bekas Makanan',
          category: 'Residu / Polistirena (#6)',
          preview_image: 'https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?w=600&auto=format&fit=crop&q=80',
          condition: 'Terkontaminasi kuah dan minyak makanan pekat',
        },
      ]);
    } finally {
      setIsLoadingSamples(false);
    }
  };

  // Reset to Scan View
  const resetScan = (restartCamera = true) => {
    setAnalysisResult(null);
    setAnalysisError(null);
    setUploadedImage(null);
    setUploadedBase64(null);
    if (restartCamera && activeTab === 'camera') {
      startCamera();
    }
  };

  // Fetch Samples on Mount
  useEffect(() => {
    if (isOpen) {
      loadSamples();
    } else {
      stopCamera();
      resetScan(false);
    }
  }, [isOpen]);

  // Handle Tab Switch
  useEffect(() => {
    if (activeTab === 'camera' && isOpen && !analysisResult) {
      startCamera();
    } else {
      stopCamera();
    }
  }, [activeTab, facingMode, isOpen, analysisResult]);

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Capture Frame from Camera
  const captureFromCamera = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const base64Data = canvas.toDataURL('image/jpeg', 0.88);
    stopCamera();
    analyzeScan({ image: base64Data });
  };

  // Handle File Upload
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const processSelectedFile = (file) => {
    if (!file.type.startsWith('image/')) {
      setAnalysisError('Mohon unggah berkas gambar (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setAnalysisError('Ukuran gambar maksimal 8 MB.');
      return;
    }

    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      setUploadedImage(URL.createObjectURL(file));
      setUploadedBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  // Analyze API Call
  const analyzeScan = async (payload) => {
    try {
      setIsAnalyzing(true);
      setAnalysisError(null);
      const res = await wasteScannerAPI.scan(payload);

      if (res.success && res.data) {
        const raw = res.data;
        const normalizedVerdict = (raw.status || raw.verdict || 'LAYAK').toUpperCase();
        const normalized = {
          ...raw,
          verdict: normalizedVerdict,
          verdict_label:
            raw.verdict_title ||
            raw.verdict_label ||
            (normalizedVerdict === 'LAYAK'
              ? 'LAYAK DISETORKAN'
              : normalizedVerdict === 'PERLU_TINDAKAN'
              ? 'PERLU DIBERSIHKAN DAHULU'
              : 'TIDAK LAYAK DISETOR'),
          verdict_message: raw.verdict_description || raw.verdict_message || '',
          price_per_kg: raw.estimated_price_per_kg ?? raw.price_per_kg ?? 0,
          cleanliness_score: raw.cleanliness_percentage ?? raw.cleanliness_score ?? 0,
          condition_note: raw.cleanliness_status || raw.condition_note || 'Standar Bank Sampah',
          confidence: raw.confidence_score ? raw.confidence_score / 100 : raw.confidence || 0.95,
          material: raw.material_type || raw.material || raw.category || 'Daur Ulang',
          preparation_tips: raw.preparation_steps || raw.preparation_tips || [],
          environmental_impact:
            raw.co2_reduction_estimate ||
            raw.environmental_impact ||
            raw.recycling_potential ||
            'Mendukung sirkularitas ekonomi dan pelestarian bumi.',
        };
        setAnalysisResult(normalized);
      } else {
        throw new Error(res.message || 'Gagal menganalisis sampah.');
      }
    } catch (err) {
      console.error('Scan Error:', err);
      setAnalysisError(err.message || 'Terjadi kesalahan saat memproses gambar. Silakan coba lagi.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white border-b border-emerald-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Waste Scanner AI
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider">
                  Deteksi Kelayakan
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Pindai sampah untuk memeriksa kelayakan setor, estimasi harga, dan kebersihan.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Tutup modal scanner"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* If Result exists -> Show Result Card */}
          {analysisResult ? (
            <div className="space-y-6 animate-fadeIn">
              {/* Status Banner */}
              <div
                className={`p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  analysisResult.verdict === 'LAYAK'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : analysisResult.verdict === 'PERLU_TINDAKAN'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg ${
                      analysisResult.verdict === 'LAYAK'
                        ? 'bg-emerald-600 shadow-emerald-600/30'
                        : analysisResult.verdict === 'PERLU_TINDAKAN'
                        ? 'bg-amber-500 shadow-amber-500/30'
                        : 'bg-rose-600 shadow-rose-600/30'
                    }`}
                  >
                    {analysisResult.verdict === 'LAYAK' ? (
                      <CheckCircle2 className="w-8 h-8" />
                    ) : analysisResult.verdict === 'PERLU_TINDAKAN' ? (
                      <AlertTriangle className="w-8 h-8" />
                    ) : (
                      <XCircle className="w-8 h-8" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase ${
                          analysisResult.verdict === 'LAYAK'
                            ? 'bg-emerald-600 text-white'
                            : analysisResult.verdict === 'PERLU_TINDAKAN'
                            ? 'bg-amber-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {analysisResult.verdict_label || analysisResult.verdict}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {analysisResult.source === 'gemini_vision' ? '✨ Gemini AI Vision' : '⚡ Heuristic AI'}
                      </span>
                    </div>
                    <h4 className="text-lg sm:text-xl font-bold mt-1 text-slate-900">
                      {analysisResult.item_name}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      {analysisResult.verdict_message}
                    </p>
                  </div>
                </div>

                <div className="text-right sm:border-l sm:pl-6 border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Nilai Tabungan
                  </div>
                  <div className="text-2xl font-black text-emerald-700 font-mono">
                    {analysisResult.price_per_kg_formatted || `Rp ${analysisResult.price_per_kg?.toLocaleString('id-ID') || 0} /kg`}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Kategori: <strong className="text-slate-700">{analysisResult.category}</strong>
                  </div>
                </div>
              </div>

              {/* Progress & Metrics Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Cleanliness Meter */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
                    <span className="flex items-center gap-1.5">
                      <Droplets className="w-4 h-4 text-teal-600" />
                      Tingkat Kebersihan
                    </span>
                    <span className="font-mono text-teal-700">{analysisResult.cleanliness_score || 0}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 ${
                        (analysisResult.cleanliness_score || 0) >= 80
                          ? 'bg-emerald-500'
                          : (analysisResult.cleanliness_score || 0) >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${analysisResult.cleanliness_score || 0}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Kondisi fisik: <span className="font-medium text-slate-700">{analysisResult.condition_note || 'Normal'}</span>
                  </p>
                </div>

                {/* AI Confidence Meter */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Tingkat Keyakinan AI
                    </span>
                    <span className="font-mono text-emerald-700">{Math.round((analysisResult.confidence || 0.9) * 100)}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${Math.round((analysisResult.confidence || 0.9) * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Material utama: <span className="font-medium text-slate-700">{analysisResult.material || analysisResult.category}</span>
                  </p>
                </div>
              </div>

              {/* Reasons & Evaluation Summary */}
              {analysisResult.reasons && analysisResult.reasons.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-slate-600" />
                    Hasil Pengecekan AI
                  </h5>
                  <ul className="space-y-1.5">
                    {analysisResult.reasons.map((reason, idx) => (
                      <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Preparation Checklist */}
              {analysisResult.preparation_tips && analysisResult.preparation_tips.length > 0 && (
                <div className="bg-emerald-50/60 rounded-2xl border border-emerald-200/80 p-4">
                  <h5 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Panduan Persiapan Sebelum Disetor
                  </h5>
                  <div className="space-y-2">
                    {analysisResult.preparation_tips.map((tip, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-xs text-emerald-950 font-medium">
                        <div className="w-4 h-4 rounded-full bg-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Environmental Impact Note */}
              {analysisResult.environmental_impact && (
                <div className="p-3.5 bg-slate-900 text-emerald-300 rounded-2xl text-xs flex items-center gap-3">
                  <Leaf className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <strong className="text-white">Dampak Lingkungan Positif: </strong>
                    <span>{analysisResult.environmental_impact}</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  onClick={resetScan}
                  className="w-full sm:w-auto px-6 py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Pindai Sampah Lain</span>
                </button>

                <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
                  {onScanComplete && (
                    <button
                      onClick={() => {
                        onScanComplete(analysisResult);
                        onClose();
                      }}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                      <span>Gunakan untuk Setor Sampah</span>
                    </button>
                  )}

                  {onNavigateCalc && (
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateCalc();
                      }}
                      className="flex-1 sm:flex-none px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Simulasi Tabungan</span>
                    </button>
                  )}

                  {onNavigateLocation && (
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateLocation();
                      }}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Cari Titik Setor</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* SCANNER TABS & INTERFACES */
            <div className="space-y-5">
              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl border border-slate-200">
                <button
                  onClick={() => setActiveTab('camera')}
                  className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeTab === 'camera'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Kamera Langsung</span>
                </button>

                <button
                  onClick={() => setActiveTab('upload')}
                  className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeTab === 'upload'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Unggah Foto</span>
                </button>

                <button
                  onClick={() => setActiveTab('samples')}
                  className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeTab === 'samples'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Uji Sampel (1-Klik)</span>
                </button>
              </div>

              {/* Error Message */}
              {analysisError && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800 text-xs animate-shake">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
                  <div className="flex-1">{analysisError}</div>
                  <button
                    onClick={() => setAnalysisError(null)}
                    className="p-1 hover:bg-rose-100 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Loading State Overlay */}
              {isAnalyzing && (
                <div className="p-10 bg-slate-900 text-white rounded-3xl flex flex-col items-center justify-center space-y-4 text-center animate-pulse">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
                    <Sparkles className="w-6 h-6 text-emerald-400 absolute inset-0 m-auto" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">AI Sedang Memeriksa Sampah...</h4>
                    <p className="text-xs text-slate-300 max-w-sm mt-1">
                      Mendeteksi jenis material, tingkat kebersihan, residu organik, dan memvalidasi kelayakan setor.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 1: LIVE CAMERA */}
              {activeTab === 'camera' && !isAnalyzing && (
                <div className="space-y-4">
                  {cameraError ? (
                    <div className="p-8 bg-amber-50 rounded-3xl border border-amber-200 text-center space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-amber-900 text-sm">Kamera Belum Dapat Diakses</h4>
                        <p className="text-xs text-amber-700 max-w-md mx-auto mt-1">
                          {cameraError}
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-2 pt-2">
                        <button
                          onClick={startCamera}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all"
                        >
                          Coba Lagi
                        </button>
                        <button
                          onClick={() => setActiveTab('upload')}
                          className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition-all"
                        >
                          Pilih Unggah Foto
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative bg-slate-950 rounded-3xl overflow-hidden aspect-video sm:aspect-[16/10] flex items-center justify-center border border-slate-800 shadow-inner group">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />

                      {/* Hidden canvas for snapshotting */}
                      <canvas ref={canvasRef} className="hidden" />

                      {/* Scanning Reticle Frame */}
                      <div className="absolute inset-8 sm:inset-12 border-2 border-emerald-400/80 rounded-2xl pointer-events-none flex flex-col justify-between p-3">
                        <div className="flex justify-between items-start">
                          <span className="w-4 h-4 border-t-2 border-l-2 border-emerald-400" />
                          <span className="w-4 h-4 border-t-2 border-r-2 border-emerald-400" />
                        </div>
                        {/* Animated Laser Beam */}
                        <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_8px_#34d399] animate-pulse" />
                        <div className="flex justify-between items-end">
                          <span className="w-4 h-4 border-b-2 border-l-2 border-emerald-400" />
                          <span className="w-4 h-4 border-b-2 border-r-2 border-emerald-400" />
                        </div>
                      </div>

                      {/* Top Overlay Controls */}
                      <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                        <button
                          onClick={toggleCameraFacing}
                          title="Ganti Kamera Depan/Belakang"
                          className="p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
                        >
                          <SwitchCamera className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Guidance Text */}
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/70 text-emerald-300 text-[11px] font-medium backdrop-blur-md border border-white/10 pointer-events-none whitespace-nowrap">
                        Arahkan kamera ke sampah dan pastikan pencahayaan cukup
                      </div>
                    </div>
                  )}

                  {/* Shutter Capture Button */}
                  {!cameraError && cameraActive && (
                    <div className="flex justify-center pt-2">
                      <button
                        onClick={captureFromCamera}
                        className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-bold rounded-full shadow-lg shadow-emerald-500/30 transition-all uppercase tracking-wider text-xs flex items-center gap-2.5 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Ambil Foto & Scan AI</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: UPLOAD IMAGE */}
              {activeTab === 'upload' && !isAnalyzing && (
                <div className="space-y-4">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />

                  {uploadedImage ? (
                    <div className="space-y-4">
                      <div className="relative rounded-3xl overflow-hidden aspect-video bg-slate-900 border border-slate-200 flex items-center justify-center">
                        <img
                          src={uploadedImage}
                          alt="Foto sampah yang diunggah"
                          className="w-full h-full object-contain"
                        />
                        <button
                          onClick={() => {
                            setUploadedImage(null);
                            setUploadedBase64(null);
                          }}
                          className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-all cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex justify-center gap-3">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
                        >
                          Ganti Foto
                        </button>
                        <button
                          onClick={() => analyzeScan({ image: uploadedBase64 })}
                          className="px-8 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Mulai Analisis AI</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`p-10 rounded-3xl border-2 border-dashed text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 ${
                        dragOver
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-slate-300 hover:border-emerald-500 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <Upload className="w-8 h-8" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">
                          Tarik & lepas foto sampah di sini
                        </h4>
                        <p className="text-xs text-slate-500 mt-1">
                          atau <span className="text-emerald-600 underline font-semibold">klik untuk memilih berkas</span> dari galeri/komputer
                        </p>
                        <p className="text-[10px] text-slate-400 mt-2">
                          Mendukung JPG, PNG, WEBP hingga 8 MB
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CURATED SAMPLES (1-CLICK TEST) */}
              {activeTab === 'samples' && !isAnalyzing && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-600">
                      Pilih sampel sampah siap uji berikut untuk melihat demonstrasi evaluasi AI secara instan tanpa kamera:
                    </p>
                  </div>

                  {isLoadingSamples ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Memuat daftar sampel...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {samples.map((sample) => (
                        <div
                          key={sample.id}
                          className="bg-white rounded-2xl border border-slate-200/90 p-3 hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between group"
                        >
                          <div className="flex gap-3">
                            <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                              <img
                                src={sample.preview_image}
                                alt={sample.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold mb-1">
                                {sample.category}
                              </span>
                              <h5 className="text-xs font-bold text-slate-900 truncate">
                                {sample.title}
                              </h5>
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                                {sample.condition}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[10px] font-medium text-slate-400">
                              Sampel Tersedia
                            </span>
                            <button
                              onClick={() => analyzeScan({ sample_id: sample.id })}
                              className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Uji AI Ini</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Informational Footer Note */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/70 text-[11px] text-slate-500 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Kriteria Penyetoran:</strong> Sampah yang diterima Bank Sampah harus terpilah sesuai jenis, bersih dari sisa makanan basah/minyak, serta dikeringkan untuk menjaga higienitas dan nilai daur ulang.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
