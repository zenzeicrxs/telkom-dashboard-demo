import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
  Archive, Download, FileText, Calendar, TrendingUp, CheckCircle,
  ArrowRight, Printer, Search, Filter, FileSpreadsheet
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, Simulation, calculateTariff } from '../data/mockData';

type Period = '1m' | '6m' | '1y' | 'all';

const PERIOD_LABELS: Record<Period, string> = {
  '1m': '1 Bulan Terakhir',
  '6m': '6 Bulan Terakhir',
  '1y': '1 Tahun Terakhir',
  'all': 'Semua Waktu',
};

function filterByPeriod(sims: Simulation[], period: Period): Simulation[] {
  if (period === 'all') return sims;
  const now = new Date();
  const cutoff = new Date(now);
  if (period === '1m') cutoff.setMonth(cutoff.getMonth() - 1);
  if (period === '6m') cutoff.setMonth(cutoff.getMonth() - 6);
  if (period === '1y') cutoff.setFullYear(cutoff.getFullYear() - 1);
  return sims.filter(s => new Date(s.updated_at) >= cutoff);
}

function toCSV(sims: Simulation[], products: ReturnType<typeof useApp>['products']): string {
  const header = [
    'Kode Simulasi', 'Nama Pelanggan', 'Sektor', 'Lokasi',
    'Tanggal Pengajuan', 'Nomor Pengajuan',
    'Pagu Anggaran (IDR)', 'Nilai Kontrak (IDR)',
    'Witel (IDR)', 'Regional (IDR)', 'DWS (IDR)', 'HQ (IDR)',
    'Sales', 'Reviewer Legal', 'Tanggal Finalisasi',
    'Layanan (ringkasan)'
  ].join(',');

  const rows = sims.map(s => {
    const layananList = s.service_parameters.map(p => {
      const prod = products.find(pr => pr.id === p.product_id);
      return `${prod?.product_name ?? p.product_id} ${p.bandwidth}Mbps SLA${p.sla}%`;
    }).join(' | ');

    const row = [
      s.sim_code,
      `"${s.budget_input?.nama_pelanggan ?? ''}"`,
      `"${s.budget_input?.sektor ?? ''}"`,
      `"${s.budget_input?.lokasi ?? ''}"`,
      s.budget_input?.tanggal_pengajuan ?? '',
      s.budget_input?.nomor_pengajuan ?? '',
      s.budget_input?.pagu_anggaran ?? 0,
      s.revenue_splitting?.total_contract ?? 0,
      s.revenue_splitting?.nominal_witel ?? 0,
      s.revenue_splitting?.nominal_regional ?? 0,
      s.revenue_splitting?.nominal_dws ?? 0,
      s.revenue_splitting?.nominal_hq ?? 0,
      `"${s.sales_name}"`,
      `"${s.legal_review?.reviewer_name ?? ''}"`,
      s.updated_at.split('T')[0],
      `"${layananList}"`,
    ];
    return row.join(',');
  });

  return [header, ...rows].join('\n');
}

function downloadCSV(content: string, filename: string) {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const FinalsPage: React.FC = () => {
  const { simulations, products, currentUser } = useApp();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>('all');
  const [search, setSearch] = useState('');

  const allFinals = useMemo(
    () => simulations.filter(s => s.status === 'Final'),
    [simulations]
  );

  const byPeriod = useMemo(() => filterByPeriod(allFinals, period), [allFinals, period]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const base = !q ? byPeriod : byPeriod.filter(s =>
      s.sim_code.toLowerCase().includes(q) ||
      (s.budget_input?.nama_pelanggan ?? '').toLowerCase().includes(q) ||
      (s.budget_input?.sektor ?? '').toLowerCase().includes(q) ||
      s.sales_name.toLowerCase().includes(q)
    );
    // Selalu urutkan file final terbaru dari atas
    return [...base].sort((a, b) =>
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [byPeriod, search]);

  const totalContract = filtered.reduce((sum, s) => sum + (s.revenue_splitting?.total_contract ?? 0), 0);
  const totalWitel = filtered.reduce((sum, s) => sum + (s.revenue_splitting?.nominal_witel ?? 0), 0);
  const totalRegional = filtered.reduce((sum, s) => sum + (s.revenue_splitting?.nominal_regional ?? 0), 0);
  const totalDWS = filtered.reduce((sum, s) => sum + (s.revenue_splitting?.nominal_dws ?? 0), 0);
  const totalHQ = filtered.reduce((sum, s) => sum + (s.revenue_splitting?.nominal_hq ?? 0), 0);

  const handleDownloadCSV = () => {
    const csv = toCSV(filtered, products);
    const periodLabel = PERIOD_LABELS[period].replace(/\s/g, '_');
    downloadCSV(csv, `Simulasi_Final_Telkom_${periodLabel}_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handlePrintAll = () => {
    window.print();
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Archive size={20} style={{ color: '#1E3A5F' }} />
            Arsip File Final
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Simulasi yang telah difinalisasi — dapat diunduh dan diarsipkan
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownloadCSV}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <FileSpreadsheet size={15} className="text-green-600" />
            Unduh CSV
          </button>
          <button
            onClick={handlePrintAll}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-40"
            style={{ background: '#CC0000' }}
          >
            <Printer size={15} />
            Cetak Semua
          </button>
        </div>
      </div>

      {/* Period filter + search */}
      <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="flex items-center gap-2">
            <Calendar size={15} className="text-slate-400 shrink-0" />
            <span className="text-sm text-slate-600 font-medium shrink-0">Periode:</span>
            <div className="flex gap-1.5 flex-wrap">
              {(Object.entries(PERIOD_LABELS) as [Period, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setPeriod(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    period === key
                      ? 'text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  style={period === key ? { background: '#1E3A5F' } : {}}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="relative flex-1 min-w-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kode, pelanggan, sektor, sales..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
            />
          </div>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total File Final', value: filtered.length, unit: 'simulasi', color: '#1E3A5F', bg: '#E0E7FF' },
          { label: 'Total Kontrak', value: `Rp ${(totalContract / 1e9).toFixed(2)} M`, unit: '', color: '#CC0000', bg: '#FEE2E2' },
          { label: 'Witel (40%)', value: `Rp ${(totalWitel / 1e6).toFixed(1)} Jt`, unit: '', color: '#D97706', bg: '#FEF3C7' },
          { label: 'DWS (25%)', value: `Rp ${(totalDWS / 1e6).toFixed(1)} Jt`, unit: '', color: '#7C3AED', bg: '#F5F3FF' },
          { label: 'HQ (15%)', value: `Rp ${(totalHQ / 1e6).toFixed(1)} Jt`, unit: '', color: '#16A34A', bg: '#DCFCE7' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
            <p className="text-xs text-slate-500 font-medium mb-1">{s.label}</p>
            <p className="text-lg font-bold text-slate-800">{s.value}</p>
            {s.unit && <p className="text-xs text-slate-400">{s.unit}</p>}
          </div>
        ))}
      </div>

      {/* Files list */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-200 py-16 text-center text-slate-400">
          <Archive size={40} className="mx-auto mb-3 text-slate-200" />
          <p className="text-sm font-semibold text-slate-500">Belum ada file final</p>
          <p className="text-xs mt-1">
            {period !== 'all' ? `Tidak ada simulasi final dalam periode ${PERIOD_LABELS[period]}.` : 'Finalisasikan simulasi yang sudah disetujui Legal.'}
          </p>
          {period !== 'all' && (
            <button onClick={() => setPeriod('all')} className="mt-3 text-blue-600 text-xs font-medium hover:text-blue-700">
              Lihat semua periode
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Download info */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Menampilkan <strong>{filtered.length}</strong> dari <strong>{allFinals.length}</strong> file final
              {period !== 'all' && ` · ${PERIOD_LABELS[period]}`}
            </p>
            <button
              onClick={handleDownloadCSV}
              className="flex items-center gap-1.5 text-xs text-green-700 font-medium hover:text-green-800"
            >
              <Download size={13} /> Unduh {filtered.length} data (.csv)
            </button>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-1 gap-4">
            {filtered.map(sim => {
              const approvedDate = sim.legal_review?.reviewed_at
                ? new Date(sim.legal_review.reviewed_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
                : '-';
              const finalDate = new Date(sim.updated_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
              const hasDiscount = sim.service_parameters.some(p => p.discount_percent || p.custom_price);

              return (
                <div key={sim.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                  {/* Card header */}
                  <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#1E3A5F' }}>
                        <FileText size={16} className="text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-800">{sim.sim_code}</span>
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">Final</span>
                          {hasDiscount && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Harga Nego</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {sim.budget_input?.nomor_pengajuan ?? '-'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/simulations/${sim.id}`)}
                        className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        <ArrowRight size={12} /> Buka
                      </button>
                      <button
                        onClick={() => {
                          navigate(`/simulations/${sim.id}`);
                          setTimeout(() => window.print(), 500);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-white rounded-lg text-xs font-medium hover:opacity-90"
                        style={{ background: '#CC0000' }}
                      >
                        <Printer size={12} /> Cetak PDF
                      </button>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="px-5 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Pelanggan */}
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Pelanggan</div>
                      <div className="text-sm font-semibold text-slate-800 truncate">
                        {sim.budget_input?.nama_pelanggan ?? '-'}
                      </div>
                      <div className="text-xs text-slate-500">{sim.budget_input?.sektor ?? '-'}</div>
                      <div className="text-xs text-slate-400 truncate">{sim.budget_input?.lokasi ?? '-'}</div>
                    </div>

                    {/* Nilai kontrak */}
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Nilai Kontrak</div>
                      <div className="text-sm font-bold" style={{ color: '#CC0000' }}>
                        {sim.revenue_splitting ? formatCurrency(sim.revenue_splitting.total_contract) : '-'}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Pagu: {sim.budget_input ? formatCurrency(sim.budget_input.pagu_anggaran) : '-'}
                      </div>
                    </div>

                    {/* Revenue split summary */}
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Revenue Splitting</div>
                      {sim.revenue_splitting ? (
                        <div className="space-y-0.5">
                          {[
                            { label: 'Witel', val: sim.revenue_splitting.nominal_witel, color: '#CC0000' },
                            { label: 'Regional', val: sim.revenue_splitting.nominal_regional, color: '#1E3A5F' },
                            { label: 'DWS', val: sim.revenue_splitting.nominal_dws, color: '#D97706' },
                            { label: 'HQ', val: sim.revenue_splitting.nominal_hq, color: '#16A34A' },
                          ].map(u => (
                            <div key={u.label} className="flex items-center justify-between text-xs">
                              <span className="text-slate-500">{u.label}</span>
                              <span className="font-semibold" style={{ color: u.color }}>
                                {formatCurrency(u.val)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : '-'}
                    </div>

                    {/* Metadata */}
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Info</div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <CheckCircle size={11} className="text-green-500" />
                          Disetujui: {approvedDate}
                        </div>
                        <div className="text-xs text-slate-500">
                          Sales: {sim.sales_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          Legal: {sim.legal_review?.reviewer_name ?? '-'}
                        </div>
                        <div className="text-xs text-slate-400">
                          Finalisasi: {finalDate}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Layanan summary */}
                  <div className="px-5 pb-4">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Layanan</div>
                    <div className="flex flex-wrap gap-2">
                      {sim.service_parameters.map(p => {
                        const prod = products.find(pr => pr.id === p.product_id);
                        const hasCustomPricing = p.discount_percent || p.custom_price;
                        return (
                          <span key={p.id} className={`text-xs px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 ${
                            hasCustomPricing
                              ? 'bg-green-50 border-green-200 text-green-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}>
                            {prod?.product_name ?? p.product_id}
                            <span className="opacity-60">·</span>
                            {p.bandwidth}Mbps
                            <span className="opacity-60">·</span>
                            SLA {p.sla}%
                            {hasCustomPricing && (
                              <span className="bg-green-200 text-green-800 px-1 rounded text-[9px]">
                                {p.discount_percent ? `-${p.discount_percent}%` : 'Nego'}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};