import { FieldSelect, SelectItem } from '../ui/select';
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, Trash2, Play, Package, Zap, Tag, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';
import {
  Simulation, ServiceParameter,
  formatCurrency, calculateTariff, SLA_MODIFIER, getEffectivePrice
} from '../../data/mockData';
import { useApp } from '../../context/AppContext';

interface Props { simulation: Simulation; canEdit: boolean; onParamChange?: () => void; onSimRun?: () => void; }

const defaultParam = {
  product_id: '',
  bandwidth: 10,
  sla: 99 as 95 | 97 | 99,
  durasi_kontrak: 12,
  komponen_layanan_lain: '',
  custom_price: undefined as number | undefined,
  discount_percent: undefined as number | undefined,
};

export const ParametersTab: React.FC<Props> = ({ simulation, canEdit, onParamChange, onSimRun }) => {
  const { addServiceParameter, removeServiceParameter, runSimulation, persistSimulation, products } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...defaultParam });
  const [showForm, setShowForm] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simDone, setSimDone] = useState(false);
  const [showPricingOptions, setShowPricingOptions] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDiscount, setEditDiscount] = useState<string>('');
  const [editCustomPrice, setEditCustomPrice] = useState<string>('');
  const [formError, setFormError] = useState('');

  const selectedProduct = products.find(p => p.id === form.product_id);
  const effectiveBasePrice = getEffectivePrice(
    selectedProduct?.base_price ?? 0,
    form.custom_price,
    form.discount_percent
  );
  const previewTariff = selectedProduct
    ? calculateTariff(selectedProduct.base_price, form.bandwidth, form.durasi_kontrak, form.sla, form.custom_price, form.discount_percent)
    : 0;

  const handleAdd = () => {
    if (!form.product_id) {
      setFormError('Pilih produk layanan terlebih dahulu.');
      return;
    }
    if (!Number.isFinite(form.bandwidth) || form.bandwidth < 1 || form.bandwidth > 100000) {
      setFormError('Bandwidth harus di antara 1 hingga 100.000 Mbps.');
      return;
    }
    if (!Number.isFinite(form.durasi_kontrak) || form.durasi_kontrak < 1) {
      setFormError('Durasi kontrak harus lebih besar dari 0 bulan.');
      return;
    }
    if (form.custom_price !== undefined && (!Number.isFinite(form.custom_price) || form.custom_price <= 0)) {
      setFormError('Harga negosiasi harus lebih besar dari Rp 0.');
      return;
    }
    if (form.discount_percent !== undefined && (form.discount_percent < 0 || form.discount_percent > 100)) {
      setFormError('Diskon harus berada pada rentang 0–100%.');
      return;
    }
    setFormError('');
    addServiceParameter(simulation.id, {
      product_id: form.product_id,
      bandwidth: form.bandwidth,
      sla: form.sla,
      durasi_kontrak: form.durasi_kontrak,
      komponen_layanan_lain: form.komponen_layanan_lain,
      custom_price: form.custom_price,
      discount_percent: form.discount_percent,
    });
    setForm({ ...defaultParam });
    setShowForm(false);
    setShowPricingOptions(false);
    onParamChange?.();
  };

  const handleRunSimulation = async () => {
    setSimulating(true);
    try {
    runSimulation(simulation.id);
    const savedId = await persistSimulation(simulation.id);
    if (savedId !== simulation.id) navigate(`../${savedId}`, { relative: 'path', replace: true });
      setSimDone(true);
      onSimRun?.();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Draft gagal disimpan. Silakan coba kembali.');
    } finally { setSimulating(false); }
  };

  const params = simulation.service_parameters;
  const totalEstimate = params.reduce((sum, p) => {
    const product = products.find(pr => pr.id === p.product_id);
    if (!product) return sum;
    return sum + calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla, p.custom_price, p.discount_percent);
  }, 0);

  const hasDiscount = (p: ServiceParameter) =>
    (p.discount_percent !== undefined && p.discount_percent > 0) ||
    (p.custom_price !== undefined);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-800">Parameter Layanan</h3>
          <p className="text-sm text-slate-500">Tambah layanan yang akan disimulasikan</p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <button
              onClick={handleRunSimulation}
              disabled={params.length === 0 || simulating}
              className="flex items-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition-all"
              style={{ background: '#16A34A' }}
            >
              <Play size={14} />
              {simulating ? 'Menghitung...' : 'Jalankan Simulasi'}
            </button>
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90"
              style={{ background: '#e21e26' }}
            >
              <Plus size={14} />
              Tambah Layanan
            </button>
          </div>
        )}
      </div>

      {simDone && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700 font-medium flex items-center gap-2">
          <Zap size={15} /> Simulasi berhasil dijalankan! Lihat tab "Hasil Simulasi" untuk detail.
        </div>
      )}

      {formError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 font-medium">
          {formError}
        </div>
      )}

      {/* Add form */}
      {showForm && canEdit && (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-5">
          <h4 className="text-sm font-semibold text-slate-700 mb-4">Form Tambah Layanan</h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Produk Telkom</label>
              <FieldSelect label="Produk layanan" placeholder="Pilih produk"
                value={String(form.product_id)}
                onValueChange={value => {
                  setForm(f => ({ ...f, product_id: value, custom_price: undefined, discount_percent: undefined }));
                  setShowPricingOptions(false);
                  setFormError('');
                }}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                {products.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.product_name} ({p.category}) — Rp {p.base_price.toLocaleString('id-ID')}/Mbps/bln
                  </SelectItem>
                ))}
              </FieldSelect>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Bandwidth (Mbps)</label>
              <input
                type="number" min={1} value={form.bandwidth}
                onChange={e => { setForm(f => ({ ...f, bandwidth: Number(e.target.value) })); setFormError(''); }}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">SLA (%)</label>
              <FieldSelect label="SLA"
                value={String(form.sla)}
                onValueChange={value => setForm(f => ({ ...f, sla: Number(value) as 95 | 97 | 99 }))}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                <SelectItem value={String(95)}>95% (modifier ×1.00)</SelectItem>
                <SelectItem value={String(97)}>97% (modifier ×1.10)</SelectItem>
                <SelectItem value={String(99)}>99% Premium (modifier ×1.20)</SelectItem>
              </FieldSelect>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Durasi Kontrak (bulan)</label>
              <FieldSelect label="Durasi kontrak"
                value={String(form.durasi_kontrak)}
                onValueChange={value => setForm(f => ({ ...f, durasi_kontrak: Number(value) }))}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                {[6, 12, 18, 24, 36, 48, 60].map(n => <SelectItem key={n} value={String(n)}>{n} bulan</SelectItem>)}
              </FieldSelect>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Komponen Layanan Lain</label>
              <input
                type="text" value={form.komponen_layanan_lain}
                onChange={e => setForm(f => ({ ...f, komponen_layanan_lain: e.target.value }))}
                placeholder="CPE, Instalasi, Maintenance, dll"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
          </div>

          {/* Pricing Options Toggle */}
          {selectedProduct && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowPricingOptions(v => !v)}
                className="flex items-center gap-2 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <Tag size={13} />
                Atur Harga Khusus / Diskon
                {showPricingOptions ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              {showPricingOptions && (
                <div className="mt-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                  <div className="text-xs font-semibold text-blue-700 mb-3 flex items-center gap-1.5">
                    <DollarSign size={13} /> Penyesuaian Harga
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Harga Standar (referensi)
                      </label>
                      <div className="px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-500">
                        Rp {selectedProduct.base_price.toLocaleString('id-ID')}/Mbps/bln
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Harga Negosiasi
                        <span className="text-slate-400 font-normal ml-1">— opsional</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-medium pointer-events-none">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={form.custom_price !== undefined
                            ? form.custom_price.toLocaleString('id-ID')
                            : ''
                          }
                          onChange={e => {
                            const raw = e.target.value.replace(/\./g, '').replace(/[^0-9]/g, '');
                            setForm(f => ({
                              ...f,
                              custom_price: raw === '' ? undefined : Number(raw)
                            }));
                          }}
                          placeholder={selectedProduct.base_price.toLocaleString('id-ID')}
                          className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">per Mbps per bulan</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Diskon
                        <span className="text-slate-400 font-normal ml-1">— opsional</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step={0.5}
                          value={form.discount_percent ?? ''}
                          onChange={e => { setForm(f => ({
                            ...f,
                            discount_percent: e.target.value === '' ? undefined : Math.min(100, Number(e.target.value))
                          })); setFormError(''); }}
                          placeholder="0"
                          className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-semibold pointer-events-none">%</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">0 – 100%</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Harga Efektif
                      </label>
                      <div className={`px-3 py-2.5 rounded-lg text-sm font-semibold border ${
                        (form.custom_price !== undefined || (form.discount_percent ?? 0) > 0)
                          ? 'bg-green-50 border-green-200 text-green-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}>
                        Rp {effectiveBasePrice.toLocaleString('id-ID')}/Mbps/bln
                        {(form.discount_percent ?? 0) > 0 && (
                          <span className="ml-2 text-xs font-normal text-green-600">
                            (hemat {form.discount_percent}%)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-blue-500 mt-2">
                    Kosongkan kedua field untuk menggunakan harga standar produk.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Preview */}
          {selectedProduct && (
            <div className="mt-4 p-4 bg-white rounded-xl border border-blue-100">
              <div className="text-xs text-slate-500 mb-1">Estimasi Tarif (Preview)</div>
              <div className="text-lg font-bold text-slate-800">{formatCurrency(previewTariff)}</div>
              <div className="text-xs text-slate-400 mt-1">
                {formatCurrency(effectiveBasePrice)} × {form.bandwidth} Mbps × {form.durasi_kontrak} bulan × {SLA_MODIFIER[form.sla]} (SLA {form.sla}%)
              </div>
              {((form.custom_price !== undefined) || (form.discount_percent ?? 0) > 0) && (
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 line-through">
                    Standar: {formatCurrency(calculateTariff(selectedProduct.base_price, form.bandwidth, form.durasi_kontrak, form.sla))}
                  </span>
                  <span className="text-[11px] text-green-600 font-medium">
                    → {formatCurrency(previewTariff)} (hemat {formatCurrency(calculateTariff(selectedProduct.base_price, form.bandwidth, form.durasi_kontrak, form.sla) - previewTariff)})
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 mt-4">
            <button
              onClick={handleAdd}
              disabled={!form.product_id}
              className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-semibold disabled:opacity-40 hover:opacity-90"
              style={{ background: '#e21e26' }}
            >
              <Plus size={14} /> Tambahkan ke Simulasi
            </button>
            <button onClick={() => { setShowForm(false); setShowPricingOptions(false); setForm({ ...defaultParam }); }}
              className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Parameters table */}
      {params.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">Produk</th>
                <th className="text-right px-4 py-3 text-slate-600 font-semibold">Bandwidth</th>
                <th className="text-center px-4 py-3 text-slate-600 font-semibold">SLA</th>
                <th className="text-right px-4 py-3 text-slate-600 font-semibold">Durasi</th>
                <th className="text-right px-4 py-3 text-slate-600 font-semibold">Harga Efektif</th>
                <th className="text-right px-4 py-3 text-slate-600 font-semibold">Est. Tarif</th>
                {canEdit && <th className="px-4 py-3"></th>}
              </tr>
            </thead>
            <tbody>
              {params.map(p => {
                const product = products.find(pr => pr.id === p.product_id);
                const est = product
                  ? calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla, p.custom_price, p.discount_percent)
                  : 0;
                const effPrice = product
                  ? getEffectivePrice(product.base_price, p.custom_price, p.discount_percent)
                  : 0;
                const discounted = hasDiscount(p);
                return (
                  <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Package size={14} className="text-slate-400" />
                        <div>
                          <div className="font-medium text-slate-700">{product?.product_name ?? p.product_id}</div>
                          <div className="text-[10px] text-slate-400">{p.komponen_layanan_lain || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-700">{p.bandwidth} Mbps</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        p.sla === 99 ? 'bg-green-100 text-green-700' :
                        p.sla === 97 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                      }`}>{p.sla}%</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{p.durasi_kontrak} bln</td>
                    <td className="px-4 py-3 text-right">
                      {product && (
                        <div>
                          <div className={`text-xs font-medium ${discounted ? 'text-green-700' : 'text-slate-600'}`}>
                            Rp {effPrice.toLocaleString('id-ID')}
                          </div>
                          {discounted && (
                            <div className="text-[10px] text-slate-400 line-through">
                              Rp {product.base_price.toLocaleString('id-ID')}
                            </div>
                          )}
                          {p.discount_percent && p.discount_percent > 0 ? (
                            <span className="text-[10px] bg-green-100 text-green-700 px-1 py-0.5 rounded font-medium">
                              -{p.discount_percent}%
                            </span>
                          ) : p.custom_price !== undefined ? (
                            <span className="text-[10px] bg-blue-100 text-blue-700 px-1 py-0.5 rounded font-medium">
                              Harga Khusus
                            </span>
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(est)}</td>
                    {canEdit && (
                      <td className="px-4 py-3">
                        <button onClick={() => { removeServiceParameter(simulation.id, p.id); onParamChange?.(); }}
                          className="p-1.5 text-slate-300 hover:text-red-500 rounded hover:bg-red-50">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50">
                <td colSpan={5} className="px-4 py-3 text-right text-sm font-semibold text-slate-600">
                  Total Estimasi:
                </td>
                <td className="px-4 py-3 text-right text-sm font-bold" style={{ color: '#e21e26' }}>
                  {formatCurrency(totalEstimate)}
                </td>
                {canEdit && <td />}
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-200">
          <Package size={36} className="mx-auto mb-3 text-slate-200" />
          <p className="text-slate-500 text-sm">Belum ada layanan ditambahkan</p>
          <p className="text-slate-400 text-xs mt-1">Klik "Tambah Layanan" untuk mulai</p>
        </div>
      )}

      {/* Budget comparison */}
      {simulation.budget_input && totalEstimate > 0 && (
        <div className={`p-4 rounded-xl border ${
          totalEstimate <= simulation.budget_input.pagu_anggaran
            ? 'bg-green-50 border-green-200'
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-700">Perbandingan dengan Pagu Anggaran</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Pagu: {formatCurrency(simulation.budget_input.pagu_anggaran)}
              </div>
            </div>
            <div className="text-right">
              <div className={`text-sm font-bold ${
                totalEstimate <= simulation.budget_input.pagu_anggaran ? 'text-green-700' : 'text-red-700'
              }`}>
                {totalEstimate <= simulation.budget_input.pagu_anggaran
                  ? `✓ Dalam batas (sisa ${formatCurrency(simulation.budget_input.pagu_anggaran - totalEstimate)})`
                  : `✗ Melebihi pagu ${formatCurrency(totalEstimate - simulation.budget_input.pagu_anggaran)}`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
