import React, { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from 'recharts';
import { TrendingUp, Calculator, AlertCircle, Tag, CheckCircle, ArrowRight, Pencil, ShieldAlert, Download, Table2, Check, Sparkles } from 'lucide-react';
import { Simulation, formatCurrency, calculateTariff, SLA_MODIFIER, getEffectivePrice } from '../../data/mockData';
import { useApp } from '../../context/AppContext';
import { Button } from '../ui/button';

interface Props {
  simulation: Simulation;
  canEdit?: boolean;
  onEditBudget?: () => void;
  onEditParameters?: () => void;
  onOpenReview?: () => void;
  onApplyScenario?: (scenarioId: 'standard' | 'efficient' | 'premium' | 'negotiated') => void | Promise<void>;
}

export const ResultsTab: React.FC<Props> = ({ simulation, canEdit = false, onEditBudget, onEditParameters, onOpenReview, onApplyScenario }) => {
  const { products } = useApp();
  const params = simulation.service_parameters;
  const baseTotal = simulation.revenue_splitting?.total_contract ?? 0;
  const budget = simulation.budget_input?.pagu_anggaran;
  const hasBudget = budget !== undefined && budget > 0;
  const [selectedScenario, setSelectedScenario] = useState<string>(simulation.selected_scenario ?? 'standard');
  const [applying, setApplying] = useState(false);

  const scenarios = useMemo(() => {
    const definitions = [
      { id: 'standard' as const, name: 'Konfigurasi Utama', description: 'Konfigurasi yang saat ini tersimpan pada simulasi.', adjustment: 'Tanpa perubahan', accent: 'slate' },
      { id: 'efficient' as const, name: 'Efisiensi', description: 'Menekan kebutuhan kapasitas sambil mempertahankan SLA dan durasi.', adjustment: 'Bandwidth −25%', accent: 'emerald' },
      { id: 'premium' as const, name: 'Premium', description: 'Menaikkan keandalan layanan untuk kebutuhan yang lebih kritikal.', adjustment: 'SLA menjadi 99%', accent: 'violet' },
      { id: 'negotiated' as const, name: 'Negosiasi', description: 'Mempertahankan spesifikasi dengan harga efektif yang lebih kompetitif.', adjustment: 'Harga efektif −10%', accent: 'amber' },
    ];

    return definitions.map(definition => {
      const alreadyApplied = definition.id === simulation.selected_scenario;
      const services = params.map(parameter => {
        const product = products.find(item => item.id === parameter.product_id);
        if (!product) return { parameter, product: undefined, bandwidth: parameter.bandwidth, sla: parameter.sla, effectivePrice: 0, tariff: 0 };
        const bandwidth = !alreadyApplied && definition.id === 'efficient' ? Math.max(1, Math.round(parameter.bandwidth * 0.75)) : parameter.bandwidth;
        const sla = !alreadyApplied && definition.id === 'premium' ? 99 as const : parameter.sla;
        const sourcePrice = getEffectivePrice(product.base_price, parameter.custom_price, parameter.discount_percent);
        const effectivePrice = !alreadyApplied && definition.id === 'negotiated' ? sourcePrice * 0.9 : sourcePrice;
        const tariff = alreadyApplied ? parameter.tarif_total : calculateTariff(product.base_price, bandwidth, parameter.durasi_kontrak, sla, effectivePrice);
        return { parameter, product, bandwidth, sla, effectivePrice, tariff };
      });
      const total = services.reduce((sum, service) => sum + service.tariff, 0);
      const delta = total - baseTotal;
      return {
        ...definition, services, total, delta,
        deltaPercent: baseTotal > 0 ? (delta / baseTotal) * 100 : 0,
        remaining: hasBudget ? budget - total : 0,
        viable: hasBudget ? total <= budget : false,
      };
    });
  }, [baseTotal, budget, hasBudget, params, products, simulation.selected_scenario]);

  const chosenScenario = scenarios.find(item => item.id === selectedScenario) ?? scenarios[0];

  const rangeLabel = (values: number[]) => {
    const adjusted = values;
    const min = Math.min(...adjusted);
    const max = Math.max(...adjusted);
    return min === max ? `${min}` : `${min} - ${max}`;
  };

  const viewingSavedScenario = !!chosenScenario && chosenScenario.id === simulation.selected_scenario;
  const selectedDetails = chosenScenario ? {
    bandwidth: rangeLabel(chosenScenario.services.map(item => item.bandwidth)),
    sla: `${Math.min(...chosenScenario.services.map(item => item.sla))}% – ${Math.max(...chosenScenario.services.map(item => item.sla))}%`,
    duration: `${Math.min(...params.map(item => item.durasi_kontrak))} – ${Math.max(...params.map(item => item.durasi_kontrak))} bulan`,
    price: !viewingSavedScenario && chosenScenario.id === 'negotiated' ? 'Harga efektif −10%' : 'Harga efektif aktual',
  } : null;

  if (params.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400">
        <Calculator size={40} className="mx-auto mb-3 text-slate-200" />
        <p className="text-sm">Belum ada parameter layanan.</p>
        <p className="text-xs mt-1">Tambahkan layanan di tab "Parameter Layanan" terlebih dahulu.</p>
      </div>
    );
  }

  if (!simulation.revenue_splitting) {
    return (
      <div className="text-center py-16 text-slate-400">
        <AlertCircle size={40} className="mx-auto mb-3 text-amber-300" />
        <p className="text-sm font-semibold text-slate-600">Simulasi belum dijalankan</p>
        <p className="text-xs mt-1">Klik "Jalankan Simulasi" di tab Parameter Layanan.</p>
      </div>
    );
  }

  const selectedTotal = chosenScenario?.total ?? baseTotal;
  const barData = (chosenScenario?.services ?? []).map(service => {
    const { product, tariff } = service;
    return {
      name: product?.product_name.split(' ').slice(0, 2).join(' ') ?? service.parameter.product_id,
      tarif: Math.round(tariff / 1e6),
      full: tariff,
    };
  });

  const withinBudget = hasBudget && selectedTotal <= budget;
  const budgetDifference = hasBudget ? budget - selectedTotal : 0;
  const readyForLegal = withinBudget && simulation.service_parameters.length > 0;

  const exportScenarioCsv = () => {
    const rows = [
      ['Skenario', 'Deskripsi', 'Penyesuaian', 'SLA', 'Total Kontrak', 'Sisa / Kelebihan Pagu', 'Status'],
      ...scenarios.map(item => [
        item.name,
        item.description,
        item.adjustment,
        item.id === 'premium' ? '99%' : 'SLA aktual',
        String(item.total),
        String(item.remaining),
        item.viable ? 'Layak' : 'Melebihi pagu',
      ]),
    ];
    const csv = rows.map(row => row.map(value => `"${value.replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${simulation.sim_code}-perbandingan-skenario.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const COLORS = ['#e21e26', '#3d3d3d', '#16A34A', '#D97706', '#777777', '#0891B2'];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold tracking-tight text-slate-900">Hasil simulasi tarif</h3>
        <p className="mt-1 text-sm text-slate-600">Bandingkan nilai kontrak dan kecocokannya dengan pagu anggaran.</p>
      </div>

      {/* Decision summary */}
      <div className={`rounded-xl border p-5 ${
        !hasBudget || !withinBudget
          ? 'bg-orange-50 border-orange-200'
          : 'bg-green-50 border-green-200'
      }`}>
        <div className="flex flex-wrap items-start gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            !hasBudget || !withinBudget ? 'bg-orange-100' : 'bg-green-100'
          }`}>
            {!hasBudget || !withinBudget
              ? <ShieldAlert size={19} className="text-orange-600" />
              : <CheckCircle size={19} className="text-green-600" />}
          </div>
          <div className="min-w-40 flex-1">
            <div className={`text-sm font-bold ${!hasBudget || !withinBudget ? 'text-orange-800' : 'text-green-800'}`}>
              {!hasBudget ? 'Belum dapat direkomendasikan' : withinBudget ? 'Layak dilanjutkan' : 'Perlu penyesuaian'}
            </div>
            <p className={`text-xs mt-1 ${!hasBudget || !withinBudget ? 'text-orange-700' : 'text-green-700'}`}>
              {!hasBudget
                ? 'Lengkapi pagu anggaran untuk menilai kelayakan simulasi.'
                : withinBudget
                  ? `Nilai kontrak masih berada dalam pagu. Sisa anggaran ${formatCurrency(budgetDifference)}.`
                  : `Nilai kontrak melebihi pagu sebesar ${formatCurrency(Math.abs(budgetDifference))}.`}
            </p>
          </div>
          <span className={`text-[11px] font-semibold px-2 py-1 rounded-full shrink-0 ${
            !hasBudget || !withinBudget ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
          }`}>
            {!hasBudget ? 'Data belum lengkap' : withinBudget ? 'Dalam batas' : 'Melebihi pagu'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-black/10">
          <div>
            <div className="text-[11px] text-slate-500">Pagu anggaran</div>
            <div className="mt-1 break-words text-base font-bold tabular-nums text-slate-800">{hasBudget ? formatCurrency(budget) : 'Belum diisi'}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Nilai kontrak</div>
            <div className="mt-1 break-words text-base font-bold tabular-nums text-slate-800">{formatCurrency(selectedTotal)}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {canEdit && onEditBudget && (
            <Button variant="outline" className="bg-white" disabled={applying} onClick={onEditBudget}>
              <Pencil size={13} /> {hasBudget ? 'Edit pagu' : 'Isi pagu'}
            </Button>
          )}
          {canEdit && onEditParameters && (
            <Button variant="outline" className="bg-white" disabled={applying} onClick={onEditParameters}>
              <Pencil size={13} /> Edit parameter
            </Button>
          )}
          {readyForLegal && onOpenReview && (
            <button onClick={onOpenReview} className="flex items-center gap-1.5 px-3 py-2 text-white rounded-lg text-xs font-semibold hover:opacity-90" style={{ background: '#3d3d3d' }}>
              Buka Review Legal <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Scenario comparison */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Table2 size={16} className="text-slate-500" />
              <h4 className="text-sm font-semibold text-slate-800">Perbandingan Skenario</h4>
            </div>
            <p className="mt-1 text-xs text-slate-600">Pilih kartu untuk melihat rincian skenario.</p>
          </div>
          <Button variant="outline" className="bg-white" onClick={exportScenarioCsv}>
            <Download size={13} /> Unduh CSV
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 p-4 bg-slate-50/70">
          {scenarios.map(item => {
            const isChosen = item.id === chosenScenario?.id;
            const accent = 'border-slate-400 ring-slate-100';
            return <button key={item.id} disabled={applying} aria-pressed={isChosen} onClick={() => setSelectedScenario(item.id)} className={`relative min-w-0 text-left rounded-xl border bg-white p-4 transition-colors hover:border-red-300 ${isChosen ? `${accent} ring-2` : 'border-slate-200'}`}>
              {isChosen && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white"><Check size={13} strokeWidth={3} /></span>}
              <div className="text-xs font-bold text-slate-800 pr-6">{item.name}</div>
              {simulation.selected_scenario === item.id && <span className="text-xs font-medium text-emerald-700">Skenario tersimpan</span>}
              <p className="mt-1 min-h-10 text-xs leading-relaxed text-slate-600">{item.description}</p>
              <div className="mt-3 break-words text-lg font-bold tabular-nums text-slate-900">{formatCurrency(item.total)}</div>
              <div className={`mt-1 text-xs font-semibold ${item.delta < 0 ? 'text-emerald-700' : item.delta > 0 ? 'text-orange-700' : 'text-slate-500'}`}>{item.delta === 0 ? 'Nilai acuan' : `${item.delta < 0 ? 'Hemat' : 'Naik'} ${formatCurrency(Math.abs(item.delta))}`}</div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2"><span className="text-[11px] font-medium text-slate-500">{item.adjustment}</span><span className={`text-[10px] rounded-full px-2 py-1 font-bold ${item.viable ? 'bg-emerald-100 text-emerald-700' : hasBudget ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>{item.viable ? 'Dalam pagu' : hasBudget ? 'Di atas pagu' : 'Pagu belum ada'}</span></div>
            </button>;
          })}
        </div>
        {chosenScenario && (
          <div className="m-4 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div><div className="flex items-center gap-2 text-slate-900 font-bold"><Sparkles size={16} /> {viewingSavedScenario ? 'Hasil tersimpan' : 'Pratinjau'} · {chosenScenario.name}</div><p className="text-xs text-slate-600 mt-1 max-w-2xl">{viewingSavedScenario ? 'Rincian berikut menggunakan parameter dan tarif yang disimpan saat skenario diterapkan.' : chosenScenario.description + ' Rincian berikut adalah proyeksi.'}</p></div>
              <div className={`rounded-lg px-3 py-2 text-right ${chosenScenario.viable ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}><div className="text-[10px] font-semibold uppercase">{hasBudget ? chosenScenario.viable ? 'Sisa pagu' : 'Kelebihan pagu' : 'Status pagu'}</div><div className="text-sm font-bold">{hasBudget ? formatCurrency(Math.abs(chosenScenario.remaining)) : 'Belum tersedia'}</div></div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 bg-white/70">
              {[['Bandwidth', `${selectedDetails?.bandwidth} Mbps`], ['SLA', selectedDetails?.sla ?? '-'], ['Durasi', selectedDetails?.duration ?? '-'], ['Harga', selectedDetails?.price ?? '-']].map(([label, value]) => <div key={label} className="p-3 sm:p-4 border-r border-slate-200 last:border-r-0"><div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</div><div className="text-xs sm:text-sm font-bold text-slate-700 mt-1">{value}</div></div>)}
            </div>
            {canEdit && onApplyScenario && chosenScenario.viable && (
              <div className="flex flex-col gap-3 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <p className="text-sm text-slate-600">Lanjut ke pembagian pendapatan dengan skenario ini.</p>
                <Button disabled={applying} className="min-h-11 rounded-lg bg-red-600 font-bold text-white hover:bg-red-700" onClick={async () => {
                  setApplying(true);
                  try {
                    await onApplyScenario(chosenScenario.id);
                  } finally {
                    setApplying(false);
                  }
                }}>
                  {applying ? 'Menyimpan…' : 'Gunakan skenario'} <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Total */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-red-600 to-red-700 rounded-xl p-5 text-white">
          <div className="text-red-200 text-xs mb-1">Nilai Kontrak · {chosenScenario?.name}</div>
          <div className="text-xl font-bold">{formatCurrency(selectedTotal)}</div>
          <div className="text-red-200 text-xs mt-1">{params.length} item layanan {chosenScenario?.delta ? `· ${chosenScenario.delta < 0 ? 'hemat' : 'naik'} ${formatCurrency(Math.abs(chosenScenario.delta))}` : ''}</div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-100">
          <div className="text-slate-500 text-xs mb-1">Rata-rata per Bulan</div>
          <div className="text-xl font-bold text-slate-800">
            {formatCurrency(selectedTotal / Math.max(...params.map(p => p.durasi_kontrak), 1))}
          </div>
          <div className="text-slate-400 text-xs mt-1">Berdasarkan durasi terpanjang</div>
        </div>
        {simulation.budget_input && (
          <div className={`rounded-xl p-5 border ${
            selectedTotal <= simulation.budget_input.pagu_anggaran
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className={`text-xs mb-1 ${selectedTotal <= simulation.budget_input.pagu_anggaran ? 'text-green-600' : 'text-red-600'}`}>
              Status Pagu Anggaran
            </div>
            <div className={`text-base font-bold ${selectedTotal <= simulation.budget_input.pagu_anggaran ? 'text-green-700' : 'text-red-700'}`}>
              {selectedTotal <= simulation.budget_input.pagu_anggaran ? '✓ Dalam Batas' : '✗ Melebihi Pagu'}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Pagu: {formatCurrency(simulation.budget_input.pagu_anggaran)}
            </div>
          </div>
        )}
      </div>

      {/* Bar chart */}
      <div className="bg-white rounded-xl p-5 border border-slate-100">
        <h4 className="text-sm font-semibold text-slate-700 mb-4">Nilai Tarif per Layanan (Juta Rp)</h4>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={barData} margin={{ top: 5, right: 20, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" interval={0} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v: number, _: string, p: any) => [formatCurrency(p.payload.full), 'Tarif']}
              contentStyle={{ borderRadius: 8, fontSize: 11 }}
            />
            <Bar dataKey="tarif" radius={[4, 4, 0, 0]}>
              {barData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detail table */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
          <h4 className="text-sm font-semibold text-slate-700">Rincian Perhitungan · {chosenScenario?.name}</h4>
          <p className="text-[11px] text-slate-400 mt-0.5">Nilai pada tabel menyesuaikan skenario yang sedang dipilih.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Produk</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">Base Price/Mbps/bln</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">BW</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">Durasi</th>
                <th className="text-center px-4 py-3 text-slate-600 font-medium">SLA</th>
                <th className="text-center px-4 py-3 text-slate-600 font-medium">Modifier</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">Total Tarif</th>
              </tr>
            </thead>
            <tbody>
              {(chosenScenario?.services ?? []).map((service, i) => {
                const { parameter: p, product, bandwidth, sla, effectivePrice: effPrice, tariff } = service;
                const hasCustom = p.custom_price !== undefined || (p.discount_percent ?? 0) > 0 || chosenScenario?.id === 'negotiated';
                const changedBandwidth = bandwidth !== p.bandwidth;
                const changedSla = sla !== p.sla;
                return (
                  <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{product?.product_name ?? '-'}</td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      <div>{product ? formatCurrency(effPrice) : '-'}</div>
                      {hasCustom && product && (
                        <div className="text-[10px] text-slate-400 line-through">{formatCurrency(product.base_price)}</div>
                      )}
                      {hasCustom && (
                        <span className="text-[10px] bg-green-100 text-green-700 px-1 rounded">
                          {p.discount_percent ? `-${p.discount_percent}%` : 'Harga Khusus'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">{bandwidth} Mbps {changedBandwidth && <div className="text-[10px] text-emerald-600">dari {p.bandwidth} Mbps</div>}</td>
                    <td className="px-4 py-3 text-right">{p.durasi_kontrak} bln</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        sla === 99 ? 'bg-green-100 text-green-700' :
                        sla === 97 ? 'bg-blue-100 text-slate-600' : 'bg-gray-100 text-gray-600'
                      }`}>{sla}%</span>{changedSla && <div className="text-[10px] text-violet-600 mt-0.5">dari {p.sla}%</div>}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-500">×{SLA_MODIFIER[sla]}</td>
                    <td className="px-4 py-3 text-right font-bold" style={{ color: COLORS[i % COLORS.length] }}>
                      {formatCurrency(tariff)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200">
                <td colSpan={6} className="px-4 py-3 text-right font-semibold text-slate-700">Total Nilai Kontrak:</td>
                <td className="px-4 py-3 text-right font-bold text-lg" style={{ color: '#e21e26' }}>
                  {formatCurrency(selectedTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Formula note */}
      <div className="bg-blue-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600">
        <div className="font-semibold mb-1">📐 Formula Kalkulasi Tarif</div>
        <div className="font-mono bg-blue-100 px-3 py-2 rounded-lg text-blue-800">
          Tarif = Harga Efektif × Bandwidth × Durasi Kontrak × Modifier SLA
        </div>
        <div className="mt-2">Modifier SLA: 95% → ×1.00 | 97% → ×1.10 | 99% → ×1.20</div>
        <div className="mt-1 flex items-center gap-1"><Tag size={11} /> Harga Efektif = Harga Negosiasi atau (Harga Standar × (1 − Diskon%))</div>
      </div>
    </div>
  );
};
