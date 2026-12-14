import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { reviewAPI } from '../services/api';
import RevealOnScroll from '../components/RevealOnScroll';
import {
  Leaf,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Globe,
  Menu,
  X,
  MapPin,
  Star,
  MessageSquarePlus,
  MessageSquareQuote,
  Send,
  AlertCircle,
  Loader2,
  Building2,
  Users,
  Truck,
  Scale,
  Mail,
  Phone,
  ShieldCheck,
  HeartHandshake,
} from 'lucide-react';

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = () => {
      setActiveDropdown(null);
    };
    if (activeDropdown) {
      window.addEventListener('click', handleOutsideClick);
      return () => window.removeEventListener('click', handleOutsideClick);
    }
  }, [activeDropdown]);

  // Inquiry Form State
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    phone: '',
    service: 'Penjemputan Sampah Terjadwal (Pick Up)',
    message: '',
  });
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  // Dynamic Reviews State
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [ratingHover, setRatingHover] = useState(0);
  const [reviewForm, setReviewForm] = useState({
    name: '',
    role: '',
    rating: 5,
    comment: '',
  });

  const heroSlides = [
    {
      id: 1,
      title: 'Kelola Sampah Hari Ini, Selamatkan Lingkungan Esok Hari',
      desc: 'Ubah sampah rumah tangga, restoran, dan limbah kemasan bisnis menjadi saldo tabungan bernilai ekonomis. Kami menyediakan jaringan daur ulang modern, penimbangan digital presisi, dan armada penjemputan terjadwal.',
      image: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=1920&auto=format&fit=crop&q=80',
      primaryBtn: 'Mulai Sekarang',
      secondaryBtn: 'Lihat Layanan',
      secondaryAction: 'layanan',
    },
    {
      id: 2,
      title: 'Timbangan Cerdas Presisi, Catatan Tabungan Instan',
      desc: 'Dapatkan timbangan akurat hingga gram, struk digital resmi, dan saldo yang bertambah seketika langsung ke rekening akun Anda.',
      image: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=1920&auto=format&fit=crop&q=80',
      primaryBtn: 'Mulai Sekarang',
      secondaryBtn: 'Ulasan Nasabah',
      secondaryAction: 'testimoni',
    },
    {
      id: 3,
      title: 'Bersama Mewujudkan Masa Depan Hijau Berkelanjutan',
      desc: 'Mendukung gerakan bebas sampah (Zero Waste) dengan menghubungkan warga, pelaku UMKM, dan industri daur ulang dalam satu ekosistem ekonomi sirkular.',
      image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1920&auto=format&fit=crop&q=80',
      primaryBtn: 'Daftar Nasabah Baru',
      secondaryBtn: 'Solusi Kami',
      secondaryAction: 'solusi',
    },
  ];

  // Auto slide interval for hero carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
  };

  // Scroll detection for sticky navbar shadow & scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Fetch dynamic reviews from API
  const fetchReviews = async (showLoader = true) => {
    if (showLoader) {
      setLoadingReviews(true);
    }
    try {
      const res = await reviewAPI.getAll();
      if (res && res.data) {
        setReviews(res.data);
      }
    } catch (err) {
      console.error('Gagal mengambil ulasan:', err);
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    let active = true;
    reviewAPI
      .getAll()
      .then((res) => {
        if (active && res && res.data) {
          setReviews(res.data);
        }
      })
      .catch((err) => {
        console.error('Gagal mengambil ulasan:', err);
      })
      .finally(() => {
        if (active) {
          setLoadingReviews(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Handle Review Submission
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.name.trim()) {
      setReviewError('Nama lengkap wajib diisi.');
      return;
    }
    if (!reviewForm.comment.trim()) {
      setReviewError('Isi ulasan tidak boleh kosong.');
      return;
    }

    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');

    try {
      const payload = {
        name: reviewForm.name.trim(),
        role: reviewForm.role.trim() || 'Nasabah SampahPay',
        rating: Number(reviewForm.rating) || 5,
        comment: reviewForm.comment.trim(),
      };

      const res = await reviewAPI.create(payload);
      if (res && res.success) {
        setReviewSuccess(res.message || 'Ulasan Anda berhasil dikirimkan!');
        if (res.data) {
          setReviews((prev) => [res.data, ...prev]);
        } else {
          fetchReviews();
        }
        setReviewForm({
          name: '',
          role: '',
          rating: 5,
          comment: '',
        });
        setTimeout(() => {
          setIsReviewModalOpen(false);
          setReviewSuccess('');
        }, 1200);
      } else {
        setReviewError(res?.message || 'Gagal mengirimkan ulasan.');
      }
    } catch (err) {
      setReviewError(err?.message || 'Terjadi kesalahan saat mengirimkan ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    setInquirySubmitted(true);
    setTimeout(() => {
      setInquirySubmitted(false);
      setInquiryForm({
        name: '',
        phone: '',
        service: 'Penjemputan Sampah Terjadwal (Pick Up)',
        message: '',
      });
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-800">
      {/* 1. MAIN TOP NAVIGATION BAR (Clean White Header matching Reference Style) */}
      <header
        className={`sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-all duration-300 ${scrolled ? 'py-2.5 shadow-md shadow-slate-900/5' : 'py-3.5'
          }`}
      >
        <div
          className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-emerald-500 to-teal-400 transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand Logo with Slogan */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform bg-white flex items-center justify-center border border-slate-100 p-0.5">
              <img src="/logo.png" alt="Logo SampahPay" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="font-black text-slate-900 text-xl tracking-tight block leading-none">
                Sampah<span className="text-emerald-600">Pay</span>
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mt-0.5">
                Sistem Bank Sampah Digital
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links: Tentang Kami | Layanan ⌵ | Solusi Kami ⌵ | Blog | Kontak Kami | 🌐 Indonesia ⌵ */}
          <nav className="hidden xl:flex items-center gap-7 text-[14px] font-medium text-slate-700">
            {/* 1. Tentang Kami */}
            <button
              onClick={() => scrollToSection('tentang-kami')}
              className="hover:text-emerald-600 transition-colors cursor-pointer py-1"
            >
              Tentang Kami
            </button>

            {/* 2. Layanan ⌵ (Dropdown) */}
            <div className="relative group">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'layanan' ? null : 'layanan');
                }}
                className={`hover:text-emerald-600 transition-colors cursor-pointer py-1 flex items-center gap-1 ${activeDropdown === 'layanan' ? 'text-emerald-600 font-bold' : ''
                  }`}
              >
                <span>Layanan</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform text-slate-400 group-hover:rotate-180 group-hover:text-emerald-600 ${activeDropdown === 'layanan' ? 'rotate-180 text-emerald-600' : ''
                    }`}
                />
              </button>

              {/* Seamless Hover Bridge & Container */}
              <div
                className={`absolute top-full left-0 pt-2 w-72 z-50 animate-fadeIn ${activeDropdown === 'layanan' ? 'block' : 'hidden group-hover:block'
                  }`}
              >
                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2 space-y-1">
                  <button
                    onClick={() => {
                      scrollToSection('layanan');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors flex items-start gap-3 group/item cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover/item:text-emerald-700">Penjemputan (Pick Up)</div>
                      <div className="text-[11px] text-slate-500">Armada jemput langsung ke lokasi Anda</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection('layanan');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors flex items-start gap-3 group/item cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover/item:text-emerald-700">Setor Mandiri (Drop Off)</div>
                      <div className="text-[11px] text-slate-500">Setor ke unit bank sampah terdekat</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection('layanan');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors flex items-start gap-3 group/item cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Scale className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover/item:text-emerald-700">Timbangan & Saldo Digital</div>
                      <div className="text-[11px] text-slate-500">Timbangan akurat otomatis jadi saldo</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Solusi Kami ⌵ (Dropdown) */}
            <div className="relative group">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'solusi' ? null : 'solusi');
                }}
                className={`hover:text-emerald-600 transition-colors cursor-pointer py-1 flex items-center gap-1 ${activeDropdown === 'solusi' ? 'text-emerald-600 font-bold' : ''
                  }`}
              >
                <span>Solusi Kami</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform text-slate-400 group-hover:rotate-180 group-hover:text-emerald-600 ${activeDropdown === 'solusi' ? 'rotate-180 text-emerald-600' : ''
                    }`}
                />
              </button>

              {/* Seamless Hover Bridge & Container */}
              <div
                className={`absolute top-full left-0 pt-2 w-72 z-50 animate-fadeIn ${activeDropdown === 'solusi' ? 'block' : 'hidden group-hover:block'
                  }`}
              >
                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2 space-y-1">
                  <button
                    onClick={() => {
                      scrollToSection('solusi');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors flex items-start gap-3 group/item cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover/item:text-emerald-700">Rumah Tangga & Warga</div>
                      <div className="text-[11px] text-slate-500">Ubah sampah dapur jadi tabungan</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection('solusi');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors flex items-start gap-3 group/item cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover/item:text-emerald-700">Bisnis & UMKM</div>
                      <div className="text-[11px] text-slate-500">Limbah resto & kafe terkelola resmi</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection('solusi');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors flex items-start gap-3 group/item cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Leaf className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover/item:text-emerald-700">Unit Bank Sampah</div>
                      <div className="text-[11px] text-slate-500">Sistem manajemen nasabah & transaksi</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* 4. Blog */}
            <button
              onClick={() => scrollToSection('blog')}
              className="hover:text-emerald-600 transition-colors cursor-pointer py-1"
            >
              Blog
            </button>

            {/* 5. Kontak Kami */}
            <button
              onClick={() => scrollToSection('kontak')}
              className="hover:text-emerald-600 transition-colors cursor-pointer py-1"
            >
              Kontak Kami
            </button>

            {/* 6. 🌐 Indonesia ⌵ (Language Switcher) */}
            <div className="relative group pl-3 border-l border-slate-200">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'lang' ? null : 'lang');
                }}
                className={`hover:text-emerald-600 transition-colors cursor-pointer py-1 flex items-center gap-1.5 text-slate-600 ${activeDropdown === 'lang' ? 'text-emerald-600 font-bold' : ''
                  }`}
              >
                <Globe className="w-4 h-4 text-emerald-600" />
                <span>Indonesia</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 group-hover:rotate-180 transition-transform ${activeDropdown === 'lang' ? 'rotate-180 text-emerald-600' : ''
                    }`}
                />
              </button>

              <div
                className={`absolute top-full right-0 pt-2 w-44 z-50 animate-fadeIn ${activeDropdown === 'lang' ? 'block' : 'hidden group-hover:block'
                  }`}
              >
                <div className="bg-white rounded-xl shadow-lg border border-slate-100 p-1.5 space-y-1">
                  <div className="px-3 py-2 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-between">
                    <span>🇮🇩 Indonesia</span>
                    <span className="text-[10px] bg-emerald-200 px-1.5 py-0.5 rounded text-emerald-900">Aktif</span>
                  </div>
                  <div className="px-3 py-2 rounded-lg text-slate-400 text-xs font-medium">
                    <span>🇬🇧 English</span>
                    <span className="text-[9px] block text-slate-400">Segera hadir</span>
                  </div>
                </div>
              </div>
            </div>
          </nav>

          {/* Right Action Button (Masuk Akun) + Mobile Hamburger */}
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold rounded-full text-xs uppercase tracking-wider shadow-md shadow-emerald-600/25 transition-all flex items-center gap-1.5 group whitespace-nowrap"
            >
              <span>Masuk Akun</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 xl:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden px-4 pt-3 pb-6 bg-white border-t border-slate-200 space-y-3 animate-fadeIn shadow-xl">
            <div className="flex flex-col space-y-1.5 text-sm font-medium text-slate-700">
              <button
                onClick={() => scrollToSection('beranda')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 text-emerald-600 font-bold"
              >
                Beranda
              </button>
              <button
                onClick={() => scrollToSection('tentang-kami')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 hover:text-emerald-600"
              >
                Tentang Kami
              </button>
              <button
                onClick={() => scrollToSection('layanan')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 hover:text-emerald-600"
              >
                Layanan
              </button>
              <button
                onClick={() => scrollToSection('solusi')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 hover:text-emerald-600"
              >
                Solusi Kami
              </button>
              <button
                onClick={() => scrollToSection('testimoni')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 hover:text-emerald-600 flex items-center gap-2"
              >
                <Star className="w-4 h-4 text-amber-500" />
                <span>Ulasan Nasabah</span>
              </button>
              <button
                onClick={() => scrollToSection('blog')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 hover:text-emerald-600"
              >
                Blog & Edukasi
              </button>
              <button
                onClick={() => scrollToSection('kontak')}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 hover:text-emerald-600"
              >
                Kontak Kami
              </button>
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/login"
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-bold text-sm shadow-md transition-all uppercase tracking-wider"
              >
                <span>Masuk Akun</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION */}
      <section
        id="beranda"
        className="relative min-h-[560px] sm:min-h-[620px] lg:min-h-[660px] flex items-center justify-center overflow-hidden bg-slate-950"
      >
        {/* Carousel Background Images with Fade Transition */}
        {heroSlides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${currentSlide === idx ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
              }`}
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover transition-transform duration-1000"
            />
          </div>
        ))}

        {/* Dark Gradient Overlay for optimal contrast & readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-emerald-950/85 backdrop-blur-[1px]" />

        {/* Carousel Nav Arrow Left (<) */}
        <button
          onClick={prevSlide}
          aria-label="Slide sebelumnya"
          className="absolute left-3 sm:left-8 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/40 hover:bg-emerald-600 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition-all cursor-pointer active:scale-90 shadow-xl"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* Carousel Nav Arrow Right (>) */}
        <button
          onClick={nextSlide}
          aria-label="Slide berikutnya"
          className="absolute right-3 sm:right-8 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/40 hover:bg-emerald-600 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition-all cursor-pointer active:scale-90 shadow-xl"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* Centered Hero Content Block */}
        <div className="max-w-4xl mx-auto px-6 sm:px-12 relative z-10 text-center text-white space-y-6 py-20">
          {/* Large Centered Uppercase Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.12] uppercase drop-shadow-md">
            {heroSlides[currentSlide].title}
          </h1>

          {/* Centered Subtitle Paragraph */}
          <p className="text-sm sm:text-base lg:text-lg text-slate-200 leading-relaxed max-w-2xl mx-auto font-normal drop-shadow-sm">
            {heroSlides[currentSlide].desc}
          </p>

          {/* Centered Call-to-Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-bold rounded-full shadow-lg shadow-emerald-500/30 transition-all uppercase tracking-wider text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{heroSlides[currentSlide].primaryBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => scrollToSection(heroSlides[currentSlide].secondaryAction)}
              className="w-full sm:w-auto px-8 py-3.5 bg-white/10 hover:bg-white/20 active:scale-95 text-white border border-white/30 font-bold rounded-full backdrop-blur-md transition-all uppercase tracking-wider text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>{heroSlides[currentSlide].secondaryBtn}</span>
            </button>
          </div>
        </div>

        {/* Carousel Pagination Dots */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
          {heroSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Ke slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${currentSlide === idx
                ? 'w-8 bg-emerald-400 shadow-md shadow-emerald-400/50'
                : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
            />
          ))}
        </div>
      </section>

      {/* 3. KEY STATS STRIP */}
      <div className="bg-slate-900 border-b border-slate-800 text-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-800/80">
            <div className="pt-2 md:pt-0">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">100%</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Transparan & Terpercaya</div>
            </div>
            <div className="pt-2 md:pt-0">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">0</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Titik Bank Sampah</div>
            </div>
            <div className="pt-2 md:pt-0">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">0 Kg</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Sampah Terdiversi</div>
            </div>
            <div className="pt-2 md:pt-0">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">0</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Struk Transaksi</div>
            </div>
          </RevealOnScroll>
        </div>
      </div>

      {/* 4. TENTANG KAMI */}
      <section id="tentang-kami" className="py-20 md:py-28 bg-white border-b border-slate-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <RevealOnScroll direction="left" className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tentang SampahPay</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Membangun Masa Depan Bersih Melalui Inovasi Daur Ulang Digital
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                SampahPay adalah ekosistem digital pengelolaan bank sampah modern yang menghubungkan masyarakat, pelaku usaha, dan pengelola daur ulang. Kami mengubah sampah anorganik menjadi aset tabungan bernilai ekonomis melalui pencatatan digital presisi dan transparansi harga pasar.
              </p>

              {/* 3 Value Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold mb-2.5">
                    <Scale className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">Timbangan Presisi</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Akurat hingga gram, cetak struk resmi, dan saldo otomatis masuk akun.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold mb-2.5">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">Harga Terbuka</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Standar harga pasar jelas tanpa potongan tersembunyi atau manipulasi.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold mb-2.5">
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">Dampak Nyata</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Mendukung zero-waste dan memberdayakan komunitas bank sampah warga.
                  </p>
                </div>
              </div>
            </RevealOnScroll>

            {/* Right Visual Image */}
            <RevealOnScroll direction="right" delay={120} className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
                <img
                  src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80"
                  alt="Daur Ulang Sampah Lingkungan"
                  className="w-full h-80 sm:h-96 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex items-end p-6">
                  <div className="text-white space-y-1">
                    <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Misi Sirkularitas</div>
                    <div className="text-base font-bold">Akses Daur Ulang Digital untuk Semua Lapisan Masyarakat</div>
                  </div>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 5. LAYANAN */}
      <section id="layanan" className="py-20 md:py-28 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200">
              Layanan Kami
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Pilihan Layanan Pengelolaan Sampah Terpadu
            </h2>
            <p className="text-sm text-slate-500">
              Solusi fleksibel yang disesuaikan untuk kenyamanan penyetoran sampah rumah tangga maupun operasional usaha.
            </p>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Service 1: Pick Up */}
            <RevealOnScroll delay={0} className="h-full">
            <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group h-full">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Truck className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Pick Up (Penjemputan Sampah)
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Layanan penjemputan sampah terpilah langsung ke depan pintu rumah atau lokasi bisnis Anda. Armada resmi datang sesuai jadwal dengan timbangan digital di tempat.
                </p>
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Armada resmi berseragam dan terverifikasi</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Timbangan digital presisi di depan mata</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Saldo langsung masuk secara instan</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => scrollToSection('kontak')}
                  className="w-full py-3 rounded-xl bg-emerald-50 hover:bg-emerald-600 hover:text-white text-xs font-bold text-emerald-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Pesan Penjemputan</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            </RevealOnScroll>

            {/* Service 2: Drop Off */}
            <RevealOnScroll delay={120} className="h-full">
            <div className="bg-white rounded-3xl p-8 border border-emerald-500/80 shadow-lg shadow-emerald-500/10 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group relative h-full">
              <div className="absolute -top-3 right-6 bg-emerald-600 text-white text-[10px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Paling Praktis
              </div>
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition-colors">
                  <MapPin className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Drop Off (Setor Mandiri)
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Bawa sampah anorganik Anda ke drop point atau Unit Bank Sampah mitra SampahPay terdekat kapan saja sesuai waktu luang Anda tanpa batas minimum berat.
                </p>
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Bebas minimum berat setoran</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Lokasi mitra tersebar di berbagai wilayah</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Struk cetak & pencatatan digital instan</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => navigate('/login')}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <span>Mulai Setor Mandiri</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            </RevealOnScroll>

            {/* Service 3: Digital Balance */}
            <RevealOnScroll delay={240} className="h-full">
            <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group h-full">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Scale className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Timbangan & Saldo Digital
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Setiap setoran ditimbang secara digital dan dikonversikan otomatis ke saldo tabungan akun Anda. Saldo dapat ditarik tunai atau ditransfer ke rekening bank / e-wallet.
                </p>
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Buku tabungan digital real-time di aplikasi</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Riwayat transaksi lengkap dengan bukti struk</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Penarikan saldo mudah dan terpercaya</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => navigate('/login')}
                  className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Buka Akun Tabungan</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 6. SOLUSI KAMI */}
      <section id="solusi" className="py-20 md:py-28 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200">
              Solusi Kami
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Solusi Tepat Sasaran untuk Berbagai Segmen
            </h2>
            <p className="text-sm text-slate-500">
              Dirancang untuk menjawab tantangan pengelolaan sampah dari lingkup keluarga hingga operasional lembaga.
            </p>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Solution 1: Rumah Tangga */}
            <RevealOnScroll delay={0} className="h-full">
            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/40 hover:-translate-y-1 transition-all duration-300 space-y-5 h-full">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                Untuk Rumah Tangga & Warga
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Memudahkan ibu rumah tangga dan warga memilah sampah botol, kardus, dan minyak jelantah dari rumah tanpa menumpuk di garasi, sekaligus menambah penghasilan uang belanja.
              </p>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">🌱 Pemilahan mudah dengan panduan kategori</li>
                <li className="flex items-center gap-2">🌱 Layanan jemput langsung ke rumah</li>
                <li className="flex items-center gap-2">🌱 Tabungan bertambah dari sampah harian</li>
              </ul>
            </div>
            </RevealOnScroll>

            {/* Solution 2: Bisnis & UMKM */}
            <RevealOnScroll delay={120} className="h-full">
            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/40 hover:-translate-y-1 transition-all duration-300 space-y-5 h-full">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                Untuk Bisnis, Kafe & UMKM
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Membantu pemilik kafe, restoran, dan kantor mengelola timbulan kardus kemasan, botol minuman, dan minyak sisa operasional secara terjadwal dengan sertifikasi daur ulang resmi.
              </p>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">🏢 Jadwal pengangkutan rutin mingguan</li>
                <li className="flex items-center gap-2">🏢 Struk digital & laporan timbulan bulanan</li>
                <li className="flex items-center gap-2">🏢 Mendukung predikat usaha ramah lingkungan</li>
              </ul>
            </div>
            </RevealOnScroll>

            {/* Solution 3: Pengurus Bank Sampah */}
            <RevealOnScroll delay={240} className="h-full">
            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/40 hover:-translate-y-1 transition-all duration-300 space-y-5 h-full">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Leaf className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                Untuk Unit Bank Sampah Warga
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Menyediakan aplikasi web kasir & penimbangan digital untuk koordinator bank sampah RT/RW. Menggantikan buku catatan kertas manual dengan sistem digital yang aman dan otomatis.
              </p>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">📊 Manajemen data nasabah digital rapi</li>
                <li className="flex items-center gap-2">📊 Transparansi kas & pembukuan otomatis</li>
                <li className="flex items-center gap-2">📊 Terhubung langsung ke pengepul besar</li>
              </ul>
            </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 7. ULASAN NASABAH (100% DINAMIS - REAL-TIME DATABASE DARI PENGGUNA) */}
      <section id="testimoni" className="py-16 md:py-24 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header & Write Review Action */}
          <RevealOnScroll className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200 inline-block">
                Ulasan Nasabah
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Apa Kata Nasabah & Komunitas SampahPay
              </h2>
              <p className="text-sm text-slate-500">
                Ulasan nyata dari warga, pelaku usaha, dan pengurus bank sampah yang telah menyetorkan sampah secara transparan.
              </p>
            </div>

            <button
              onClick={() => {
                setReviewError('');
                setReviewSuccess('');
                setIsReviewModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-md shadow-emerald-600/20 active:scale-95 transition-all text-xs sm:text-sm whitespace-nowrap cursor-pointer shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Tulis Ulasan Nasabah</span>
            </button>
          </RevealOnScroll>

          {/* Review List Content */}
          {loadingReviews ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
              <p className="text-xs font-medium">Memuat ulasan nasabah...</p>
            </div>
          ) : reviews.length === 0 ? (
            /* Empty State */
            <RevealOnScroll direction="scale">
            <div className="bg-white rounded-3xl p-10 sm:p-14 border border-dashed border-slate-300 text-center max-w-xl mx-auto space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <MessageSquareQuote className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-800">Belum Ada Ulasan Masuk</h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Belum ada ulasan yang ditampilkan. Jadilah orang pertama yang membagikan pengalaman menyetor sampah Anda!
                </p>
              </div>
              <button
                onClick={() => {
                  setReviewError('');
                  setReviewSuccess('');
                  setIsReviewModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Tulis Ulasan Pertama</span>
              </button>
            </div>
            </RevealOnScroll>
          ) : (
            /* Reviews Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.map((rev, idx) => (
                <RevealOnScroll key={rev.id || idx} delay={Math.min(idx * 100, 300)} className="h-full">
                <div
                  className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group h-full"
                >
                  <div className="space-y-4">
                    {/* Rating Stars & Badge */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <Star
                            key={starVal}
                            className={`w-4 h-4 ${starVal <= (rev.rating || 5)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                              }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                        {rev.rating || 5}.0 / 5.0
                      </span>
                    </div>

                    {/* Review Comment */}
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic line-clamp-5">
                      "{rev.comment}"
                    </p>
                  </div>

                  {/* Reviewer Profile */}
                  <div className="pt-5 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold text-sm uppercase shadow-sm">
                        {rev.name ? rev.name.charAt(0) : 'U'}
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {rev.name}
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          {rev.role || 'Nasabah SampahPay'}
                        </p>
                      </div>
                    </div>

                    {rev.created_at && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        {new Date(rev.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    )}
                  </div>
                </div>
                </RevealOnScroll>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. BLOG & EDUKASI */}
      <section id="blog" className="py-20 md:py-28 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200">
              Blog & Edukasi
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Artikel & Wawasan Seputar Daur Ulang
            </h2>
            <p className="text-sm text-slate-500">
              Tips praktis pemilahan sampah bernilai jual, tren ekonomi sirkular, dan panduan gaya hidup bebas sampah.
            </p>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Article 1 */}
            <RevealOnScroll delay={0} className="h-full">
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group h-full">
              <div className="h-48 overflow-hidden bg-slate-100 relative">
                <img
                  src="https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&auto=format&fit=crop&q=80"
                  alt="Memilah Botol Plastik"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-sm">
                  Tips Pemilahan
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400 font-medium">10 November 2026 • 4 mnt baca</div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                    Cara Tepat Memilah Sampah Plastik Rumah Tangga Agar Bernilai Jual Tinggi
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                    Ketahui teknik membersihkan botol PET bening, gelas PP, dan jerigen HDPE agar langsung diterima pabrik daur ulang dengan harga terbaik.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600">
                  <span>Baca Selengkapnya</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
            </RevealOnScroll>

            {/* Article 2 */}
            <RevealOnScroll delay={120} className="h-full">
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group h-full">
              <div className="h-48 overflow-hidden bg-slate-100 relative">
                <img
                  src="https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=600&auto=format&fit=crop&q=80"
                  alt="Daur Ulang Minyak Jelantah"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-teal-600 text-white text-[10px] font-bold shadow-sm">
                  Teknologi Hijau
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400 font-medium">08 November 2026 • 5 mnt baca</div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                    Mengenal Peran Bank Sampah Digital dalam Mengurangi Timbulan Sampah ke TPA
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                    Bagaimana digitalisasi penimbangan dan transparansi saldo mampu mengubah pola pikir masyarakat dalam memandang limbah bernilai ekonomis.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600">
                  <span>Baca Selengkapnya</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
            </RevealOnScroll>

            {/* Article 3 */}
            <RevealOnScroll delay={240} className="h-full">
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group h-full">
              <div className="h-48 overflow-hidden bg-slate-100 relative">
                <img
                  src="https://images.unsplash.com/photo-1604187351574-c75ca79f5807?w=600&auto=format&fit=crop&q=80"
                  alt="Zero Waste Cafe"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-amber-600 text-white text-[10px] font-bold shadow-sm">
                  Solusi Bisnis
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400 font-medium">03 November 2026 • 3 mnt baca</div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                    Langkah Praktis UMKM dan Kafe Menuju Zero-Waste Business yang Efisien
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                    Strategi mudah mengelola kardus pengiriman dan botol sirup bekas pakai untuk menekan biaya pengelolaan limbah tempat usaha.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600">
                  <span>Baca Selengkapnya</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 10. KONTAK KAMI */}
      <section id="kontak" className="py-20 md:py-28 bg-slate-50 border-b border-slate-200/80 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Contact Information Left */}
            <RevealOnScroll direction="left" className="lg:col-span-5 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200 inline-block">
                Kontak Kami
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Hubungi Tim SampahPay
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Punya pertanyaan terkait jadwal penjemputan wilayah Anda, pendirian unit bank sampah baru, atau konsultasi limbah usaha? Kami siap membantu Anda.
              </p>

              <div className="space-y-4 pt-2 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <div className="p-3 rounded-2xl bg-white text-emerald-600 shadow-2xs border border-slate-200/80 shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-slate-900 text-xs sm:text-sm">Alamat Kantor Operasional:</strong>
                    <span className="text-slate-500">Jl. Gebang Lor No. 1, Gebang, Sukolilo, Surabaya, Jawa Timur</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-3 rounded-2xl bg-white text-emerald-600 shadow-2xs border border-slate-200/80 shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-slate-900 text-xs sm:text-sm">Hotline & Layanan WhatsApp:</strong>
                    <span className="text-slate-500">+62 887-1387-771 (Senin - Sabtu: 08.00 - 17.00 WIB)</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-3 rounded-2xl bg-white text-emerald-600 shadow-2xs border border-slate-200/80 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-slate-900 text-xs sm:text-sm">Email Resmi:</strong>
                    <span className="text-slate-500">sampahpay04@gmail.com</span>
                  </div>
                </div>
              </div>
            </RevealOnScroll>

            {/* Interactive Contact Form Right */}
            <RevealOnScroll direction="right" delay={120} className="lg:col-span-7 bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/90 shadow-sm">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1">
                Kirim Pesan / Permohonan Penjemputan
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Isi data di bawah ini dan perwakilan tim kami akan menghubungi Anda dalam 1x24 jam.
              </p>

              {inquirySubmitted ? (
                <div className="p-6 rounded-2xl bg-emerald-50 text-emerald-800 text-center space-y-2 border border-emerald-200">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-sm">Pesan Berhasil Terkirim!</h4>
                  <p className="text-xs text-emerald-700">
                    Terima kasih atas pesan Anda. Tim customer support SampahPay akan segera menghubungi Anda.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Nama lengkap Anda"
                        value={inquiryForm.name}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                        className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nomor Handphone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="0812-3456-7890"
                        value={inquiryForm.phone}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                        className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Kebutuhan Layanan
                    </label>
                    <select
                      value={inquiryForm.service}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, service: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                    >
                      <option>Penjemputan Sampah Terjadwal (Pick Up)</option>
                      <option>Penyetoran Sampah Mandiri (Drop Off)</option>
                      <option>Kemitraan Pengelolaan Limbah Kafe & Restoran</option>
                      <option>Pendaftaran Unit Bank Sampah Baru</option>
                      <option>Konsultasi Umum</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Keterangan / Pesan *
                    </label>
                    <textarea
                      rows="3"
                      required
                      placeholder="Tuliskan pesan atau estimasi jenis sampah yang ingin disetorkan..."
                      value={inquiryForm.message}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan</span>
                  </button>
                </form>
              )}
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 11. WRITE REVIEW MODAL DIALOG */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Formulir Ulasan
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  Tulis Ulasan & Pengalaman Anda
                </h3>
                <p className="text-xs text-slate-500">
                  Bagikan pengalaman Anda menyetor dan mengelola sampah bersama SampahPay.
                </p>
              </div>
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error / Success Feedback */}
            {reviewError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}
            {reviewSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{reviewSuccess}</span>
              </div>
            )}

            {/* Review Form */}
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              {/* Interactive Star Rating Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Beri Penilaian Bintang *
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const active = (ratingHover || reviewForm.rating) >= starVal;
                      return (
                        <button
                          type="button"
                          key={starVal}
                          onClick={() => setReviewForm({ ...reviewForm, rating: starVal })}
                          onMouseEnter={() => setRatingHover(starVal)}
                          onMouseLeave={() => setRatingHover(0)}
                          className="p-1 cursor-pointer transition-transform hover:scale-110 active:scale-95"
                          title={`${starVal} Bintang`}
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${active
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200 hover:text-amber-300'
                              }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-bold text-slate-600 ml-2">
                    {reviewForm.rating} dari 5 Bintang
                  </span>
                </div>
              </div>

              {/* Name Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Siti Rahmawati"
                  value={reviewForm.name}
                  onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                />
              </div>

              {/* Role / Status Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status / Peran (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Nasabah Rumah Tangga, Pengusaha Kafe, Warga RT 03"
                  value={reviewForm.role}
                  onChange={(e) => setReviewForm({ ...reviewForm, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                />
              </div>

              {/* Comment Textarea */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ulasan / Pesan Pengalaman *
                </label>
                <textarea
                  rows="4"
                  required
                  placeholder="Tuliskan pengalaman Anda saat menimbang, menyetorkan sampah, atau mencairkan saldo di SampahPay..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Kirim Ulasan</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 12. ELEGANT ECO FOOTER */}
      <footer className="bg-slate-900 text-slate-400 text-xs pt-14 pb-10 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Col 1: Brand Info */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-md shadow-emerald-500/20 bg-white flex items-center justify-center border border-slate-700 p-0.5">
                  <img src="/logo.png" alt="Logo SampahPay" className="w-full h-full object-contain" />
                </div>
                <div>
                  <span className="font-extrabold text-white text-lg tracking-tight block leading-none">
                    Sampah<span className="text-emerald-400">Pay</span>
                  </span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest block mt-1">
                    Daur Ulang Digital Indonesia
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                Sistem pengelolaan bank sampah digital dan jaringan daur ulang terintegrasi. Mewujudkan sirkularitas material, transparansi penimbangan, dan kelestarian bumi untuk masa depan.
              </p>
            </div>

            {/* Col 2: Navigasi Menu */}
            <div className="lg:col-span-2 space-y-3.5">
              <h5 className="font-bold text-white text-xs uppercase tracking-wider">Navigasi</h5>
              <ul className="space-y-2.5">
                <li>
                  <button onClick={() => scrollToSection('tentang-kami')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Tentang Kami
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('layanan')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Layanan
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('solusi')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Solusi Kami
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('testimoni')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Ulasan Nasabah
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('blog')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Blog & Edukasi
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('kontak')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Kontak Kami
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Akses Portal */}
            <div className="lg:col-span-2 space-y-3.5">
              <h5 className="font-bold text-white text-xs uppercase tracking-wider">Akses Akun</h5>
              <ul className="space-y-2.5">
                <li>
                  <Link to="/login" className="hover:text-emerald-400 transition-colors">
                    Masuk Akun
                  </Link>
                </li>
                <li>
                  <Link to="/login?mode=register" className="hover:text-emerald-400 transition-colors">
                    Daftar Nasabah Baru
                  </Link>
                </li>
                <li>
                  <Link to="/login?portal=admin" className="hover:text-emerald-400 transition-colors">
                    Portal Petugas & Admin
                  </Link>
                </li>
                <li>
                  <button onClick={() => scrollToSection('kontak')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                    Bantuan & Konsultasi
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 4: Kontak Resmi */}
            <div className="lg:col-span-3 space-y-3.5">
              <h5 className="font-bold text-white text-xs uppercase tracking-wider">Kontak Resmi</h5>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    Jl. Gebang Lor No. 1, Gebang, Sukolilo, Surabaya, Jawa Timur
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>+62 887-1387-771</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>sampahpay04@gmail.com</span>
                </div>
              </div>
            </div>
          </div>

          {/* Copyright & Subtitle */}
          <div className="pt-7 border-t border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 sm:pr-16">
            <p>
              © {new Date().getFullYear()} SampahPay. Hak Cipta Dilindungi Undang-Undang.
            </p>
            <div className="flex items-center gap-3">
              <Link to="/login" className="text-emerald-400 hover:underline font-medium">
                Masuk Akun
              </Link>
              <span>•</span>
              <span>Bank Sampah Digital Terpadu</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
