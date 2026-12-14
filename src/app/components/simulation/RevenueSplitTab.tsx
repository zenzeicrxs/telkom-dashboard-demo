import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AlertCircle, DollarSign } from 'lucide-react';
import { Simulation, formatCurrency, REVENUE_SPLIT } from '../../data/mockData';

interface Props { simulation: Simulation; }

const UNITS = [
  { key: 'witel', label: 'Witel Sulbagsel', pct: 40, color: '#e21e26', desc: 'Unit wilayah operasional' },
  { key: 'regional', label: 'Regional Sulawesi', pct: 20, color: '#3d3d3d', desc: 'Kantor regional' },
  { key: 'dws', label: 'DWS (Divisi Wholesale)', pct: 25, color: '#D97706', desc: 'Divisi Wholesale & Solution' },
  { key: 'hq', label: 'Divisi HQ Telkom', pct: 15, color: '#16A34A', desc: 'Kantor pusat Telkom' },
];

const COLORS = UNITS.map(u => u.color);

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 text-sm">
        <div className="font-semibold text-slate-700">{payload[0].name}</div>
        <div className="text-slate-500 text-xs">{payload[0].value}%</div>
      </div>
    );
  }
  return null;
};

export const RevenueSplitTab: React.FC<Props> = ({ simulation }) => {
  const rs = simulation.revenue_splitting;

  if (!rs) {
    return (
      <div className="text-center py-16 text-slate-400">
        <AlertCircle size={40} className="mx-auto mb-3 text-amber-300" />
        <p className="text-sm font-semibold text-slate-600">Revenue splitting belum tersedia</p>
        <p className="text-xs mt-1">Jalankan simulasi terlebih dahulu di tab "Parameter Layanan".</p>
      </div>
    );
  }

  const pieData = UNITS.map(u => ({ name: u.label, value: u.pct }));
  const nominals: Record<string, number> = {
    witel: rs.nominal_witel,
    regional: rs.nominal_regional,
    dws: rs.nominal_dws,
    hq: rs.nominal_hq,
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold text-slate-800">Revenue Splitting Otomatis</h3>
        <p className="text-sm text-slate-500">Pembagian pendapatan berdasarkan rule engine Telkom</p>
      </div>

      {/* Total contract */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl p-5 text-white">
        <div className="text-slate-400 text-xs mb-1">Total Nilai Kontrak yang Dibagi</div>
        <div className="text-2xl font-bold">{formatCurrency(rs.total_contract)}</div>
        <div className="flex gap-4 mt-3 text-xs text-slate-400">
          <span>Witel: {rs.percentage_witel}%</span>
          <span>Regional: {rs.percentage_regional}%</span>
          <span>DWS: {rs.percentage_dws}%</span>
          <span>HQ: {rs.percentage_hq}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <div className="bg-white rounded-xl p-5 border border-slate-100">
          <h4 className="text-sm font-semibold text-slate-700 mb-4">Distribusi Persentase</h4>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData} cx="50%" cy="45%"
                innerRadius={60} outerRadius={100}
                dataKey="value" paddingAngle={3}
                label={({ name, value }) => `${value}%`}
                labelLine={false}
              >
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {UNITS.map(u => (
              <div key={u.key} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: u.color }} />
                <span className="text-slate-500 truncate">{u.label}</span>
                <span className="font-bold text-slate-700 ml-auto">{u.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Nominal values */}
        <div className="space-y-3">
          {UNITS.map(u => (
            <div key={u.key} className="bg-white rounded-xl p-5 border border-slate-100 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: u.color + '18' }}>
                    <DollarSign size={16} style={{ color: u.color }} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-700">{u.label}</div>
                    <div className="text-xs text-slate-400">{u.desc}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-slate-800">{formatCurrency(nominals[u.key])}</div>
                  <div className="text-xs px-2 py-0.5 rounded-full font-medium mt-1"
                    style={{ background: u.color + '18', color: u.color }}>
                    {u.pct}%
                  </div>
                </div>
              </div>
              <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${u.pct}%`, background: u.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Summary table */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
          <h4 className="text-sm font-semibold text-slate-700">Tabel Revenue Splitting</h4>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left px-4 py-3 text-slate-600 font-medium">Unit</th>
              <th className="text-center px-4 py-3 text-slate-600 font-medium">Persentase</th>
              <th className="text-right px-4 py-3 text-slate-600 font-medium">Nominal (IDR)</th>
            </tr>
          </thead>
          <tbody>
            {UNITS.map(u => (
              <tr key={u.key} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: u.color }} />
                    <span className="font-medium text-slate-700">{u.label}</span>
                  </div>
                  <div className="text-xs text-slate-400 ml-4">{u.desc}</div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className="font-bold" style={{ color: u.color }}>{u.pct}%</span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">
                  {formatCurrency(nominals[u.key])}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t border-slate-200">
              <td className="px-4 py-3 font-semibold text-slate-700">Total</td>
              <td className="px-4 py-3 text-center font-bold text-slate-700">100%</td>
              <td className="px-4 py-3 text-right font-bold text-lg" style={{ color: '#e21e26' }}>
                {formatCurrency(rs.total_contract)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-xs text-blue-700">
        <div className="font-semibold mb-1">⚙️ Rule Engine Revenue Splitting</div>
        <div>Pembagian pendapatan dihitung otomatis berdasarkan kebijakan bisnis Telkom yang berlaku:</div>
        <div className="mt-1.5 font-mono bg-blue-100 px-3 py-2 rounded-lg text-blue-800">
          Nominal Unit = Total Kontrak × Persentase Unit
        </div>
      </div>
    </div>
  );
};
