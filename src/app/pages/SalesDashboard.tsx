import React from 'react';
import { Link } from 'react-router';
import { ArrowRight, CheckCircle, ChevronRight, Plus, Files, ListChecks, Scale, BadgeCheck, History, ChartPie, ListFilter } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, STATUS_COLORS, type SimulationStatus } from '../data/mockData';

const actions: Partial<Record<SimulationStatus, { label: string; priority: number }>> = {
  Revisi: { label: 'Perbaiki parameter', priority: 0 },
  'Revision Required': { label: 'Perbaiki parameter', priority: 0 },
  Disetujui: { label: 'Finalisasi simulasi', priority: 1 },
  Draft: { label: 'Lanjutkan draft', priority: 2 },
  Simulated: { label: 'Lanjutkan simulasi', priority: 2 },
};

const units = [
  ['Witel', 'nominal_witel', '#e21e26'],
  ['Regional', 'nominal_regional', '#404040'],
  ['DWS', 'nominal_dws', '#ed9095'],
  ['HQ', 'nominal_hq', '#999999'],
] as const;

const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
export function SalesDashboard() {
  const { currentUser, simulations } = useApp();
  const [expanded, setExpanded] = React.useState(false);
  const mine = simulations.filter(s => s.sales_id === currentUser?.id && (s.status !== 'Draft' || s.revenue_splitting));
  const tasks = mine.filter(s => actions[s.status]).sort((a, b) =>
    actions[a.status]!.priority - actions[b.status]!.priority || Date.parse(a.updated_at) - Date.parse(b.updated_at));
  const recent = [...mine].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)).slice(0, 5);
  const allocation = units.map(([name, key, color]) => ({
    name, color, amount: mine.reduce((sum, s) => sum + (s.revenue_splitting?.[key] ?? 0), 0),
  }));
  const total = allocation.reduce((sum, unit) => sum + unit.amount, 0);
  const counts = new Map<string, number>();
  mine.forEach(s => counts.set(s.status, (counts.get(s.status) ?? 0) + 1));
  let end = 0;
  const segments = allocation.filter(unit => unit.amount > 0).map(unit => {
    const start = end;
    end += (unit.amount / total) * 100;
    return `${unit.color} ${start}% ${end}%`;
  });
  const metrics = [
    { label: 'Total simulasi', value: mine.length, icon: Files },
    { label: 'Perlu tindakan', value: tasks.length, highlight: tasks.length > 0, icon: ListChecks },
    { label: 'Menunggu Legal', value: counts.get('Menunggu Legal') ?? 0, icon: Scale },
    { label: 'Final', value: counts.get('Final') ?? 0, icon: BadgeCheck },
  ];

  return (
    <div className="sales-overview">
      <div className="sales-titlebar">
        <div>
          <h1>Simulasi saya</h1>
          <p className="sales-meta mt-1">{currentUser?.name}</p>
        </div>
        <Link to="/new-simulation" className="sales-cta">
          <Plus size={16} aria-hidden="true" /> Buat simulasi
        </Link>
      </div>

      <dl className="sales-metrics">
        {metrics.map(({ label, value, icon: Icon, highlight }) => (
          <div key={label} className="sales-panel sales-metric">
            <dt className="sales-meta">{label}</dt>
            <dd className={highlight ? 'sales-accent' : undefined}>{value}</dd>
            <span className="sales-metric-icon" aria-hidden="true"><Icon size={17} /></span>
          </div>
        ))}
      </dl>

      <div className="sales-columns">
        <section className="sales-panel sales-actions" aria-labelledby="sales-actions">
          <div className="sales-panel-header">
            <h2 id="sales-actions"><ListChecks size={16} aria-hidden="true" />Tindak lanjut</h2>
            <span className="sales-meta">{tasks.length} simulasi</span>
          </div>
          {tasks.length ? (
            <ul id="sales-task-list" className="space-y-2">
              {(expanded ? tasks : tasks.slice(0, 4)).map(s => (
                <li key={s.id}>
                  <Link to={`/simulations/${s.id}`} state={{ followUp: true }} className="sales-task">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.budget_input?.nama_pelanggan || s.sim_code}</p>
                      <p className="sales-meta mt-1">{actions[s.status]?.label}</p>
                    </div>
                    <span className={`sales-badge ${STATUS_COLORS[s.status]}`}>{s.status}</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sales-empty"><CheckCircle size={18} aria-hidden="true" />Belum ada simulasi yang perlu ditindaklanjuti.</p>
          )}
          {tasks.length > 4 && (
            <button aria-expanded={expanded} aria-controls="sales-task-list" onClick={() => setExpanded(!expanded)} className="sales-link mt-3">
              {expanded ? 'Tampilkan lebih sedikit' : `Lihat ${tasks.length - 4} lainnya`}
            </button>
          )}
        </section>

        <section className="sales-panel sales-allocation" aria-labelledby="sales-allocation">
          <div className="sales-panel-header">
            <h2 id="sales-allocation"><ChartPie size={16} aria-hidden="true" />Pembagian pendapatan</h2>
          </div>
          <div className="sales-donut" style={{ backgroundImage: segments.length ? `conic-gradient(${segments.join(', ')})` : undefined }}>
            <div className="sales-donut-center">
              <p className="sales-meta">Nilai kontrak</p>
              <p className="sales-donut-value">{formatCurrency(total)}</p>
            </div>
          </div>
          <dl className="sales-allocation-list">
            {allocation.map(unit => (
              <div key={unit.name}>
                <dt className="sales-meta"><span className="sales-dot" style={{ backgroundColor: unit.color }} />{unit.name}</dt>
                <dd>{formatCurrency(unit.amount)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="sales-panel" aria-labelledby="sales-status">
          <div className="sales-panel-header">
            <h2 id="sales-status"><ListFilter size={16} aria-hidden="true" />Status simulasi</h2>
          </div>
          {counts.size ? (
            <dl className="sales-pipeline">
              {Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd><span className="sales-track" aria-hidden="true"><span style={{ width: `${value / mine.length * 100}%` }} /></span>{value}</dd>
                </div>
              ))}
            </dl>
          ) : <p className="sales-empty">Status akan muncul setelah simulasi dijalankan.</p>}
        </section>
      </div>

      <section className="sales-panel sales-recent" aria-labelledby="sales-recent">
        <div className="sales-panel-header">
          <h2 id="sales-recent"><History size={16} aria-hidden="true" />Simulasi terbaru</h2>
          <Link to="/simulations" className="sales-link">Lihat semua <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
        {recent.length ? (
          <table className="sales-table">
            <thead>
              <tr><th scope="col">Simulasi</th><th scope="col">Status</th><th scope="col">Diperbarui</th></tr>
            </thead>
            <tbody>
              {recent.map(s => (
                <tr key={s.id}>
                  <td>
                    <Link to={`/simulations/${s.id}`}>{s.budget_input?.nama_pelanggan || s.sim_code}</Link>
                    {s.budget_input?.nama_pelanggan && <p className="sales-meta">{s.sim_code}</p>}
                  </td>
                  <td><span className={`sales-badge ${STATUS_COLORS[s.status]}`}>{s.status}</span></td>
                  <td><time dateTime={s.updated_at} className="sales-meta">{dateFormat.format(new Date(s.updated_at))}</time></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="sales-empty">Belum ada simulasi yang dijalankan.</p>}
      </section>
    </div>
  );
}
