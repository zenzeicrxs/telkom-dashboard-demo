import React from 'react';
import { Link, useNavigate } from 'react-router';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie, RadialBarChart, RadialBar, CartesianGrid
} from 'recharts';
import {
  ClipboardCheck, CheckCircle, XCircle, Clock, ArrowRight,
  FileText, AlertCircle, Ban, TrendingUp, Shield, ChevronRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_COLORS, formatCurrency } from '../data/mockData';
import { Button } from '../components/ui/button';

const BRAND = '#e21e26';
const NAVY  = '#3d3d3d';
const GREEN = '#16A34A';
const AMBER = '#D97706';

const StatCard: React.FC<{
  label: string; value: number; icon: React.ReactNode;
  color: string; bg: string; badge?: string; badgeColor?: string;
}> = ({ label, value, icon, color, bg, badge, badgeColor }) => (
  <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs text-slate-500 font-medium mb-1">{label}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
        {badge && (
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full mt-1 inline-block ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: bg }}>
        <span style={{ color }}>{icon}</span>
      </div>
    </div>
  </div>
);

const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, name, value }: any) => {
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (value === 0) return null;
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
      fontSize={11} fontWeight={700}>
      {value}
    </text>
  );
};

export const LegalDashboard: React.FC = () => {
  const { simulations, currentUser } = useApp();
  const navigate = useNavigate();

  // Legal hanya melihat simulasi yang sudah dikirim atau pernah diproses Legal.
  const legalSims = simulations.filter(s =>
    ['Menunggu Legal', 'Revisi', 'Disetujui', 'Final', 'Dibatalkan'].includes(s.status)
  );
  const pending = legalSims.filter(s => s.status === 'Menunggu Legal');
  const cancelled = legalSims.filter(s => s.status === 'Dibatalkan' && s.legal_unread);
  const reviewed = legalSims.filter(s =>
    s.legal_review && s.legal_review.reviewer_id === currentUser?.id && s.legal_review.status !== 'pending'
  );
  const approved = reviewed.filter(s => s.legal_review?.status === 'disetujui');
  const rejected = reviewed.filter(s => s.legal_review?.status === 'ditolak');
  const unreadPending = pending.filter(s => s.legal_unread);

  // Donut chart: distribusi status
  const pieData = [
    { name: 'Menunggu', value: pending.length, color: AMBER },
    { name: 'Disetujui', value: approved.length, color: GREEN },
    { name: 'Revisi', value: rejected.length, color: BRAND },
    { name: 'Final', value: legalSims.filter(s => s.status === 'Final').length, color: '#2563EB' },
  ].filter(d => d.value > 0);

  // Bar chart: review history — keputusan per simulasi yg sudah direview
  const reviewBarData = reviewed.slice(-8).map(s => ({
    code: s.sim_code,
    nilai: Math.round((s.revenue_splitting?.total_contract ?? 0) / 1e6),
    status: s.legal_review?.status,
    color: s.legal_review?.status === 'disetujui' ? GREEN : BRAND,
    customer: s.budget_input?.nama_pelanggan ?? '-',
  }));

  // Radial bar: progress review (approved / total reviewed)
  const reviewRate = reviewed.length > 0 ? Math.round((approved.length / reviewed.length) * 100) : 0;
  const radialData = [
    { name: 'Disetujui', value: reviewRate, fill: GREEN },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-800">Dashboard Legal ⚖️</h1>
        <p className="text-slate-500 text-sm mt-0.5">Review & Persetujuan Dokumen Simulasi · {currentUser?.name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Menunggu Review" value={pending.length}
          icon={<Clock size={20} />} color={AMBER} bg="#FEF3C7"
          badge={unreadPending.length > 0 ? `${unreadPending.length} baru` : undefined}
          badgeColor="bg-blue-100 text-blue-700"
        />
        <StatCard label="Total Direview" value={reviewed.length}
          icon={<ClipboardCheck size={20} />} color={NAVY} bg="#E0E7FF" />
        <StatCard label="Disetujui" value={approved.length}
          icon={<CheckCircle size={20} />} color={GREEN} bg="#DCFCE7" />
        <StatCard label="Ditolak/Revisi" value={rejected.length}
          icon={<XCircle size={20} />} color={BRAND} bg="#FEE2E2" />
      </div>

      {/* Cancelled notifications */}
      {cancelled.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Ban size={15} className="text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-700">
              Notifikasi Pembatalan ({cancelled.length})
            </h3>
          </div>
          <div className="space-y-2">
            {cancelled.map(sim => (
              <div key={sim.id} onClick={() => navigate(`/simulations/${sim.id}`)}
                className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <FileText size={14} className="text-slate-500" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                      {sim.sim_code}
                      <span className="text-xs bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full">Dibatalkan</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {sim.budget_input?.nama_pelanggan ?? '-'} · {sim.sales_name}
                    </div>
                    {sim.cancelled_notes && (
                      <div className="text-xs text-slate-400 italic">"{sim.cancelled_notes}"</div>
                    )}
                  </div>
                </div>
                <ArrowRight size={14} className="text-slate-300" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Bar chart: nilai kontrak simulasi yg sudah direview */}
        <section aria-labelledby="legal-contract-history" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-700"><TrendingUp size={18} aria-hidden="true" /></span>
              <div>
                <h2 id="legal-contract-history" className="text-base font-bold text-slate-900">Riwayat nilai kontrak</h2>
                <p className="mt-1 text-xs text-slate-500">Simulasi yang telah ditinjau · dalam juta rupiah</p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="min-h-9 bg-white text-red-700">
              <Link to="/legal/history">Lihat riwayat <ArrowRight aria-hidden="true" /></Link>
            </Button>
          </div>
          <div className="px-4 pb-4 pt-3 sm:px-5">
          {reviewBarData.length > 0 ? (
            <>
            <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: GREEN }} />Disetujui</span>
              <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: BRAND }} />Perlu revisi</span>
            </div>
            <ResponsiveContainer width="100%" height={Math.max(180, reviewBarData.length * 32)}>
              <BarChart data={reviewBarData} layout="vertical"
                margin={{ top: 4, right: 20, left: 4, bottom: 4 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }}
                  tickFormatter={v => `${v}Jt`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="code" tick={{ fontSize: 10, fill: '#515151' }}
                  width={105} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 text-xs">
                        <div className="font-bold text-slate-800 mb-1">{label}</div>
                        <div className="text-slate-500 mb-1">{d.customer}</div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                          <span className="text-slate-600">Nilai:</span>
                          <span className="font-semibold">Rp {d.nilai.toLocaleString('id-ID')} Jt</span>
                        </div>
                        <div className={`mt-1 font-semibold ${d.status === 'disetujui' ? 'text-green-600' : 'text-red-600'}`}>
                          {d.status === 'disetujui' ? '✓ Disetujui' : '✗ Ditolak/Revisi'}
                        </div>
                      </div>
                    );
                  }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar dataKey="nilai" name="Nilai" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {reviewBarData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            </>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 gap-2">
              <ClipboardCheck size={32} className="text-slate-200" />
              <p className="text-sm">Belum ada riwayat review</p>
            </div>
          )}
          </div>
        </section>

        {/* Right column: Donut + review rate */}
        <div className="space-y-4">
          {/* Donut distribusi status */}
          <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-1">Distribusi Status</h3>
            <p className="text-xs text-slate-400 mb-3">Semua simulasi masuk</p>
            {pieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={pieData} cx="50%" cy="50%"
                      innerRadius={42} outerRadius={68}
                      dataKey="value" paddingAngle={3}
                      startAngle={90} endAngle={450}
                      labelLine={false}
                      label={<CustomPieLabel />}
                    >
                      {pieData.map((d, i) => (
                        <Cell key={i} fill={d.color} stroke="white" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number, n: string) => [v, n]}
                      contentStyle={{ borderRadius: 10, fontSize: 11, border: '1px solid #e2e8f0' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  {pieData.map(d => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs">
                      <div className="w-2 h-2 rounded-sm shrink-0" style={{ background: d.color }} />
                      <span className="text-slate-500 truncate">{d.name}</span>
                      <span className="font-bold text-slate-700 ml-auto">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-32 flex items-center justify-center text-slate-300 text-sm">
                Belum ada data
              </div>
            )}
          </div>

          {/* Review rate radial */}
          <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-1">Tingkat Persetujuan</h3>
            <p className="text-xs text-slate-400 mb-2">Dari total {reviewed.length} simulasi direview</p>
            {reviewed.length > 0 ? (
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart cx="50%" cy="50%"
                      innerRadius="65%" outerRadius="100%"
                      startAngle={90} endAngle={90 - 360 * (reviewRate / 100)}
                      data={radialData} barSize={10}>
                      <RadialBar dataKey="value" cornerRadius={5} background={{ fill: '#f1f5f9' }} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold text-slate-700">{reviewRate}%</span>
                  </div>
                </div>
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-xs text-slate-500">Disetujui</span>
                    <span className="text-xs font-bold text-slate-700 ml-auto">{approved.length}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-xs text-slate-500">Revisi</span>
                    <span className="text-xs font-bold text-slate-700 ml-auto">{rejected.length}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-300 text-center py-4">Belum ada review</div>
            )}
          </div>
        </div>
      </div>

      {/* Antrian review */}
      <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-700">Antrian Review</h3>
            {pending.length > 0 && (
              <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                {pending.length} menunggu
              </span>
            )}
          </div>
          <button onClick={() => navigate('/legal/queue')}
            className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1">
            Lihat semua <ArrowRight size={12} />
          </button>
        </div>

        {pending.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <CheckCircle size={32} className="mx-auto mb-2 text-green-400" />
            <p className="text-sm">Antrian kosong — semua bersih! 🎉</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {pending.slice(0, 4).map(sim => {
              const isUnread = sim.legal_unread;
              return (
                <div key={sim.id}
                  onClick={() => navigate(`/simulations/${sim.id}`)}
                  className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all group ${
                    isUnread
                      ? 'border-blue-200 bg-blue-50 hover:bg-blue-100'
                      : 'border-amber-100 bg-amber-50 hover:bg-amber-100'
                  }`}>
                  <div className="relative shrink-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isUnread ? 'bg-blue-200' : 'bg-amber-200'}`}>
                      <FileText size={16} className={isUnread ? 'text-blue-700' : 'text-amber-700'} />
                    </div>
                    {isUnread && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-blue-500 border-2 border-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm font-bold ${isUnread ? 'text-blue-900' : 'text-slate-800'}`}>
                        {sim.sim_code}
                      </span>
                      {isUnread && (
                        <span className="text-[9px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full font-bold">BARU</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{sim.budget_input?.nama_pelanggan ?? '-'}</div>
                    <div className="text-xs text-slate-400">{sim.sales_name}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-slate-700">
                      {sim.revenue_splitting ? formatCurrency(sim.revenue_splitting.total_contract) : 'N/A'}
                    </div>
                    <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 ml-auto mt-1" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
