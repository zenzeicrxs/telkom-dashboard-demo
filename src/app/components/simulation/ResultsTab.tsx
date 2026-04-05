import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from 'recharts';
import { TrendingUp, Calculator, AlertCircle, Tag } from 'lucide-react';
import { Simulation, formatCurrency, calculateTariff, SLA_MODIFIER, getEffectivePrice } from '../../data/mockData';
import { useApp } from '../../context/AppContext';

interface Props { simulation: Simulation; }

export const ResultsTab: React.FC<Props> = ({ simulation }) => {
  const { products } = useApp();
  const params = simulation.service_parameters;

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

  const barData = params.map(p => {
    const product = products.find(pr => pr.id === p.product_id);
    const tarif = product ? calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla, p.custom_price, p.discount_percent) : 0;
    return {
      name: product?.product_name.split(' ').slice(0, 2).join(' ') ?? p.product_id,
      tarif: Math.round(tarif / 1e6),
      full: tarif,
    };
  });

  const total = simulation.revenue_splitting.total_contract;

  const COLORS = ['#CC0000', '#1E3A5F', '#16A34A', '#D97706', '#7C3AED', '#0891B2'];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold text-slate-800">Hasil Simulasi Tarif</h3>
        <p className="text-sm text-slate-500">Kalkulasi tarif berdasarkan formula: base_price × bandwidth × durasi × modifier_SLA</p>
      </div>

      {/* Total */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-red-600 to-red-700 rounded-xl p-5 text-white">
          <div className="text-red-200 text-xs mb-1">Total Nilai Kontrak</div>
          <div className="text-xl font-bold">{formatCurrency(total)}</div>
          <div className="text-red-200 text-xs mt-1">{params.length} item layanan</div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-100">
          <div className="text-slate-500 text-xs mb-1">Rata-rata per Bulan</div>
          <div className="text-xl font-bold text-slate-800">
            {formatCurrency(total / Math.max(...params.map(p => p.durasi_kontrak), 1))}
          </div>
          <div className="text-slate-400 text-xs mt-1">Berdasarkan durasi terpanjang</div>
        </div>
        {simulation.budget_input && (
          <div className={`rounded-xl p-5 border ${
            total <= simulation.budget_input.pagu_anggaran
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className={`text-xs mb-1 ${total <= simulation.budget_input.pagu_anggaran ? 'text-green-600' : 'text-red-600'}`}>
              Status Pagu Anggaran
            </div>
            <div className={`text-base font-bold ${total <= simulation.budget_input.pagu_anggaran ? 'text-green-700' : 'text-red-700'}`}>
              {total <= simulation.budget_input.pagu_anggaran ? '✓ Dalam Batas' : '✗ Melebihi Pagu'}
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
          <h4 className="text-sm font-semibold text-slate-700">Rincian Perhitungan Tarif</h4>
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
              {params.map((p, i) => {
                const product = products.find(pr => pr.id === p.product_id);
                const tarif = product ? calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla, p.custom_price, p.discount_percent) : 0;
                const effPrice = product ? getEffectivePrice(product.base_price, p.custom_price, p.discount_percent) : 0;
                const hasCustom = p.custom_price !== undefined || (p.discount_percent ?? 0) > 0;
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
                    <td className="px-4 py-3 text-right">{p.bandwidth} Mbps</td>
                    <td className="px-4 py-3 text-right">{p.durasi_kontrak} bln</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        p.sla === 99 ? 'bg-green-100 text-green-700' :
                        p.sla === 97 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                      }`}>{p.sla}%</span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-500">×{SLA_MODIFIER[p.sla]}</td>
                    <td className="px-4 py-3 text-right font-bold" style={{ color: COLORS[i % COLORS.length] }}>
                      {formatCurrency(tarif)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200">
                <td colSpan={6} className="px-4 py-3 text-right font-semibold text-slate-700">Total Nilai Kontrak:</td>
                <td className="px-4 py-3 text-right font-bold text-lg" style={{ color: '#CC0000' }}>
                  {formatCurrency(total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Formula note */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-xs text-blue-700">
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