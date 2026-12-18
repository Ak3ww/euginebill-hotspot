'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Wifi,
  Router as RouterIcon,
  Ticket,
  Users,
  BarChart3,
  Plus,
  Trash2,
  Printer,
  RefreshCw,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Clock,
  Activity,
  Zap,
  ShieldCheck,
  Server,
  ArrowUpRight,
  HardDrive,
} from 'lucide-react';

interface RouterItem {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  rosVersion: string;
  hotspotName?: string;
  dnsName?: string;
}

interface HotspotProfile {
  id: string;
  name: string;
  rateLimit?: string;
  sharedUsers?: string;
  sessionTimeout?: string;
}

interface ActiveUser {
  id: string;
  user: string;
  address: string;
  macAddress: string;
  uptime: string;
  bytesIn: string;
  bytesOut: string;
}

interface HotspotUser {
  id: string;
  name: string;
  password?: string;
  profile: string;
  uptime?: string;
  comment?: string;
}

interface SystemResource {
  version: string;
  boardName: string;
  cpuLoad: string;
  freeMemory: string;
  totalMemory: string;
  uptime: string;
}

interface GeneratedVoucher {
  name: string;
  password: string;
  profile: string;
  comment?: string;
}

interface ReportData {
  today: { revenue: number; count: number };
  month: { revenue: number; count: number };
  recentBatches: Array<{
    id: string;
    profileName: string;
    quantity: number;
    totalPrice: number;
    mode: string;
    createdAt: string;
    router: { name: string };
    createdBy: { name: string };
  }>;
}

type TabKey = 'dashboard' | 'generate' | 'active' | 'users' | 'reports' | 'routers';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [routers, setRouters] = useState<RouterItem[]>([]);
  const [selectedRouterId, setSelectedRouterId] = useState<string>('');
  const [profiles, setProfiles] = useState<HotspotProfile[]>([]);
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [hotspotUsers, setHotspotUsers] = useState<HotspotUser[]>([]);
  const [resource, setResource] = useState<SystemResource | null>(null);
  const [reports, setReports] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [routerForm, setRouterForm] = useState({
    name: '',
    host: '',
    port: '8728',
    username: 'admin',
    password: '',
    rosVersion: 'v7',
    dnsName: 'hotspot.lulut.net',
  });

  const [voucherForm, setVoucherForm] = useState({
    profileName: '',
    quantity: 10,
    prefix: 'LLT-',
    length: 6,
    mode: 'SAME',
    pricePerUnit: 5000,
  });
  const [generatedVouchers, setGeneratedVouchers] = useState<GeneratedVoucher[]>([]);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 5000);
  };

  const fetchRouters = useCallback(async () => {
    try {
      const res = await fetch('/api/routers');
      const data = await res.json();
      if (data.routers) {
        setRouters(data.routers);
        if (data.routers.length > 0 && !selectedRouterId) {
          setSelectedRouterId(data.routers[0].id);
        }
      }
    } catch {
      showStatus('error', 'Gagal memuat daftar router');
    }
  }, [selectedRouterId]);

  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch('/api/reports');
      const data = await res.json();
      if (!data.error) setReports(data);
    } catch {
      // ignore
    }
  }, []);

  const fetchRouterData = useCallback(async () => {
    if (!selectedRouterId) return;
    setLoading(true);
    try {
      const [profRes, actRes] = await Promise.all([
        fetch(`/api/hotspot/profiles?routerId=${selectedRouterId}`),
        fetch(`/api/hotspot/active?routerId=${selectedRouterId}`),
      ]);
      const profData = await profRes.json();
      const actData = await actRes.json();

      if (profData.profiles) {
        setProfiles(profData.profiles);
        if (profData.profiles.length > 0 && !voucherForm.profileName) {
          setVoucherForm((prev) => ({ ...prev, profileName: profData.profiles[0].name }));
        }
      }
      if (actData.activeUsers) setActiveUsers(actData.activeUsers);
      if (actData.resource) setResource(actData.resource);
    } catch {
      showStatus('error', 'Gagal terhubung ke MikroTik');
    } finally {
      setLoading(false);
    }
  }, [selectedRouterId, voucherForm.profileName]);

  const fetchHotspotUsers = useCallback(async () => {
    if (!selectedRouterId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/hotspot/vouchers?routerId=${selectedRouterId}`);
      const data = await res.json();
      if (data.users) setHotspotUsers(data.users);
    } catch {
      showStatus('error', 'Gagal memuat daftar user hotspot');
    } finally {
      setLoading(false);
    }
  }, [selectedRouterId]);

  useEffect(() => {
    fetchRouters();
    fetchReports();
  }, [fetchRouters, fetchReports]);

  useEffect(() => {
    if (selectedRouterId) {
      fetchRouterData();
    }
  }, [selectedRouterId, fetchRouterData]);

  useEffect(() => {
    if (activeTab === 'users' && selectedRouterId) {
      fetchHotspotUsers();
    }
    if (activeTab === 'reports') {
      fetchReports();
    }
  }, [activeTab, selectedRouterId, fetchHotspotUsers, fetchReports]);

  const handleAddRouter = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/routers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(routerForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan router');
      showStatus('success', `Router ${routerForm.name} berhasil disimpan!`);
      setRouterForm({ ...routerForm, name: '', host: '', password: '' });
      await fetchRouters();
    } catch (err: unknown) {
      showStatus('error', err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRouter = async (id: string) => {
    if (!confirm('Hapus router ini?')) return;
    await fetch(`/api/routers/${id}`, { method: 'DELETE' });
    if (selectedRouterId === id) setSelectedRouterId('');
    fetchRouters();
  };

  const handleGenerateVouchers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRouterId) return showStatus('error', 'Pilih router terlebih dahulu');
    setLoading(true);
    try {
      const res = await fetch('/api/hotspot/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...voucherForm, routerId: selectedRouterId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal generate voucher');
      setGeneratedVouchers(data.vouchers || []);
      showStatus('success', `${data.vouchers?.length || 0} voucher berhasil dibuat!`);
      fetchReports();
    } catch (err: unknown) {
      showStatus('error', err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleKickActive = async (activeId: string) => {
    await fetch(`/api/hotspot/active?routerId=${selectedRouterId}&activeId=${encodeURIComponent(activeId)}`, {
      method: 'DELETE',
    });
    showStatus('success', 'User aktif berhasil diputus');
    fetchRouterData();
  };

  const handleDeleteUser = async (userId: string) => {
    await fetch(`/api/hotspot/vouchers?routerId=${selectedRouterId}&userId=${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
    showStatus('success', 'User hotspot berhasil dihapus');
    fetchHotspotUsers();
  };

  const selectedRouter = routers.find((r) => r.id === selectedRouterId);

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'dashboard', label: 'Dashboard', icon: <Activity className="w-4 h-4" /> },
    { key: 'generate', label: 'Generate Voucher', icon: <Ticket className="w-4 h-4" /> },
    { key: 'active', label: 'Active Users', icon: <Wifi className="w-4 h-4" /> },
    { key: 'users', label: 'Hotspot Users', icon: <Users className="w-4 h-4" /> },
    { key: 'reports', label: 'Sales Report', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'routers', label: 'Routers', icon: <RouterIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col md:flex-row relative overflow-x-clip">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden print:hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      {/* Sidebar */}
      <aside className="relative z-10 w-full md:w-64 bg-slate-900/60 backdrop-blur-2xl border-b md:border-b-0 md:border-r border-white/10 p-4 flex flex-col justify-between print:hidden">
        <div>
          <div className="flex items-center gap-3 px-2 py-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <Wifi className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white">EugineBill Lite</h1>
              <p className="text-[11px] text-cyan-400 font-medium">Client Lulut &bull; Hotspot</p>
            </div>
          </div>

          <div className="mb-6 bg-white/[0.03] border border-white/10 rounded-xl p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Active Router
              </span>
              <span className={`w-2 h-2 rounded-full ${selectedRouter ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-600'}`} />
            </div>
            <select
              value={selectedRouterId}
              onChange={(e) => setSelectedRouterId(e.target.value)}
              className="w-full bg-slate-950/80 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {routers.length === 0 && <option value="">Belum ada router</option>}
              {routers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.rosVersion.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === item.key
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-cyan-300 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.key === 'active' && activeUsers.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 font-semibold">
                    {activeUsers.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden md:block pt-4 border-t border-white/10 text-[11px] text-slate-500 px-2">
          <div className="flex items-center gap-1.5 text-slate-400 mb-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>ROS v6 &amp; v7 Ready</span>
          </div>
          <span>v1.0.0 &bull; Local / VPS</span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative z-10 flex-1 p-4 md:p-8 overflow-y-auto">
        {statusMsg && (
          <div
            className={`mb-6 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm backdrop-blur-md print:hidden ${
              statusMsg.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-white">Hotspot Control Center</h2>
                <p className="text-sm text-slate-400">
                  {selectedRouter
                    ? `Terhubung ke ${selectedRouter.name} (${selectedRouter.host}:${selectedRouter.port})`
                    : 'Tambahkan router MikroTik untuk mulai mengelola hotspot'}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setActiveTab('generate')}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 transition"
                >
                  <Zap className="w-4 h-4" />
                  Buat Voucher
                </button>
                <button
                  onClick={fetchRouterData}
                  disabled={loading || !selectedRouterId}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-sm font-medium transition disabled:opacity-40"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            </div>

            {/* Onboarding Banner if no router */}
            {routers.length === 0 && (
              <div className="bg-gradient-to-r from-cyan-500/15 via-blue-600/10 to-transparent border border-cyan-500/30 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center shrink-0">
                    <Server className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Belum ada Router MikroTik terhubung</h3>
                    <p className="text-sm text-slate-300 mt-0.5">
                      Hubungkan router Client Lulut (ROS v6 atau v7) via IP VPN atau lokal untuk mulai generate voucher.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('routers')}
                  className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition"
                >
                  Tambah Router <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5 hover:border-cyan-500/30 transition">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">
                  <span>Active Users</span>
                  <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
                    <Wifi className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-white">{activeUsers.length}</div>
                <div className="text-xs text-slate-400 mt-1">Perangkat sedang online</div>
              </div>

              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5 hover:border-amber-500/30 transition">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">
                  <span>CPU Load</span>
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                    <Cpu className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-white">{resource?.cpuLoad || '—'}</div>
                <div className="text-xs text-slate-400 mt-1">{resource?.boardName || 'Menunggu koneksi'}</div>
              </div>

              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5 hover:border-emerald-500/30 transition">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">
                  <span>Uptime Router</span>
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-white truncate">{resource?.uptime || '—'}</div>
                <div className="text-xs text-slate-400 mt-1">RouterOS {resource?.version || '—'}</div>
              </div>

              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5 hover:border-violet-500/30 transition">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">
                  <span>Omzet Hari Ini</span>
                  <div className="p-2 rounded-lg bg-violet-500/10 text-violet-400">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-white">
                  Rp {(reports?.today.revenue || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-400 mt-1">{reports?.today.count || 0} voucher terjual</div>
              </div>
            </div>

            {/* 2-Column Rich Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Voucher Batches */}
              <div className="lg:col-span-2 bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white">Riwayat Generate Voucher</h3>
                  <button
                    onClick={() => setActiveTab('reports')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
                  >
                    Lihat Semua &rarr;
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-[11px] uppercase text-slate-400 border-b border-white/10">
                      <tr>
                        <th className="pb-2.5">Profile</th>
                        <th className="pb-2.5">Router</th>
                        <th className="pb-2.5">Qty</th>
                        <th className="pb-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {(reports?.recentBatches || []).slice(0, 5).map((b) => (
                        <tr key={b.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 font-medium text-slate-200">{b.profileName}</td>
                          <td className="py-3 text-slate-400 text-xs">{b.router?.name}</td>
                          <td className="py-3 text-slate-300">{b.quantity}</td>
                          <td className="py-3 text-right font-medium text-emerald-400">
                            Rp {b.totalPrice.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                      {(!reports?.recentBatches || reports.recentBatches.length === 0) && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-500 text-xs">
                            Belum ada transaksi generate voucher.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Quick Actions & Profiles */}
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5 space-y-4">
                <h3 className="font-semibold text-white">Akses Cepat (Mikhmon Flow)</h3>
                <div className="space-y-2.5">
                  <button
                    onClick={() => setActiveTab('generate')}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Ticket className="w-4 h-4 text-cyan-400" />
                      <div>
                        <div className="text-sm font-medium text-white">Generate &amp; Print</div>
                        <div className="text-xs text-slate-400">Buat voucher massal</div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => setActiveTab('active')}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-emerald-400" />
                      <div>
                        <div className="text-sm font-medium text-white">Monitor Active</div>
                        <div className="text-xs text-slate-400">{activeUsers.length} user online</div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => setActiveTab('routers')}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <HardDrive className="w-4 h-4 text-violet-400" />
                      <div>
                        <div className="text-sm font-medium text-white">Kelola Router</div>
                        <div className="text-xs text-slate-400">{routers.length} router tersimpan</div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GENERATE VOUCHER */}
        {activeTab === 'generate' && (
          <div className="space-y-6">
            <div className="print:hidden">
              <h2 className="text-2xl font-bold text-white mb-1">Generate Voucher</h2>
              <p className="text-sm text-slate-400">Buat voucher hotspot massal langsung ke MikroTik</p>
            </div>

            <form
              onSubmit={handleGenerateVouchers}
              className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden"
            >
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Profile Hotspot</label>
                <select
                  value={voucherForm.profileName}
                  onChange={(e) => setVoucherForm({ ...voucherForm, profileName: e.target.value })}
                  required
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                >
                  {profiles.length === 0 && <option value="">-- Muat Profile --</option>}
                  {profiles.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} ({p.rateLimit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Jumlah Voucher</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={voucherForm.quantity}
                  onChange={(e) => setVoucherForm({ ...voucherForm, quantity: Number(e.target.value) })}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Harga per Voucher (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={voucherForm.pricePerUnit}
                  onChange={(e) => setVoucherForm({ ...voucherForm, pricePerUnit: Number(e.target.value) })}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Prefix</label>
                <input
                  type="text"
                  value={voucherForm.prefix}
                  onChange={(e) => setVoucherForm({ ...voucherForm, prefix: e.target.value })}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Panjang Kode</label>
                <input
                  type="number"
                  min={4}
                  max={12}
                  value={voucherForm.length}
                  onChange={(e) => setVoucherForm({ ...voucherForm, length: Number(e.target.value) })}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Mode Login</label>
                <select
                  value={voucherForm.mode}
                  onChange={(e) => setVoucherForm({ ...voucherForm, mode: e.target.value })}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                >
                  <option value="SAME">Username = Password</option>
                  <option value="RANDOM">Username &amp; Password Acak</option>
                </select>
              </div>

              <div className="md:col-span-3 flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 transition disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  {loading ? 'Generating...' : 'Generate Voucher'}
                </button>
                {generatedVouchers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] border border-white/10 text-slate-100 text-sm font-semibold transition"
                  >
                    <Printer className="w-4 h-4" />
                    Print Voucher ({generatedVouchers.length})
                  </button>
                )}
              </div>
            </form>

            {generatedVouchers.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 print:grid-cols-3 print:gap-2">
                {generatedVouchers.map((v, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-900/90 border border-dashed border-cyan-500/40 rounded-xl p-3 text-center print:bg-white print:text-black print:border-black"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-cyan-400 print:text-black font-bold">
                      {selectedRouter?.hotspotName || 'WIFI HOTSPOT'}
                    </div>
                    <div className="text-xs text-slate-400 print:text-gray-700 mb-1.5">{v.profile}</div>
                    <div className="text-base font-mono font-bold tracking-wider bg-slate-950 print:bg-gray-100 py-1.5 rounded-lg border border-white/10 print:border-gray-300">
                      {v.name}
                    </div>
                    {v.password !== v.name && (
                      <div className="text-xs font-mono mt-1 text-slate-300 print:text-black">
                        Pass: {v.password}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 print:text-gray-600 mt-1.5 font-medium">
                      Rp {voucherForm.pricePerUnit.toLocaleString('id-ID')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACTIVE USERS */}
        {activeTab === 'active' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Active Users ({activeUsers.length})</h2>
              <button
                onClick={fetchRouterData}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
            </div>
            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white/[0.04] text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">IP Address</th>
                    <th className="px-4 py-3">MAC Address</th>
                    <th className="px-4 py-3">Uptime</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {activeUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                        Tidak ada user yang sedang aktif
                      </td>
                    </tr>
                  )}
                  {activeUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium text-white">{u.user}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-300">{u.address}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{u.macAddress}</td>
                      <td className="px-4 py-3 text-slate-300">{u.uptime}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleKickActive(u.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs font-medium"
                        >
                          <LogOut className="w-3 h-3" /> Kick
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HOTSPOT USERS */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Hotspot Users ({hotspotUsers.length})</h2>
              <button
                onClick={fetchHotspotUsers}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
            </div>
            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white/[0.04] text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Profile</th>
                    <th className="px-4 py-3">Uptime</th>
                    <th className="px-4 py-3">Comment</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {hotspotUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono font-medium text-white">{u.name}</td>
                      <td className="px-4 py-3 text-slate-300">{u.profile}</td>
                      <td className="px-4 py-3 text-slate-300">{u.uptime}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{u.comment}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs font-medium"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REPORTS */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Sales Report</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5">
                <div className="text-xs uppercase tracking-wider text-slate-400">Penjualan Hari Ini</div>
                <div className="text-3xl font-bold text-white mt-1.5">
                  Rp {(reports?.today.revenue || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-400 mt-1">{reports?.today.count || 0} voucher</div>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5">
                <div className="text-xs uppercase tracking-wider text-slate-400">Penjualan Bulan Ini</div>
                <div className="text-3xl font-bold text-white mt-1.5">
                  Rp {(reports?.month.revenue || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-400 mt-1">{reports?.month.count || 0} voucher</div>
              </div>
            </div>

            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white/[0.04] text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Router</th>
                    <th className="px-4 py-3">Profile</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(reports?.recentBatches || []).map((b) => (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {new Date(b.createdAt).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-slate-200">{b.router?.name}</td>
                      <td className="px-4 py-3 text-slate-300">{b.profileName}</td>
                      <td className="px-4 py-3 text-slate-300">{b.quantity}</td>
                      <td className="px-4 py-3 font-medium text-emerald-400">
                        Rp {b.totalPrice.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ROUTERS */}
        {activeTab === 'routers' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Router Management</h2>
            <form
              onSubmit={handleAddRouter}
              className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <input
                type="text"
                placeholder="Nama Router (misal: Lulut Utama)"
                value={routerForm.name}
                onChange={(e) => setRouterForm({ ...routerForm, name: e.target.value })}
                required
                className="bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="IP VPN / Host (misal: 10.10.10.2)"
                value={routerForm.host}
                onChange={(e) => setRouterForm({ ...routerForm, host: e.target.value })}
                required
                className="bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              />
              <input
                type="number"
                placeholder="Port API (8728)"
                value={routerForm.port}
                onChange={(e) => setRouterForm({ ...routerForm, port: e.target.value })}
                className="bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Username API"
                value={routerForm.username}
                onChange={(e) => setRouterForm({ ...routerForm, username: e.target.value })}
                required
                className="bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              />
              <input
                type="password"
                placeholder="Password API"
                value={routerForm.password}
                onChange={(e) => setRouterForm({ ...routerForm, password: e.target.value })}
                required
                className="bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              />
              <select
                value={routerForm.rosVersion}
                onChange={(e) => setRouterForm({ ...routerForm, rosVersion: e.target.value })}
                className="bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="v7">RouterOS v7</option>
                <option value="v6">RouterOS v6</option>
              </select>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 transition"
                >
                  {loading ? 'Menyimpan...' : 'Simpan & Test Koneksi'}
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {routers.map((r) => (
                <div
                  key={r.id}
                  className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-white flex items-center gap-2">
                      {r.name}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                        {r.rosVersion.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {r.host}:{r.port} &bull; User: {r.username}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteRouter(r.id)}
                    className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
