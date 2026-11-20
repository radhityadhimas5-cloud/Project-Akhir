import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  TrendingUp,
  Lightbulb,
  Info,
  Clock,
  CheckCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { userPortalAPI } from '../../services/api';
import { Link } from 'react-router-dom';
import Loading from '../../components/Loading';

export default function UserNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await userPortalAPI.getNotifications();
      if (res.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        read: true,
      }))
    );
  };

  const handleToggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const filteredNotifications = notifications.filter((item) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'UNREAD') return !item.read;
    return item.type === filterType;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getNotifIcon = (type) => {
    switch (type) {
      case 'success':
        return (
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        );
      case 'info':
        return (
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
            <TrendingUp className="w-5 h-5" />
          </div>
        );
      case 'tip':
        return (
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
            <Lightbulb className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-2xl bg-slate-50 text-slate-600 flex items-center justify-center shrink-0 border border-slate-100">
            <Bell className="w-5 h-5" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* 1. Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Pusat Notifikasi & Informasi
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                {unreadCount} Baru
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Informasi terkini mengenai perubahan harga sampah, status verifikasi setoran, dan tips lingkungan.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Tandai Semua Dibaca</span>
          </button>
        )}
      </div>

      {/* 2. Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterType('ALL')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            filterType === 'ALL'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Semua ({notifications.length})
        </button>
        <button
          onClick={() => setFilterType('UNREAD')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            filterType === 'UNREAD'
              ? 'bg-rose-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Belum Dibaca ({unreadCount})
        </button>
        <button
          onClick={() => setFilterType('info')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            filterType === 'info'
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Update Harga Acuan
        </button>
        <button
          onClick={() => setFilterType('success')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            filterType === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Status Transaksi
        </button>
        <button
          onClick={() => setFilterType('tip')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            filterType === 'tip'
              ? 'bg-amber-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Tips & Edukasi
        </button>
      </div>

      {/* 3. Notifications List */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <Loading message="Memuat daftar notifikasi..." />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center max-w-sm mx-auto">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">Tidak Ada Notifikasi</h3>
          <p className="text-xs text-slate-400 mt-1">
            Saat ini tidak ada notifikasi yang sesuai dengan filter yang dipilih.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-4 sm:p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                notif.read
                  ? 'bg-white border-slate-200/80 opacity-90'
                  : 'bg-emerald-50/40 border-emerald-200/90 shadow-xs'
              }`}
            >
              {getNotifIcon(notif.type)}

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-bold text-slate-900 text-sm">{notif.title}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {notif.time}
                    </span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-rose-500" title="Belum dibaca" />
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {notif.message}
                </p>

                {/* Contextual Action Link depending on type */}
                <div className="mt-3 flex items-center gap-3">
                  {notif.type === 'info' && (
                    <Link
                      to="/user/waste"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                    >
                      <span>Cek Harga Sampah Terkini</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                  {notif.type === 'success' && (
                    <Link
                      to="/user/history"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                    >
                      <span>Lihat Riwayat & Struk</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                  {notif.type === 'tip' && (
                    <Link
                      to="/user/waste"
                      className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-800"
                    >
                      <span>Pelajari Jenis Material</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}

                  <button
                    onClick={() => handleToggleRead(notif.id)}
                    className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer ml-auto"
                  >
                    {notif.read ? 'Tandai belum dibaca' : 'Tandai dibaca'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
