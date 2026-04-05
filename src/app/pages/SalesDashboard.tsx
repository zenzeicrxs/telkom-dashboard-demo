import React from 'react';
import { useNavigate } from 'react-router';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, RadialBarChart, RadialBar, Legend
} from 'recharts';
import {
  TrendingUp, FileText, Clock, CheckCircle, AlertTriangle,
  PlusCircle, ArrowRight, ChevronRight, Layers, Target
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, STATUS_COLORS, SimulationStatus } from '../data/mockData';

const BRAND = '#CC0000';
const NAVY  = '#1E3A5F';
const GREEN = '#16A34A';
const AMBER = '#D97706';
const PURPLE= '#7C3AED';

const STATUS_BAR_COLORS: Record<string, string> = {
  'Draft': '#94a3b8',
  'Menunggu Legal': AMBER,
  'Revisi': '#EA580C',
  'Disetujui': GREEN,
  'Final': '#2563EB',
  'Dibatalkan': '#cbd5e1',
};

// Custom tooltip untuk bar chart
const BarTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 text-xs">
      <div className="font-bold text-slate-800 mb-1">{label}</div>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.fill || p.color }} />
          <span className="text-slate-600">{p.name}:</span>
          <span className="font-semibold text-slate-800">
            Rp {Number(p.value).toLocaleString('id-ID')} Jt
          </span>
        </div>
      ))}
    </div>
  );
};

// Donut center label
const DonutCenterLabel = ({ cx, cy, total }: { cx: number; cy: number; total: string }) => (
  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
    <tspan x={cx} dy="-6" fontSize="10" fill="#94a3b8">Total Split</tspan>
    <tspan x={cx} dy="18" fontSize="11" fontWeight="700" fill="#1E3A5F">{total}</tspan>
  </text>
);

const StatCard: React.FC<{
  icon: React.ReactNode; label: string; value: string | number;
  sub?: string; color: string; trend?: string; trendUp?: boolean;
}> = ({ icon, label, value, sub, color, trend, trendUp }) => (
  <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
    <div className="flex items-start justify-between">
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-500 font-medium mb-1">{label}</p>
        <p className="text-2xl font-bold text-slate-800 truncate">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        {trend && (
          <p className={`text-xs font-medium mt-1 flex items-center gap-0.5 ${trendUp ? 'text-green-600' : 'text-orange-500'}`}>
            <TrendingUp size={11} /> {trend}
          </p>
        )}
      </div>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ml-2" style={{ background: color + '18' }}>
        <span style={{ color }}>{icon}</span>
      </div>
    </div>
  </div>
);

export const SalesDashboard: React.FC = () => {
  const { simulations, currentUser, createSimulation } = useApp();
  const navigate = useNavigate();

  const mySims = simulations.filter(s => s.sales_id === currentUser?.id);

  const statusCounts = {
    Draft: mySims.filter(s => s.status === 'Draft').length,
    'Menunggu Legal': mySims.filter(s => s.status === 'Menunggu Legal').length,
    Revisi: mySims.filter(s => s.status === 'Revisi').length,
    Disetujui: mySims.filter(s => s.status === 'Disetujui').length,
    Final: mySims.filter(s => s.status === 'Final').length,
  };

  const totalContract = mySims.reduce((s, sim) => s + (sim.revenue_splitting?.total_contract ?? 0), 0);
  const finalizedContract = mySims
    .filter(s => s.status === 'Final')
    .reduce((s, sim) => s + (sim.revenue_splitting?.total_contract ?? 0), 0);

  const recentSims = [...mySims]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5);

  // Bar chart data: nilai kontrak per simulasi dengan warna per status
  const barData = mySims
    .filter(s => s.revenue_splitting)
    .sort((a, b) => (a.revenue_splitting?.total_contract ?? 0) - (b.revenue_splitting?.total_contract ?? 0))
    .map(s => ({
      name: s.sim_code,
      customer: s.budget_input?.nama_pelanggan ?? '-',
      nilai: Math.round((s.revenue_splitting?.total_contract ?? 0) / 1e6),
      status: s.status,
      color: STATUS_BAR_COLORS[s.status] ?? '#94a3b8',
    }));

  // Area chart: tren nilai kontrak berdasarkan updated_at
  const areaData = [...mySims]
    .filter(s => s.revenue_splitting)
    .sort((a, b) => new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime())
    .map((s, i) => ({
      seq: `#${i + 1}`,
      kode: s.sim_code,
      nilai: Math.round((s.revenue_splitting?.total_contract ?? 0) / 1e6),
    }));

  // Donut: revenue splitting dari semua simulasi dengan revenue_splitting
  const totalRS = mySims.reduce((s, sim) => s + (sim.revenue_splitting?.total_contract ?? 0), 0);
  const donutData = [
    { name: 'Witel (40%)', value: Math.round(totalRS * 0.4 / 1e6), color: BRAND },
    { name: 'Regional (20%)', value: Math.round(totalRS * 0.2 / 1e6), color: NAVY },
    { name: 'DWS (25%)', value: Math.round(totalRS * 0.25 / 1e6), color: AMBER },
    { name: 'HQ (15%)', value: Math.round(totalRS * 0.15 / 1e6), color: GREEN },
  ];

  // Pipeline: progress funnel
  const pipelineStages = [
    { label: 'Draft', count: statusCounts.Draft, color: '#94a3b8', pct: 100 },
    { label: 'Menunggu Legal', count: statusCounts['Menunggu Legal'], color: AMBER, pct: 75 },
    { label: 'Revisi', count: statusCounts.Revisi, color: '#EA580C', pct: 50 },
    { label: 'Disetujui', count: statusCounts.Disetujui, color: GREEN, pct: 88 },
    { label: 'Final', count: statusCounts.Final, color: '#2563EB', pct: 100 },
  ];

  const handleNewSim = () => {
    const sim = createSimulation();
    navigate(`/simulations/${sim.id}`);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">
            Selamat datang, {currentUser?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Dashboard Account Sales · Pre-Sales DSS</p>
        </div>
        <button
          onClick={handleNewSim}
          className="flex items-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold shadow-sm hover:opacity-90 transition-all"
          style={{ background: BRAND }}
        >
          <PlusCircle size={16} />
          Buat Simulasi Baru
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<FileText size={20} />} label="Total Simulasi" value={mySims.length}
          sub="Semua status" color={NAVY} />
        <StatCard icon={<Clock size={20} />} label="Menunggu Review" value={statusCounts['Menunggu Legal']}
          sub="Dikirim ke Legal" color={AMBER} />
        <StatCard icon={<CheckCircle size={20} />} label="Disetujui & Final"
          value={statusCounts.Disetujui + statusCounts.Final}
          sub="Proses selesai" color={GREEN} />
        <StatCard icon={<TrendingUp size={20} />} label="Total Nilai Kontrak"
          value={totalContract >= 1e9
            ? `Rp ${(totalContract / 1e9).toFixed(2)} M`
            : `Rp ${(totalContract / 1e6).toFixed(0)} Jt`}
          sub={`Final: Rp ${(finalizedContract / 1e9).toFixed(2)} M`}
          color={BRAND} />
      </div>

      {/* Revision alerts */}
      {statusCounts.Revisi > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={18} className="text-orange-500 shrink-0" />
          <div className="flex-1">
            <div className="text-orange-800 text-sm font-semibold">Ada {statusCounts.Revisi} simulasi perlu direvisi</div>
            <div className="text-orange-600 text-xs mt-0.5">Tim Legal telah memberikan catatan. Klik untuk lihat detail.</div>
          </div>
          <button onClick={() => navigate('/simulations')}
            className="text-orange-600 text-xs font-semibold flex items-center gap-1 hover:text-orange-700 whitespace-nowrap">
            Lihat <ArrowRight size={12} />
          </button>
        </div>
      )}

      {/* Charts row 1: Bar nilai kontrak + Donut revenue splitting */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Bar chart — Nilai Kontrak per Simulasi */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Nilai Kontrak per Simulasi</h3>
              <p className="text-xs text-slate-400">Dalam jutaan Rupiah · warna berdasarkan status</p>
            </div>
            <div className="flex gap-3 flex-wrap justify-end">
              {Object.entries(STATUS_BAR_COLORS).slice(0, 5).map(([s, c]) => (
                <div key={s} className="flex items-center gap-1 text-[10px] text-slate-500">
                  <div className="w-2 h-2 rounded-sm" style={{ background: c }} />
                  {s}
                </div>
              ))}
            </div>
          </div>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={barData} layout="vertical" margin={{ top: 8, right: 24, left: 0, bottom: 4 }}
                barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }}
                  tickFormatter={v => `${v}Jt`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                  width={58} axisLine={false} tickLine={false} />
                <Tooltip content={<BarTooltip />} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="nilai" name="Nilai Kontrak" radius={[0, 6, 6, 0]} maxBarSize={24}>
                  {barData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Layers size={32} className="text-slate-200" />
              <p className="text-sm">Belum ada simulasi dengan data tarif</p>
              <button onClick={handleNewSim} className="text-xs text-red-600 font-medium hover:text-red-700">
                Buat simulasi baru →
              </button>
            </div>
          )}
        </div>

        {/* Donut chart — Revenue Splitting */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm flex flex-col">
          <div className="mb-1">
            <h3 className="text-sm font-semibold text-slate-800">Revenue Splitting</h3>
            <p className="text-xs text-slate-400">Distribusi dari semua simulasi</p>
          </div>
          {totalRS > 0 ? (
            <>
              <div className="relative flex-1">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={donutData} cx="50%" cy="50%"
                      innerRadius={52} outerRadius={80}
                      dataKey="value" paddingAngle={3} startAngle={90} endAngle={450}
                    >
                      {donutData.map((d, i) => <Cell key={i} fill={d.color} stroke="white" strokeWidth={2} />)}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => [`Rp ${v.toLocaleString('id-ID')} Jt`, '']}
                      contentStyle={{ borderRadius: 10, fontSize: 11, border: '1px solid #e2e8f0' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <div className="text-[10px] text-slate-400">Total</div>
                  <div className="text-xs font-bold text-slate-700">
                    Rp {(totalRS / 1e9).toFixed(1)}M
                  </div>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {donutData.map(d => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color }} />
                    <span className="text-xs text-slate-500 flex-1">{d.name}</span>
                    <span className="text-xs font-bold text-slate-700">
                      Rp {d.value.toLocaleString('id-ID')} Jt
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-300 text-sm">
              Belum ada data
            </div>
          )}
        </div>
      </div>

      {/* Charts row 2: Pipeline + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Pipeline funnel */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Target size={15} style={{ color: NAVY }} />
            <h3 className="text-sm font-semibold text-slate-800">Pipeline Simulasi</h3>
          </div>
          <div className="space-y-3">
            {pipelineStages.map((stage, i) => (
              <div key={stage.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-600 font-medium">{stage.label}</span>
                  <span className="text-xs font-bold text-slate-700">{stage.count}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: mySims.length > 0 ? `${(stage.count / mySims.length) * 100}%` : '0%',
                      background: stage.color,
                      minWidth: stage.count > 0 ? '8px' : '0'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Perlu Tindakan</span>
              <span className="font-bold text-orange-600">
                {statusCounts.Draft + statusCounts.Revisi} simulasi
              </span>
            </div>
          </div>
        </div>

        {/* Recent simulations */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-800">Simulasi Terbaru</h3>
            <button onClick={() => navigate('/simulations')}
              className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 font-medium">
              Lihat semua <ArrowRight size={12} />
            </button>
          </div>
          <div className="space-y-2">
            {recentSims.map(sim => (
              <div
                key={sim.id}
                onClick={() => navigate(`/simulations/${sim.id}`)}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer border border-slate-100 transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: STATUS_BAR_COLORS[sim.status] + '22' }}>
                  <FileText size={15} style={{ color: STATUS_BAR_COLORS[sim.status] }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-700">{sim.sim_code}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[sim.status]}`}>
                      {sim.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {sim.budget_input?.nama_pelanggan ?? 'Belum ada pelanggan'}
                    {sim.budget_input?.sektor && (
                      <span className="text-slate-300"> · {sim.budget_input.sektor}</span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {sim.revenue_splitting ? (
                    <div className="text-xs font-bold text-slate-700">
                      {formatCurrency(sim.revenue_splitting.total_contract)}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-300 italic">—</div>
                  )}
                  <div className="text-[10px] text-slate-400">
                    {new Date(sim.updated_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                  </div>
                </div>
                <ChevronRight size={14} className="text-slate-200 group-hover:text-slate-400 shrink-0" />
              </div>
            ))}
            {recentSims.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-sm">
                Belum ada simulasi.{' '}
                <button onClick={handleNewSim} className="text-red-600 font-medium hover:text-red-700">
                  Buat sekarang
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
