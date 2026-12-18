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

  // Router form
  const [routerForm, setRouterForm] = useState({
    name: '',
    host: '',
    port: '8728',
    username: 'admin',
    password: '',
    rosVersion: 'v7',
    dnsName: 'hotspot.lulut.net',
  });

  // Voucher form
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
    { key: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'routers', label: 'Routers', icon: <RouterIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900/80 backdrop-blur-xl border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col justify-between print:hidden">
        <div>
          <div className="flex items-center gap-3 px-2 py-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Wifi className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight">EugineBill Lite</h1>
              <p className="text-xs text-slate-400">Hotspot Manager</p>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 px-2">
              Active Router
            </label>
            <select
              value={selectedRouterId}
              onChange={(e) => setSelectedRouterId(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === item.key
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden md:block pt-4 border-t border-slate-800 text-xs text-slate-500 px-2">
          Client Lulut Edition &bull; ROS v6 & v7
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {statusMsg && (
          <div
            className={`mb-6 flex items-center gap-2 px-4 py-3 rounded-xl border text-sm print:hidden ${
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
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Dashboard</h2>
                <p className="text-sm text-slate-400">
                  {selectedRouter ? `${selectedRouter.name} (${selectedRouter.host})` : 'Pilih atau tambahkan router'}
                </p>
              </div>
              <button
                onClick={fetchRouterData}
                disabled={loading || !selectedRouterId}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium transition disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Active Users</span>
                  <Wifi className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-3xl font-bold">{activeUsers.length}</div>
                <div className="text-xs text-slate-500 mt-1">Sedang online</div>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>CPU Load</span>
                  <Cpu className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-3xl font-bold">{resource?.cpuLoad || '-'}</div>
                <div className="text-xs text-slate-500 mt-1">{resource?.boardName || 'MikroTik'}</div>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Uptime</span>
                  <Clock className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-xl font-bold truncate">{resource?.uptime || '-'}</div>
                <div className="text-xs text-slate-500 mt-1">ROS {resource?.version || '-'}</div>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Penjualan Hari Ini</span>
                  <BarChart3 className="w-4 h-4 text-violet-400" />
                </div>
                <div className="text-2xl font-bold">
                  Rp {(reports?.today.revenue || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">{reports?.today.count || 0} voucher terjual</div>
              </div>
            </div>
          </div>
        )}

        {/* GENERATE VOUCHER */}
        {activeTab === 'generate' && (
          <div className="space-y-6">
            <div className="print:hidden">
              <h2 className="text-2xl font-bold mb-1">Generate Voucher</h2>
              <p className="text-sm text-slate-400">Buat voucher hotspot massal langsung ke MikroTik</p>
            </div>

            <form
              onSubmit={handleGenerateVouchers}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden"
            >
              <div>
                <label className="block text-xs text-slate-400 mb-1">Profile Hotspot</label>
                <select
                  value={voucherForm.profileName}
                  onChange={(e) => setVoucherForm({ ...voucherForm, profileName: e.target.value })}
                  required
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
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
                <label className="block text-xs text-slate-400 mb-1">Jumlah Voucher</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={voucherForm.quantity}
                  onChange={(e) => setVoucherForm({ ...voucherForm, quantity: Number(e.target.value) })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Harga per Voucher (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={voucherForm.pricePerUnit}
                  onChange={(e) => setVoucherForm({ ...voucherForm, pricePerUnit: Number(e.target.value) })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Prefix</label>
                <input
                  type="text"
                  value={voucherForm.prefix}
                  onChange={(e) => setVoucherForm({ ...voucherForm, prefix: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Panjang Kode</label>
                <input
                  type="number"
                  min={4}
                  max={12}
                  value={voucherForm.length}
                  onChange={(e) => setVoucherForm({ ...voucherForm, length: Number(e.target.value) })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Mode Login</label>
                <select
                  value={voucherForm.mode}
                  onChange={(e) => setVoucherForm({ ...voucherForm, mode: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="SAME">Username = Password</option>
                  <option value="RANDOM">Username & Password Acak</option>
                </select>
              </div>

              <div className="md:col-span-3 flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  {loading ? 'Generating...' : 'Generate Voucher'}
                </button>
                {generatedVouchers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold transition"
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
                    className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-center print:bg-white print:text-black print:border-black"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-cyan-400 print:text-black font-bold">
                      {selectedRouter?.hotspotName || 'WIFI HOTSPOT'}
                    </div>
                    <div className="text-xs text-slate-400 print:text-gray-700 mb-1">{v.profile}</div>
                    <div className="text-base font-mono font-bold tracking-wider bg-slate-950 print:bg-gray-100 py-1.5 rounded border border-slate-800 print:border-gray-300">
                      {v.name}
                    </div>
                    {v.password !== v.name && (
                      <div className="text-xs font-mono mt-1 text-slate-300 print:text-black">
                        Pass: {v.password}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-500 print:text-gray-600 mt-1">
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
              <h2 className="text-2xl font-bold">Active Users ({activeUsers.length})</h2>
              <button
                onClick={fetchRouterData}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
            </div>
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">IP Address</th>
                    <th className="px-4 py-3">MAC Address</th>
                    <th className="px-4 py-3">Uptime</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {activeUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Tidak ada user yang sedang aktif
                      </td>
                    </tr>
                  )}
                  {activeUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-medium">{u.user}</td>
                      <td className="px-4 py-3 font-mono text-xs">{u.address}</td>
                      <td className="px-4 py-3 font-mono text-xs">{u.macAddress}</td>
                      <td className="px-4 py-3">{u.uptime}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleKickActive(u.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs"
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
              <h2 className="text-2xl font-bold">Hotspot Users ({hotspotUsers.length})</h2>
              <button
                onClick={fetchHotspotUsers}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
            </div>
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Profile</th>
                    <th className="px-4 py-3">Uptime</th>
                    <th className="px-4 py-3">Comment</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {hotspotUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono font-medium">{u.name}</td>
                      <td className="px-4 py-3">{u.profile}</td>
                      <td className="px-4 py-3">{u.uptime}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{u.comment}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs"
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
            <h2 className="text-2xl font-bold">Sales Report</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                <div className="text-sm text-slate-400">Penjualan Hari Ini</div>
                <div className="text-3xl font-bold mt-1">
                  Rp {(reports?.today.revenue || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">{reports?.today.count || 0} voucher</div>
              </div>
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                <div className="text-sm text-slate-400">Penjualan Bulan Ini</div>
                <div className="text-3xl font-bold mt-1">
                  Rp {(reports?.month.revenue || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">{reports?.month.count || 0} voucher</div>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Router</th>
                    <th className="px-4 py-3">Profile</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(reports?.recentBatches || []).map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {new Date(b.createdAt).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3">{b.router?.name}</td>
                      <td className="px-4 py-3">{b.profileName}</td>
                      <td className="px-4 py-3">{b.quantity}</td>
                      <td className="px-4 py-3 font-medium">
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
            <h2 className="text-2xl font-bold">Router Management</h2>
            <form
              onSubmit={handleAddRouter}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <input
                type="text"
                placeholder="Nama Router (misal: Lulut Utama)"
                value={routerForm.name}
                onChange={(e) => setRouterForm({ ...routerForm, name: e.target.value })}
                required
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="IP VPN / Host (misal: 10.10.10.2)"
                value={routerForm.host}
                onChange={(e) => setRouterForm({ ...routerForm, host: e.target.value })}
                required
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Port API (8728)"
                value={routerForm.port}
                onChange={(e) => setRouterForm({ ...routerForm, port: e.target.value })}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Username API"
                value={routerForm.username}
                onChange={(e) => setRouterForm({ ...routerForm, username: e.target.value })}
                required
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="password"
                placeholder="Password API"
                value={routerForm.password}
                onChange={(e) => setRouterForm({ ...routerForm, password: e.target.value })}
                required
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={routerForm.rosVersion}
                onChange={(e) => setRouterForm({ ...routerForm, rosVersion: e.target.value })}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              >
                <option value="v7">RouterOS v7</option>
                <option value="v6">RouterOS v6</option>
              </select>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition"
                >
                  {loading ? 'Menyimpan...' : 'Simpan & Test Koneksi'}
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {routers.map((r) => (
                <div
                  key={r.id}
                  className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold flex items-center gap-2">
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
