import { FieldSelect, SelectItem } from '../components/ui/select';
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { PlusCircle, Search, Filter, ArrowRight, FileText, ChevronUp, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_COLORS, formatCurrency, SimulationStatus } from '../data/mockData';

const STATUS_LIST: SimulationStatus[] = ['Draft', 'Simulated', 'Menunggu Legal', 'Revisi', 'Disetujui', 'Final', 'Dibatalkan'];

export const SimulationListPage: React.FC = () => {
  const { simulations, currentUser } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortField, setSortField] = useState<'sim_code' | 'updated_at' | 'status'>('updated_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const isLegal = currentUser?.role === 'legal';

  // Legal hanya melihat simulasi yang sudah dikirim atau pernah diproses Legal.
  // Sales: Draft hanya muncul jika sudah ada budget_input (sudah disimpan data pagu)
  const mySims = isLegal
    ? simulations.filter(s =>
        ['Menunggu Legal', 'Revisi', 'Disetujui', 'Final', 'Dibatalkan'].includes(s.status)
      )
    : simulations.filter(s =>
        s.sales_id === currentUser?.id &&
        (s.status !== 'Draft' || !!s.revenue_splitting)
      );

  const filtered = mySims.filter(s => {
    const q = search.toLowerCase();
    const matchSearch =
      s.sim_code.toLowerCase().includes(q) ||
      (s.budget_input?.nama_pelanggan ?? '').toLowerCase().includes(q) ||
      (s.budget_input?.sektor ?? '').toLowerCase().includes(q);
    const matchStatus = filterStatus === 'all' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    // Unread items selalu di atas untuk legal
    if (isLegal) {
      if (a.legal_unread && !b.legal_unread) return -1;
      if (!a.legal_unread && b.legal_unread) return 1;
    }
    let aVal = '', bVal = '';
    if (sortField === 'sim_code') { aVal = a.sim_code; bVal = b.sim_code; }
    else if (sortField === 'updated_at') { aVal = a.updated_at; bVal = b.updated_at; }
    else { aVal = a.status; bVal = b.status; }
    return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
  });

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) => (
    <span className="ml-1 inline-flex flex-col">
      {sortField === field && sortDir === 'asc'
        ? <ChevronUp size={12} />
        : sortField === field && sortDir === 'desc'
          ? <ChevronDown size={12} />
          : <span className="opacity-30"><ChevronUp size={12} /></span>
      }
    </span>
  );

  const handleNew = () => navigate('/new-simulation');

  const unreadCount = isLegal ? mySims.filter(s => s.legal_unread).length : 0;

  // Filter STATUS_LIST untuk legal (exclude Draft)
  const statusOptions = isLegal
    ? STATUS_LIST.filter(s => s !== 'Draft')
    : STATUS_LIST;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">
            {isLegal ? 'Semua Simulasi' : 'Daftar Simulasi Saya'}
          </h1>
          <p className="text-slate-500 text-sm">
            {mySims.length} total simulasi
            {unreadCount > 0 && (
              <span className="ml-2 bg-red-100 text-red-600 text-xs font-semibold px-2 py-0.5 rounded-full">
                {unreadCount} belum dibaca
              </span>
            )}
          </p>
        </div>
        {!isLegal && (
          <button
            onClick={handleNew}
            className="flex items-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90"
            style={{ background: '#e21e26' }}
          >
            <PlusCircle size={16} />
            Simulasi Baru
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kode simulasi, nama pelanggan, sektor..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-400" />
            <FieldSelect label="Status simulasi"
              value={String(filterStatus)}
              onValueChange={value => setFilterStatus(value)}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 bg-white"
            >
              <SelectItem value="all">Semua Status</SelectItem>
              {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </FieldSelect>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-4 py-3 text-slate-600 font-semibold cursor-pointer select-none"
                  onClick={() => toggleSort('sim_code')}>
                  Kode Sim <SortIcon field="sim_code" />
                </th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">Nama Pelanggan</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">Sektor</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">Nilai Kontrak</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold cursor-pointer select-none"
                  onClick={() => toggleSort('status')}>
                  Status <SortIcon field="status" />
                </th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold cursor-pointer select-none"
                  onClick={() => toggleSort('updated_at')}>
                  Update <SortIcon field="updated_at" />
                </th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((sim) => {
                const isUnread = isLegal && sim.legal_unread;
                return (
                  <tr
                    key={sim.id}
                    onClick={() => navigate(`/simulations/${sim.id}`)}
                    className={`border-b border-slate-50 cursor-pointer transition-colors ${
                      isUnread ? 'bg-blue-50 hover:bg-blue-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isUnread ? 'bg-blue-100' : 'bg-red-50'}`}>
                            <FileText size={12} style={{ color: isUnread ? '#2563EB' : '#e21e26' }} />
                          </div>
                          {isUnread && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white" />
                          )}
                        </div>
                        <span className={`font-semibold ${isUnread ? 'text-blue-900' : 'text-slate-800'}`}>
                          {sim.sim_code}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`font-medium ${isUnread ? 'text-blue-800' : 'text-slate-700'}`}>
                        {sim.budget_input?.nama_pelanggan ?? <span className="text-slate-400 italic">Belum diisi</span>}
                      </div>
                      {isLegal && (
                        <div className="text-xs text-slate-400">{sim.sales_name}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {sim.budget_input?.sektor ?? '-'}
                    </td>
                    <td className="px-4 py-3">
                      {sim.revenue_splitting
                        ? <span className="font-semibold text-slate-800">
                            {formatCurrency(sim.revenue_splitting.total_contract)}
                          </span>
                        : <span className="text-slate-400 italic text-xs">Belum dihitung</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[sim.status]}`}>
                        {sim.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">
                      {new Date(sim.updated_at).toLocaleDateString('id-ID', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <ArrowRight size={16} className="text-slate-300" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {sorted.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <FileText size={32} className="mx-auto mb-2 text-slate-200" />
              <p className="text-sm">Tidak ada simulasi yang sesuai filter.</p>
              {!isLegal && (
                <button onClick={handleNew} className="mt-2 text-red-600 text-sm font-medium hover:text-red-700">
                  Buat simulasi baru
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 text-xs text-slate-400 text-right">
        Menampilkan {sorted.length} dari {mySims.length} simulasi
      </div>
    </div>
  );
};
