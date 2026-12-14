import { useState, useEffect, useMemo } from 'react';
import {
  Eye,
  RefreshCw,
  ShieldCheck,
  User,
  Users2,
  UserCog,
  PiggyBank,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { userAPI } from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import Loading from '../components/Loading';
import StatCard from '../components/StatCard';
import { useAuth } from '../contexts/AuthContext';
import { formatDate } from '../utils/formatters';

const ROLE_META = {
  user: {
    label: 'Nasabah',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    icon: User,
  },
  customer: {
    label: 'Nasabah',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    icon: User,
  },
  staff: {
    label: 'Staff',
    badgeClass: 'bg-teal-50 text-teal-700 border border-teal-200',
    icon: UserCog,
  },
  bendahara: {
    label: 'Bendahara',
    badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200',
    icon: PiggyBank,
  },
  administrator: {
    label: 'Administrator',
    badgeClass: 'bg-purple-50 text-purple-700 border border-purple-200',
    icon: ShieldCheck,
  },
};

export default function UserManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user: currentAuthUser } = useAuth();

  const roleFilter = searchParams.get('role') || 'all';
  const setRoleFilter = (role) => {
    const next = new URLSearchParams(searchParams);
    if (!role || role === 'all') {
      next.delete('role');
    } else {
      next.set('role', role);
    }
    setSearchParams(next, { replace: true });
  };

  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await userAPI.getAll();
      if (res.success) {
        setAllUsers(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    userAPI
      .getAll()
      .then((res) => {
        if (active && res.success) {
          setAllUsers(res.data || []);
        }
      })
      .catch((err) => {
        console.error('Error fetching users:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    const counts = {
      total: allUsers.length,
      nasabah: 0,
      staff: 0,
      bendahara: 0,
      active: 0,
    };

    allUsers.forEach((u) => {
      const r = (u.role || '').trim().toLowerCase();
      if (r === 'user' || r === 'customer') counts.nasabah += 1;
      else if (r === 'staff') counts.staff += 1;
      else if (r === 'bendahara') counts.bendahara += 1;
      if ((u.status || '').toLowerCase() === 'active') counts.active += 1;
    });

    return counts;
  }, [allUsers]);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      const r = (u.role || '').trim().toLowerCase();
      const s = (u.status || '').trim().toLowerCase();

      if (roleFilter !== 'all') {
        if (roleFilter === 'User') {
          if (r !== 'user' && r !== 'customer') return false;
        } else if (r !== roleFilter.toLowerCase()) {
          return false;
        }
      }

      if (statusFilter !== 'all' && s !== statusFilter.toLowerCase()) {
        return false;
      }

      return true;
    });
  }, [allUsers, roleFilter, statusFilter]);

  const getRoleMeta = (role) => {
    const key = (role || '').trim().toLowerCase();
    return (
      ROLE_META[key] || {
        label: role || 'Pengguna',
        badgeClass: 'bg-slate-50 text-slate-700 border border-slate-200',
        icon: User,
      }
    );
  };

  const columns = [
    {
      header: 'Pengguna',
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={
              row.avatar ||
              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
            }
            alt={row.name}
            className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200"
          />
          <div>
            <span className="font-semibold text-slate-900 block">{row.name}</span>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="font-mono">{row.id}</span>
              {row.id === currentAuthUser?.id && (
                <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.2 rounded">
                  (Anda)
                </span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Alamat Email & Kontak',
      accessor: 'email',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="font-medium text-slate-700">{row.email}</div>
          <div className="text-slate-400">{row.phone || '-'}</div>
        </div>
      ),
    },
    {
      header: 'Peran (Role)',
      accessor: 'role',
      render: (row) => {
        const meta = getRoleMeta(row.role);
        const Icon = meta.icon;
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.badgeClass}`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{meta.label}</span>
          </span>
        );
      },
    },
    {
      header: 'Status Akun',
      accessor: 'status',
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
            row.status === 'active'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {row.status === 'active' ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : (
            <XCircle className="w-3 h-3" />
          )}
          <span className="capitalize">{row.status === 'active' ? 'Aktif' : 'Nonaktif'}</span>
        </span>
      ),
    },
    {
      header: 'Terdaftar',
      accessor: 'created_at',
      render: (row) => (
        <span className="text-xs text-slate-500">{formatDate(row.created_at)}</span>
      ),
    },
    {
      header: 'Monitoring',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end">
          <button
            onClick={() => setSelectedUser(row)}
            title="Lihat Detail Monitoring Akun"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Detail</span>
          </button>
        </div>
      ),
    },
  ];

  const selectedMeta = selectedUser ? getRoleMeta(selectedUser.role) : null;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Monitoring Akun Pengguna
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
              Mode Monitoring (Read-Only)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pemantauan read-only seluruh akun Nasabah, Staff Operasional, dan Bendahara tanpa hak ubah data.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadUsers}
            title="Muat Ulang"
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {/* Role Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setRoleFilter('User')}
          className="text-left transition-transform active:scale-[0.99] cursor-pointer"
        >
          <StatCard
            title="Akun Nasabah"
            value={summary.nasabah}
            icon={Users2}
            color="emerald"
            subtitle="Klik untuk filter akun nasabah"
          />
        </button>
        <button
          type="button"
          onClick={() => setRoleFilter('Staff')}
          className="text-left transition-transform active:scale-[0.99] cursor-pointer"
        >
          <StatCard
            title="Akun Staff"
            value={summary.staff}
            icon={UserCog}
            color="blue"
            subtitle="Operator & penimbangan"
          />
        </button>
        <button
          type="button"
          onClick={() => setRoleFilter('Bendahara')}
          className="text-left transition-transform active:scale-[0.99] cursor-pointer"
        >
          <StatCard
            title="Akun Bendahara"
            value={summary.bendahara}
            icon={PiggyBank}
            color="amber"
            subtitle="Keuangan & penjualan"
          />
        </button>
        <button
          type="button"
          onClick={() => setRoleFilter('all')}
          className="text-left transition-transform active:scale-[0.99] cursor-pointer"
        >
          <StatCard
            title="Total Akun Aktif"
            value={`${summary.active} / ${summary.total}`}
            icon={ShieldCheck}
            color="purple"
            subtitle="Tampilkan seluruh akun"
          />
        </button>
      </div>

      {/* Main Table */}
      {loading && allUsers.length === 0 ? (
        <Loading message="Memuat data monitoring akun..." />
      ) : (
        <DataTable
          columns={columns}
          data={filteredUsers}
          searchPlaceholder="Cari nama, email, atau peran..."
          searchKeys={['id', 'name', 'email', 'role', 'phone']}
          filterComponent={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">Semua Peran</option>
                <option value="User">Nasabah</option>
                <option value="Staff">Staff</option>
                <option value="Bendahara">Bendahara</option>
                <option value="Administrator">Administrator</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
          }
        />
      )}

      {/* Read-only Detail Modal */}
      <Modal
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title="Detail Monitoring Akun (Read-Only)"
      >
        {selectedUser && selectedMeta && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
              <img
                src={
                  selectedUser.avatar ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
                }
                alt={selectedUser.name}
                className="w-12 h-12 rounded-2xl object-cover ring-1 ring-slate-200"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-slate-900 text-sm truncate">
                  {selectedUser.name}
                </h4>
                <p className="text-[11px] font-mono text-slate-500">{selectedUser.id}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${selectedMeta.badgeClass}`}
                  >
                    <span>{selectedMeta.label}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      selectedUser.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {selectedUser.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 bg-white border border-slate-200/80 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </span>
                <span className="font-semibold text-slate-800">{selectedUser.email}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Phone className="w-3.5 h-3.5" />
                  <span>No. Telepon</span>
                </span>
                <span className="font-semibold text-slate-800">
                  {selectedUser.phone || '-'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Terdaftar</span>
                </span>
                <span className="font-semibold text-slate-800">
                  {formatDate(selectedUser.created_at)}
                </span>
              </div>
              {selectedUser.customer_id && (
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <span className="text-slate-400">ID Profil Nasabah</span>
                  <button
                    type="button"
                    onClick={() => {
                      const cid = selectedUser.customer_id;
                      setSelectedUser(null);
                      navigate(`/customers/${cid}`);
                    }}
                    className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    <span>{selectedUser.customer_id}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
