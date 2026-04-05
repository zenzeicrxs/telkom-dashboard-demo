import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  LayoutDashboard, FileText, PlusCircle, ClipboardCheck,
  LogOut, Menu, X, Package, History, Bell, User, Archive,
  Clock, AlertTriangle, Ban, CheckCircle, ChevronRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const navItemsSales = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Simulasi Baru', icon: PlusCircle, path: '/new-simulation' },
  { label: 'Daftar Simulasi', icon: FileText, path: '/simulations' },
  { label: 'Katalog Produk', icon: Package, path: '/products' },
  { label: 'Arsip File Final', icon: Archive, path: '/finals' },
];

const navItemsLegal = [
  { label: 'Dashboard Legal', icon: LayoutDashboard, path: '/legal' },
  { label: 'Antrian Review', icon: ClipboardCheck, path: '/legal/queue' },
  { label: 'Riwayat Review', icon: History, path: '/legal/history' },
  { label: 'Arsip File Final', icon: Archive, path: '/finals' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout, simulations } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const isLegal = currentUser?.role === 'legal';
  const navItems = isLegal ? navItemsLegal : navItemsSales;
  const pendingCount = simulations.filter(s => s.status === 'Menunggu Legal').length;

  // Notifikasi untuk Legal: unread simulations (pending + dibatalkan)
  const legalNotifs = isLegal
    ? simulations.filter(s => s.legal_unread && s.status !== 'Draft')
    : [];

  // Notifikasi untuk Sales: simulasi yg perlu tindakan (Revisi, Disetujui)
  const salesNotifs = !isLegal
    ? simulations.filter(s =>
        s.sales_id === currentUser?.id &&
        ['Revisi', 'Disetujui'].includes(s.status)
      )
    : [];

  const notifications = (isLegal ? legalNotifs : salesNotifs)
    .slice()
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  const notifCount = notifications.length;

  // Tutup notif panel jika klik di luar
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) =>
    location.pathname === path ||
    (path !== '/dashboard' && path !== '/legal' && location.pathname.startsWith(path));

  const getNotifIcon = (status: string) => {
    if (status === 'Menunggu Legal') return <Clock size={13} className="text-amber-500" />;
    if (status === 'Dibatalkan') return <Ban size={13} className="text-slate-500" />;
    if (status === 'Revisi') return <AlertTriangle size={13} className="text-orange-500" />;
    if (status === 'Disetujui') return <CheckCircle size={13} className="text-green-500" />;
    return <FileText size={13} className="text-slate-400" />;
  };

  const getNotifLabel = (status: string) => {
    if (status === 'Menunggu Legal') return 'Menunggu review Anda';
    if (status === 'Dibatalkan') return 'Dibatalkan oleh Sales';
    if (status === 'Revisi') return 'Perlu direvisi';
    if (status === 'Disetujui') return 'Siap difinalisasi';
    return status;
  };

  const getNotifBg = (status: string) => {
    if (status === 'Menunggu Legal') return 'bg-amber-50 border-amber-100';
    if (status === 'Dibatalkan') return 'bg-slate-50 border-slate-200';
    if (status === 'Revisi') return 'bg-orange-50 border-orange-100';
    if (status === 'Disetujui') return 'bg-green-50 border-green-100';
    return 'bg-white border-slate-100';
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 z-30 transform transition-transform duration-300
        lg:relative lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        flex flex-col
      `} style={{ background: 'linear-gradient(160deg, #1E3A5F 0%, #0f2440 100%)' }}>

        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#CC0000' }}>
              <span className="text-white text-xs font-black">T</span>
            </div>
            <div>
              <div className="text-white text-sm font-black tracking-wider">TELKOM</div>
              <div className="text-blue-300 text-[9px] font-medium tracking-widest">WITEL SULBAGSEL</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="text-white/60 lg:hidden hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Role badge */}
        <div className="px-4 py-3">
          <div className="bg-white/10 rounded-lg px-3 py-2">
            <div className="text-white/50 text-[10px] uppercase tracking-widest">Login sebagai</div>
            <div className="text-white text-xs font-semibold capitalize mt-0.5">
              {isLegal ? '⚖️ Tim Legal' : '🎯 Account Sales'}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          <div className="text-white/30 text-[9px] uppercase tracking-widest px-2 mb-2">Menu Utama</div>
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm transition-all ${
                isActive(item.path)
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-white/60 hover:bg-white/8 hover:text-white'
              }`}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
              {/* Hanya badge merah untuk jumlah pending di Antrian Review */}
              {item.path === '/legal/queue' && pendingCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {pendingCount}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* User */}
        <div className="px-3 py-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: '#CC0000' }}>
              {currentUser?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-xs font-semibold truncate">{currentUser?.name}</div>
              <div className="text-white/40 text-[10px] truncate">{currentUser?.username}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/60 hover:bg-white/8 hover:text-white text-xs transition-all"
          >
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="text-slate-800 text-sm font-semibold">Sistem Pre-Sales DSS</div>
              <div className="text-slate-400 text-[11px]">Simulasi Tarif & Automated Revenue Splitting</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen(v => !v)}
                className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Bell size={18} />
                {notifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                    {notifCount}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 overflow-hidden">
                  {/* Header */}
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="text-sm font-semibold text-slate-800">
                      Notifikasi
                      {notifCount > 0 && (
                        <span className="ml-2 bg-red-100 text-red-600 text-xs font-bold px-1.5 py-0.5 rounded-full">
                          {notifCount}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {/* List */}
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-slate-400">
                        <Bell size={28} className="mx-auto mb-2 text-slate-200" />
                        <p className="text-sm">Tidak ada notifikasi baru</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {notifications.map(sim => (
                          <button
                            key={sim.id}
                            onClick={() => {
                              navigate(`/simulations/${sim.id}`);
                              setNotifOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 border-l-2 ${
                              sim.status === 'Menunggu Legal' ? 'border-amber-400' :
                              sim.status === 'Dibatalkan' ? 'border-slate-400' :
                              sim.status === 'Revisi' ? 'border-orange-400' :
                              sim.status === 'Disetujui' ? 'border-green-400' : 'border-transparent'
                            }`}
                          >
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              sim.status === 'Menunggu Legal' ? 'bg-amber-100' :
                              sim.status === 'Dibatalkan' ? 'bg-slate-100' :
                              sim.status === 'Revisi' ? 'bg-orange-100' :
                              sim.status === 'Disetujui' ? 'bg-green-100' : 'bg-slate-100'
                            }`}>
                              {getNotifIcon(sim.status)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-xs font-bold text-slate-800">{sim.sim_code}</span>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                  sim.status === 'Menunggu Legal' ? 'bg-amber-100 text-amber-700' :
                                  sim.status === 'Dibatalkan' ? 'bg-slate-200 text-slate-600' :
                                  sim.status === 'Revisi' ? 'bg-orange-100 text-orange-700' :
                                  sim.status === 'Disetujui' ? 'bg-green-100 text-green-700' : ''
                                }`}>
                                  {sim.status}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 font-medium truncate">
                                {sim.budget_input?.nama_pelanggan ?? 'Belum ada pelanggan'}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {getNotifLabel(sim.status)}
                                {sim.status === 'Dibatalkan' && sim.cancelled_notes && (
                                  <span className="italic ml-1">"{sim.cancelled_notes}"</span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-300 mt-0.5">
                                {new Date(sim.updated_at).toLocaleDateString('id-ID', {
                                  day: '2-digit', month: 'short', year: 'numeric',
                                  hour: '2-digit', minute: '2-digit'
                                })}
                              </div>
                            </div>
                            <ChevronRight size={13} className="text-slate-300 shrink-0 mt-1" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  {notifications.length > 0 && (
                    <div className="px-4 py-2.5 border-t border-slate-100 text-center">
                      <button
                        onClick={() => {
                          navigate(isLegal ? '/legal/queue' : '/simulations');
                          setNotifOpen(false);
                        }}
                        className="text-xs text-red-600 font-semibold hover:text-red-700"
                      >
                        Lihat semua →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-sm text-slate-600">
              <User size={14} />
              <span className="font-medium">{currentUser?.name}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};