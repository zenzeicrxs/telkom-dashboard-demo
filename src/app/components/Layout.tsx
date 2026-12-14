import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { SimtaraBrand } from './TelkomBrand';
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  LayoutDashboard, FileText, PlusCircle, ClipboardCheck,
  LogOut, Menu, X, Package, History, Bell, User, Archive,
  Clock, AlertTriangle, Ban, CheckCircle, ChevronRight, BarChart3
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const navItemsSales = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Simulasi Baru', icon: PlusCircle, path: '/new-simulation' },
  { label: 'Daftar Simulasi', icon: FileText, path: '/simulations' },
  { label: 'Katalog Produk', icon: Package, path: '/products' },
  { label: 'Arsip File Final', icon: Archive, path: '/finals' },
  { label: 'Laporan Eksekutif', icon: BarChart3, path: '/reports' },
];

const navItemsLegal = [
  { label: 'Dashboard Legal', icon: LayoutDashboard, path: '/legal' },
  { label: 'Antrian Review', icon: ClipboardCheck, path: '/legal/queue' },
  { label: 'Riwayat Review', icon: History, path: '/legal/history' },
  { label: 'Arsip File Final', icon: Archive, path: '/finals' },
  { label: 'Laporan Eksekutif', icon: BarChart3, path: '/reports' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout, simulations } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);


  const isLegal = currentUser?.role === 'legal';
  const isAdmin = currentUser?.role === 'admin';
  const navItems = isAdmin ? [...navItemsSales, { label: 'Admin Setup', icon: User, path: '/admin' }] : isLegal ? navItemsLegal : navItemsSales;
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

  // Token dapat kedaluwarsa ketika backend di-restart atau sesi sudah tidak
  // valid. Arahkan satu kali ke login agar request berikutnya tidak berulang 401.
  useEffect(() => {
    const handleExpiredSession = () => navigate('/login', { replace: true });
    window.addEventListener('telkom:auth-expired', handleExpiredSession);
    return () => window.removeEventListener('telkom:auth-expired', handleExpiredSession);
  }, [navigate]);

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
    if (status === 'Menunggu Legal') return 'Siap ditinjau';
    if (status === 'Dibatalkan') return 'Simulasi dibatalkan';
    if (status === 'Revisi') return 'Ada catatan revisi';
    if (status === 'Disetujui') return 'Simulasi disetujui';
    return status;
  };

  const getNotifMessage = (status: string) => {
    if (status === 'Menunggu Legal') return 'Periksa rincian dan berikan hasil review.';
    if (status === 'Revisi') return 'Lihat catatan Legal dan sesuaikan simulasi.';
    if (status === 'Disetujui') return 'Lanjutkan ke finalisasi dan dokumen.';
    if (status === 'Dibatalkan') return 'Pengajuan ditarik oleh Sales.';
    return 'Buka simulasi untuk melihat rinciannya.';
  };

  return (
    <div className={`telkom-workspace flex h-screen bg-slate-50 overflow-hidden ${location.pathname === '/dashboard' ? 'sales-workspace' : ''}`}>
      {/* Sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 z-30 transform transition-transform duration-300
        lg:relative lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        flex flex-col telkom-sidebar
      `}>

        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="py-1"><SimtaraBrand className="w-[185px]" /></div>
          <button aria-label="Tutup navigasi" onClick={() => setSidebarOpen(false)} className="text-slate-600 lg:hidden hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-4">
          {navItems.map(item => (
            <Link
              aria-current={isActive(item.path) ? 'page' : undefined}
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className="group mb-0.5 flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 aria-[current=page]:bg-slate-100 aria-[current=page]:font-bold aria-[current=page]:text-slate-900"
            >
              <item.icon size={18} aria-hidden="true" className="shrink-0 text-slate-500 group-aria-[current=page]:text-red-700" />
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
        <div className="px-3 py-4 border-t border-slate-200">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: '#e21e26' }}>
              {currentUser?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-slate-800 text-xs font-semibold truncate">{currentUser?.name}</div>
              <div className="text-slate-500 text-xs truncate">{isAdmin ? 'Admin' : isLegal ? 'Tim Legal' : 'Account Sales'}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 text-xs transition-all"
          >
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="telkom-topbar bg-white border-b border-slate-200 px-4 lg:px-6 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              aria-label="Buka navigasi" onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-semibold text-slate-800">
              {navItems.find(item => isActive(item.path))?.label ?? 'Simulasi'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <Popover open={notifOpen} onOpenChange={setNotifOpen}>
              <PopoverTrigger asChild>
              <button
                aria-label={`Notifikasi, ${notifCount} perlu perhatian`}
                className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Bell size={18} />
                {notifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                    {notifCount}
                  </span>
                )}
              </button>

              </PopoverTrigger>
                <PopoverContent aria-label="Notifikasi" align="end" sideOffset={12} collisionPadding={16} className="w-[380px] max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-lg border border-slate-200 p-0 overflow-hidden">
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
                      aria-label="Tutup notifikasi" onClick={() => setNotifOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {/* List */}
                  <div className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain">
                    {notifications.length === 0 ? (
                      <div className="px-6 py-10 text-center text-slate-400">
                        <Bell size={28} className="mx-auto mb-2 text-slate-200" />
                        <p className="text-sm font-medium text-slate-700">Belum ada notifikasi</p><p className="text-xs text-slate-500 mt-2">Pembaruan simulasi akan tampil di sini.</p>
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
                            className="group w-full text-left px-5 py-4 hover:bg-slate-50 focus-visible:bg-slate-50 transition-colors flex items-start gap-3"
                          >
                            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 mt-0.5">
                              {getNotifIcon(sim.status)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold leading-5 text-slate-800">{getNotifLabel(sim.status)}</p>
                              <p className="mt-1 text-xs font-medium text-slate-700 truncate" title={sim.budget_input?.nama_pelanggan}>
                                {sim.budget_input?.nama_pelanggan || 'Pelanggan belum diisi'}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-slate-500">{getNotifMessage(sim.status)}</p>
                              <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[10px] leading-4 text-slate-500">
                                <span>{sim.sim_code}</span><span aria-hidden="true">·</span>
                                <time dateTime={sim.updated_at}>{new Date(sim.updated_at).toLocaleDateString('id-ID', {
                                  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                })}</time>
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
                        Buka daftar simulasi →
                      </button>
                    </div>
                  )}
                </PopoverContent>
            </Popover>

          </div>
        </header>

        {/* Page content */}
        <main key={location.pathname} className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
