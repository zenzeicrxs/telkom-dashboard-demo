import { FieldSelect, SelectItem } from '../components/ui/select';
import React, { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Filter, TrendingUp, Clock3, CircleCheck, AlertTriangle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { formatCurrency, Simulation, SimulationStatus } from '../data/mockData';

type Period = '3m' | '6m' | '1y' | 'all';

const PERIODS: Record<Period, string> = { '3m': '3 Bulan', '6m': '6 Bulan', '1y': '1 Tahun', all: 'Semua' };
const STATUS_OPTIONS: Array<SimulationStatus | 'Semua'> = ['Semua', 'Draft', 'Simulated', 'Menunggu Legal', 'Revisi', 'Disetujui', 'Final', 'Dibatalkan'];

const dateInPeriod = (date: string, period: Period) => {
  if (period === 'all') return true;
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - (period === '3m' ? 3 : period === '6m' ? 6 : 12));
  return new Date(date) >= cutoff;
};

const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export const ExecutiveReportPage: React.FC = () => {
  const { simulations } = useApp();
  const [period, setPeriod] = useState<Period>('6m');
  const [status, setStatus] = useState<SimulationStatus | 'Semua'>('Semua');

  const filtered = useMemo(() => simulations.filter(sim =>
    dateInPeriod(sim.updated_at, period) && (status === 'Semua' || sim.status === status)
  ), [period, simulations, status]);

  const metrics = useMemo(() => {
    const contractValue = filtered.reduce((total, sim) => total + (sim.revenue_splitting?.total_contract ?? 0), 0);
    const finalCount = filtered.filter(sim => sim.status === 'Final').length;
    const approvedCount = filtered.filter(sim => ['Disetujui', 'Final'].includes(sim.status)).length;
    const reviewed = filtered.filter(sim => sim.legal_review?.reviewed_at);
    const averageReviewDays = reviewed.length
      ? reviewed.reduce((total, sim) => total + Math.max(0, new Date(sim.legal_review!.reviewed_at).getTime() - new Date(sim.created_at).getTime()) / 86_400_000, 0) / reviewed.length
      : 0;
    const submissionCount = filtered.filter(sim => !['Draft', 'Simulated'].includes(sim.status)).length;
    return { contractValue, finalCount, approvedCount, averageReviewDays, submissionCount };
  }, [filtered]);

  const chartData = useMemo(() => STATUS_OPTIONS.slice(1).map(name => ({
    name: name === 'Menunggu Legal' ? 'Menunggu' : name,
    jumlah: filtered.filter(sim => sim.status === name).length,
    nilai: Math.round(filtered.filter(sim => sim.status === name).reduce((sum, sim) => sum + (sim.revenue_splitting?.total_contract ?? 0), 0) / 1_000_000),
  })), [filtered]);

  const exportReport = () => {
    const header = ['Kode', 'Pelanggan', 'Sales', 'Status', 'Tanggal Dibuat', 'Nilai Kontrak', 'Pagu', 'Durasi Review (hari)'];
    const rows = filtered.map(sim => {
      const reviewDays = sim.legal_review?.reviewed_at
        ? ((new Date(sim.legal_review.reviewed_at).getTime() - new Date(sim.created_at).getTime()) / 86_400_000).toFixed(1)
        : '';
      return [sim.sim_code, sim.budget_input?.nama_pelanggan, sim.sales_name, sim.status, sim.created_at.slice(0, 10), sim.revenue_splitting?.total_contract ?? 0, sim.budget_input?.pagu_anggaran ?? 0, reviewDays];
    });
    const csv = [header, ...rows].map(row => row.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_Eksekutif_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { label: 'Nilai Pipeline', value: formatCurrency(metrics.contractValue), icon: TrendingUp, style: 'bg-blue-50 text-blue-700' },
    { label: 'Simulasi Final', value: String(metrics.finalCount), icon: CircleCheck, style: 'bg-green-50 text-green-700' },
    { label: 'Approval Rate', value: `${metrics.submissionCount ? Math.round(metrics.approvedCount / metrics.submissionCount * 100) : 0}%`, icon: BarChart3, style: 'bg-violet-50 text-violet-700' },
    { label: 'Rata-rata Review', value: metrics.averageReviewDays ? `${metrics.averageReviewDays.toFixed(1)} hari` : '-', icon: Clock3, style: 'bg-amber-50 text-amber-700' },
  ];

  return <div className="p-6 space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><BarChart3 size={21} className="text-blue-800" /> Laporan Eksekutif</h1>
        <p className="text-sm text-slate-500 mt-1">Ringkasan pipeline, performa approval, dan nilai kontrak untuk pengambilan keputusan.</p>
      </div>
      <button onClick={exportReport} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-green-600 hover:bg-green-700"><FileSpreadsheet size={15} /> Export CSV</button>
    </div>

    <div className="bg-white rounded-xl border border-slate-100 p-4 flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600"><Filter size={15} /> Filter laporan</div>
      <div className="flex flex-wrap gap-1.5">{(Object.entries(PERIODS) as [Period, string][]).map(([key, label]) => <button key={key} onClick={() => setPeriod(key)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${period === key ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{label}</button>)}</div>
      <FieldSelect label="Status laporan" value={String(status)} onValueChange={value => setStatus(value as SimulationStatus | 'Semua')} className="lg:ml-auto px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white">
        {STATUS_OPTIONS.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}
      </FieldSelect>
    </div>

    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">{cards.map(card => <div key={card.label} className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-xs text-slate-500">{card.label}</p><p className="text-xl font-bold text-slate-800 mt-1">{card.value}</p></div><div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.style}`}><card.icon size={18} /></div></div></div>)}</div>

    <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_0.65fr] gap-6">
      <section className="bg-white rounded-xl border border-slate-100 p-5"><h2 className="font-semibold text-slate-800 text-sm">Pipeline per Status</h2><p className="text-xs text-slate-400 mt-1">Jumlah simulasi dan nilai kontrak dalam juta rupiah.</p><ResponsiveContainer width="100%" height={290}><BarChart data={chartData} margin={{ top: 24, right: 8, left: -20, bottom: 14 }}><CartesianGrid stroke="#f1f5f9" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} /><YAxis tick={{ fontSize: 10 }} allowDecimals={false} /><Tooltip formatter={(value: number, name: string) => [name === 'nilai' ? `Rp ${value.toLocaleString('id-ID')} jt` : value, name === 'nilai' ? 'Nilai' : 'Jumlah']} /><Bar dataKey="jumlah" fill="#3d3d3d" radius={[4, 4, 0, 0]} /><Bar dataKey="nilai" fill="#e21e26" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></section>
      <section className="bg-white rounded-xl border border-slate-100 p-5"><h2 className="font-semibold text-slate-800 text-sm">Perlu Perhatian</h2><div className="mt-4 space-y-3"><div className="rounded-lg bg-amber-50 border border-amber-100 p-3 flex gap-3"><Clock3 size={17} className="text-amber-600 shrink-0" /><div><p className="text-xs font-semibold text-amber-800">Menunggu Legal</p><p className="text-sm font-bold text-amber-900">{filtered.filter(sim => sim.status === 'Menunggu Legal').length} simulasi</p></div></div><div className="rounded-lg bg-red-50 border border-red-100 p-3 flex gap-3"><AlertTriangle size={17} className="text-red-600 shrink-0" /><div><p className="text-xs font-semibold text-red-800">Perlu Revisi</p><p className="text-sm font-bold text-red-900">{filtered.filter(sim => sim.status === 'Revisi').length} simulasi</p></div></div><div className="text-xs text-slate-500 pt-1">Menampilkan {filtered.length} simulasi untuk filter aktif.</div></div></section>
    </div>
  </div>;
};
