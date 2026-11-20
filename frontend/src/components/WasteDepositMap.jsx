import React, { useState } from 'react';
import {
  MapPin,
  Navigation,
  Clock,
  Phone,
  ExternalLink,
  Search,
  CheckCircle2,
  Building2,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DEPOSIT_LOCATIONS = [
  {
    id: 'LOC-001',
    name: 'Bank Sampah Induk SampahPay — PENS Sukolilo',
    type: 'Pusat Bank Sampah & Edukasi',
    badgeColor: 'emerald',
    address: 'Gedung D4 PENS, Jl. Raya ITS Sukolilo, Surabaya, Jawa Timur 60111',
    coordinates: { lat: -7.2758, lng: 112.7937 },
    openHours: 'Senin - Jumat: 08.00 - 16.00 WIB | Sabtu: 08.00 - 13.00 WIB',
    status: 'Buka Sekarang',
    statusColor: 'emerald',
    acceptedWaste: ['Plastik PET & HDPE', 'Kardus & Kertas', 'Logam & Kaleng', 'Minyak Jelantah', 'E-Waste'],
    pic: 'Pak Bambang (Koordinator PENS)',
    phone: '0812-3456-7890',
    facilities: ['Timbangan Digital Presisi', 'Armada Pick-Up Siap Jalan', 'Kasir Tunai Langsung', 'Area Drop-Off Luas'],
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3957.691974775438!2d112.79151247499982!3d-7.275841892731111!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7fa10ea2ae883%3A0xe303fe892038e860!2sPoliteknik%20Elektronika%20Negeri%20Surabaya!5e0!3m2!1sid!2sid!4v1700000000000!5m2!1sid!2sid',
    gmapsDirectUrl: 'https://maps.google.com/?q=-7.2758,112.7937',
  },
  {
    id: 'LOC-002',
    name: 'Unit Bank Sampah Mandiri — Keputih Indah',
    type: 'Unit Drop-Off Warga',
    badgeColor: 'blue',
    address: 'Balai RW 03, Jl. Keputih Tegal No. 18, Sukolilo, Surabaya 60111',
    coordinates: { lat: -7.2882, lng: 112.8021 },
    openHours: 'Rabu & Sabtu: 08.30 - 15.00 WIB',
    status: 'Buka Hari Ini',
    statusColor: 'blue',
    acceptedWaste: ['Plastik Botol', 'Kardus Tebal', 'Kaleng Minuman', 'Kaca / Botol'],
    pic: 'Bu Siti Rahayu',
    phone: '0819-8765-4321',
    facilities: ['Petugas Timbang Ramah', 'Struk Digital Langsung', 'Parkir Motor/Mobil'],
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3957.575635817293!2d112.799512!3d-7.288211!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7fa6ae7c7ab2b%3A0x10b77b819fbc490!2sKeputih%2C%20Sukolilo%2C%20Surabaya!5e0!3m2!1sid!2sid!4v1700000000001!5m2!1sid!2sid',
    gmapsDirectUrl: 'https://maps.google.com/?q=-7.2882,112.8021',
  },
  {
    id: 'LOC-003',
    name: 'TPS 3R & Drop-Off Mitra — Gebang Putih Asri',
    type: 'Pusat Pemilahan Terpadu',
    badgeColor: 'teal',
    address: 'Jl. Gebang Putih No. 42 (Dekat Asrama Mahasiswa PENS), Surabaya 60117',
    coordinates: { lat: -7.2801, lng: 112.7885 },
    openHours: 'Setiap Hari: 07.00 - 17.00 WIB',
    status: 'Buka Setiap Hari',
    statusColor: 'teal',
    acceptedWaste: ['Plastik Campuran', 'Kertas & Buku', 'Besi & Seng', 'Minyak Jelantah'],
    pic: 'Cak Hadi Prasetyo',
    phone: '0856-7890-1234',
    facilities: ['Mesin Press Kardus', 'Timbangan Gantung & Lantai', 'Terima Jumlah Besar'],
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3957.649320803138!2d112.786312!3d-7.280111!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7fa183b39d1b1%3A0x6b490f2fa5a73e1!2sGebang%20Putih%2C%20Sukolilo%2C%20Surabaya!5e0!3m2!1sid!2sid!4v1700000000002!5m2!1sid!2sid',
    gmapsDirectUrl: 'https://maps.google.com/?q=-7.2801,112.7885',
  },
  {
    id: 'LOC-004',
    name: 'Drop-Off Mandiri 24 Jam — Manyar Kertoarjo',
    type: 'Smart Eco-Locker 24 Jam',
    badgeColor: 'purple',
    address: 'Pos Eco-Point Taman Flora, Jl. Manyar Kertoarjo No. 25, Surabaya 60118',
    coordinates: { lat: -7.2842, lng: 112.7661 },
    openHours: 'Buka 24 Jam Non-Stop (Self-Service Smart Bin)',
    status: '24 Jam Otomatis',
    statusColor: 'purple',
    acceptedWaste: ['Botol Plastik Air Mineral (PET)', 'Kaleng Minuman Aluminium'],
    pic: 'Helpdesk Otomatis SampahPay',
    phone: '0821-9988-7766',
    facilities: ['Scan Barcode Nasabah', 'Penghitung Botol Otomatis', 'Poin Masuk Instan'],
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3957.611029803138!2d112.763912!3d-7.284211!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7fa45b3b39d1b%3A0x6b490f2fa5a73e2!2sTaman%20Flora%20Bratang%20Surabaya!5e0!3m2!1sid!2sid!4v1700000000003!5m2!1sid!2sid',
    gmapsDirectUrl: 'https://maps.google.com/?q=-7.2842,112.7661',
  },
  {
    id: 'LOC-005',
    name: 'Unit Bank Sampah Komersial — Rungkut Megah',
    type: 'Unit Perkantoran & Industri',
    badgeColor: 'amber',
    address: 'Kompleks Rungkut Megah Raya Blok B-12, Jl. Raya Kalirungkut, Surabaya',
    coordinates: { lat: -7.3195, lng: 112.7753 },
    openHours: 'Senin - Jumat: 09.00 - 16.30 WIB',
    status: 'Buka Hari Kerja',
    statusColor: 'amber',
    acceptedWaste: ['Kertas HVS Kantor', 'Kardus Packaging', 'Elektronik / PCB Bekas', 'Plastik Wrap'],
    pic: 'Ibu Ratna Dewi',
    phone: '0813-4455-6677',
    facilities: ['Faktur Pajak Perusahaan', 'Armada Truk Pengangkut', 'Layanan Jemput Rutin'],
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3957.281029803138!2d112.773112!3d-7.319511!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7fae5b3b39d1b%3A0x6b490f2fa5a73e3!2sRungkut%20Megah%20Raya%20Surabaya!5e0!3m2!1sid!2sid!4v1700000000004!5m2!1sid!2sid',
    gmapsDirectUrl: 'https://maps.google.com/?q=-7.3195,112.7753',
  },
];

export default function WasteDepositMap() {
  const [selectedLocation, setSelectedLocation] = useState(DEPOSIT_LOCATIONS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');

  const filteredLocations = DEPOSIT_LOCATIONS.filter((loc) => {
    const matchesSearch =
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.type.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterType === 'ALL') return matchesSearch;
    if (filterType === 'PENS') return matchesSearch && loc.name.includes('PENS');
    if (filterType === '24JAM') return matchesSearch && loc.openHours.includes('24 Jam');
    if (filterType === 'SUKOLILO') return matchesSearch && loc.address.includes('Sukolilo');
    return matchesSearch;
  });

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200/70 mb-2">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>Peta Titik Penyetoran Sampah (Drop-Off Points)</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Cari Lokasi Bank Sampah Terdekat
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Temukan lokasi Bank Sampah Induk (PENS Sukolilo), Unit Drop-Off, dan Eco-Locker 24 jam untuk menyetorkan sampah terpilah secara langsung.
          </p>
        </div>

        {/* Action Button: Setor Online Drop-Off */}
        <Link
          to="/user/waste?action=deposit"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <span>Ajukan Setor Sekarang</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 pb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari lokasi, daerah, atau nama jalan (cth: PENS, Keputih, Manyar)..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === 'ALL'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Semua ({DEPOSIT_LOCATIONS.length})
          </button>
          <button
            onClick={() => setFilterType('PENS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === 'PENS'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            🎓 Kampus PENS
          </button>
          <button
            onClick={() => setFilterType('SUKOLILO')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === 'SUKOLILO'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Wilayah Sukolilo
          </button>
          <button
            onClick={() => setFilterType('24JAM')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === '24JAM'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ⚡ Buka 24 Jam
          </button>
        </div>
      </div>

      {/* Main Grid: Interactive Map (Left) & Location Cards List (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Embedded Map View (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="relative w-full h-[360px] sm:h-[440px] rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm bg-slate-100 group">
            <iframe
              title={selectedLocation.name}
              src={selectedLocation.mapEmbedUrl}
              className="w-full h-full border-0"
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>

            {/* Floating Info Overlay on Map */}
            <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-200 shadow-lg pointer-events-none">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider">
                  Titik Terpilih
                </span>
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 mt-1 line-clamp-1">
                {selectedLocation.name}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                {selectedLocation.address}
              </p>
            </div>

            {/* Quick Button to Open in Google Maps Native */}
            <a
              href={selectedLocation.gmapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-2 bg-slate-900/90 hover:bg-slate-900 text-white rounded-xl text-xs font-bold backdrop-blur-md shadow-lg transition-all hover:scale-105"
            >
              <Navigation className="w-3.5 h-3.5 text-emerald-400" />
              <span>Buka Petunjuk Arah</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          </div>

          {/* Selected Location Feature Highlights */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Fasilitas & Layanan di Titik Ini:
              </span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {selectedLocation.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedLocation.facilities.map((fac, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200/90 shadow-2xs"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{fac}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Location Cards List (5 cols) */}
        <div className="lg:col-span-5 flex flex-col space-y-3 max-h-[540px] overflow-y-auto pr-1">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Pilih Titik Lokasi ({filteredLocations.length}):
          </span>

          {filteredLocations.map((loc) => {
            const isSelected = selectedLocation.id === loc.id;
            return (
              <div
                key={loc.id}
                onClick={() => setSelectedLocation(loc)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between text-left ${
                  isSelected
                    ? 'bg-emerald-50/70 border-emerald-400 shadow-sm ring-2 ring-emerald-500/20'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                      <Building2 className="w-3 h-3 text-emerald-700" />
                      <span>{loc.type}</span>
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 font-mono">{loc.id}</span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 mt-2 leading-snug">
                    {loc.name}
                  </h4>

                  <p className="text-xs text-slate-500 mt-1 flex items-start gap-1.5 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{loc.address}</span>
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span className="truncate max-w-[150px]">{loc.openHours.split('|')[0]}</span>
                  </span>

                  <span className="flex items-center gap-1 font-bold text-emerald-700 hover:underline">
                    <span>Lihat di Peta</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}

          {filteredLocations.length === 0 && (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
              Tidak ada lokasi yang cocok dengan pencarian "{searchQuery}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
