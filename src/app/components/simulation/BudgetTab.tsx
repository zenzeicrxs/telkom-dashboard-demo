import { FieldSelect, SelectItem } from '../ui/select';
import { ConfirmationDialog } from '../ConfirmationDialog';
import React, { useState, useEffect } from 'react';
import { Save, Edit3, MapPin, Building2, Calendar, Wallet, Trash2, AlertTriangle, X } from 'lucide-react';
import { Simulation, BudgetInput, SEKTOR_OPTIONS, formatCurrency } from '../../data/mockData';
import { useApp } from '../../context/AppContext';

interface Props {
  simulation: Simulation;
  canEdit: boolean;
  onBudgetSaved?: () => void;
}

// Format angka ke string IDR (tanpa simbol, hanya titik sebagai separator ribuan)
const formatRupiahDisplay = (val: number): string =>
  val ? new Intl.NumberFormat('id-ID').format(val) : '';

// Parse string IDR kembali ke angka
const parseRupiah = (str: string): number => {
  const raw = str.replace(/\./g, '').replace(/[^0-9]/g, '');
  return raw ? parseInt(raw, 10) : 0;
};

// Format tanggal ISO ke display Indonesia
const formatTanggalDisplay = (iso: string): string => {
  if (!iso) return '-';
  try {
    return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
  } catch { return iso; }
};

export const BudgetTab: React.FC<Props> = ({ simulation, canEdit, onBudgetSaved }) => {
  const { updateBudget, deleteBudget, saveBudget } = useApp();
  const [editing, setEditing] = useState(!simulation.budget_input);
  const [form, setForm] = useState<BudgetInput>(
    simulation.budget_input ?? {
      pagu_anggaran: 0, tanggal_pengajuan: new Date().toISOString().slice(0, 10),
      nama_pelanggan: '', sektor: '', lokasi: '',
      keterangan: '', nomor_pengajuan: '',
    }
  );

  // Local state for rupiah text display
  const [rupiahStr, setRupiahStr] = useState(() => formatRupiahDisplay(form.pagu_anggaran));
  const [saved, setSaved] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [savingBudget, setSavingBudget] = useState(false);
  const [budgetError, setBudgetError] = useState('');
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Sync rupiahStr when form.pagu_anggaran changes externally
  useEffect(() => {
    setRupiahStr(formatRupiahDisplay(form.pagu_anggaran));
  }, [editing]);

  const handleRupiahChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\./g, '').replace(/[^0-9]/g, '');
    const num = raw ? parseInt(raw, 10) : 0;
    setRupiahStr(formatRupiahDisplay(num));
    setForm(f => ({ ...f, pagu_anggaran: num }));
  };

  // Draft tetap aman ketika pengguna berpindah tab. Penyimpanan ke server
  // tetap dilakukan lewat tombol Simpan agar pengguna tetap mengontrol submit.
  useEffect(() => {
    if (!editing) return;
    setAutoSaveStatus('saving');
    const timer = window.setTimeout(() => {
      updateBudget(simulation.id, form);
      setAutoSaveStatus('saved');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [editing, form, simulation.id, updateBudget]);

  const validateBudget = () => {
    if (!form.pagu_anggaran || form.pagu_anggaran <= 0) return 'Pagu anggaran harus lebih besar dari Rp 0.';
    if (!form.tanggal_pengajuan) return 'Tanggal pengajuan wajib diisi.';
    if (!form.nama_pelanggan.trim()) return 'Nama pelanggan wajib diisi.';
    if (!form.sektor) return 'Sektor industri wajib dipilih.';
    if (!form.lokasi.trim()) return 'Lokasi pelanggan wajib diisi.';
    return '';
  };

  const persistBudget = async () => {
    const validationError = validateBudget();
    if (validationError) {
      setBudgetError(validationError);
      return false;
    }
    setSavingBudget(true);
    setBudgetError('');
    updateBudget(simulation.id, form);
    try {
      await saveBudget(simulation.id);
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      return true;
    } catch (error) {
      setBudgetError(error instanceof Error ? error.message : 'Pagu anggaran gagal disimpan');
      return false;
    } finally {
      setSavingBudget(false);
    }
  };

  const handleSaveAndContinue = async () => {
    if (await persistBudget()) onBudgetSaved?.();
  };

  const handleDelete = () => {
    deleteBudget(simulation.id);
    setShowDeleteConfirm(false);
    setEditing(true);
    setForm({
      pagu_anggaran: 0, tanggal_pengajuan: new Date().toISOString().slice(0, 10),
      nama_pelanggan: '', sektor: '', lokasi: '',
      keterangan: '', nomor_pengajuan: '',
    });
    setRupiahStr('');
  };

  const inputClass = (active: boolean) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${
      active
        ? 'border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-red-400'
        : 'border-transparent bg-slate-50 text-slate-700'
    }`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-800">Input Pagu Anggaran</h3>
          <p className="text-sm text-slate-500 mt-0.5">Data pagu anggaran & informasi pelanggan</p>
        </div>
        <div className="flex items-center gap-2">
          {saved && !editing && (
            <span className="text-xs text-green-600 font-medium bg-green-50 px-3 py-1 rounded-full">✓ Tersimpan</span>
          )}
          {editing && autoSaveStatus !== 'idle' && (
            <span className="text-xs text-slate-500">{autoSaveStatus === 'saving' ? 'Menyimpan draf…' : 'Draf tersimpan otomatis'}</span>
          )}
          {canEdit && !editing && simulation.budget_input && (
            <>
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
                <Edit3 size={14} /> Edit
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pagu Anggaran — IDR Input */}
        <div className="lg:col-span-2 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl p-5 border border-red-100">
          <div className="flex items-center gap-2 mb-3">
            <Wallet size={18} style={{ color: '#e21e26' }} />
            <span className="text-sm font-semibold text-slate-700">Pagu Anggaran (IDR)</span>
          </div>
          {editing ? (
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-lg select-none">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={rupiahStr}
                onChange={handleRupiahChange}
                className="w-full pl-12 pr-4 py-3 border border-red-200 rounded-xl text-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-400 bg-white tracking-wide"
                placeholder="0"
              />
            </div>
          ) : (
            <div className="text-2xl font-bold text-slate-800">
              {formatCurrency(form.pagu_anggaran)}
            </div>
          )}
          <div className="text-xs text-slate-500 mt-1">Batas maksimal nilai kontrak layanan</div>
        </div>

        {/* Nomor Pengajuan — hanya muncul setelah Final */}
        {simulation.status === 'Final' && (
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
              Nomor Pengajuan
              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">Final</span>
            </label>
            <div className="px-3 py-2.5 bg-blue-50 border border-blue-100 rounded-lg text-sm font-medium text-slate-700">
              {form.nomor_pengajuan || `TN/PRE-SALES/${new Date().getFullYear()}/${simulation.sim_code.replace('SIM-', '')}`}
            </div>
          </div>
        )}

        {/* Tanggal Pengajuan — full date picker */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Tanggal Pengajuan</label>
          <div className="relative">
            <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            {editing ? (
              <input
                type="date"
                value={form.tanggal_pengajuan}
                onChange={e => setForm(f => ({ ...f, tanggal_pengajuan: e.target.value }))}
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            ) : (
              <div className="pl-9 pr-3 py-2.5 bg-slate-50 rounded-lg text-sm text-slate-700">
                {formatTanggalDisplay(form.tanggal_pengajuan)}
              </div>
            )}
          </div>
        </div>

        {/* Nama Pelanggan */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Nama Pelanggan / Instansi</label>
          <div className="relative">
            <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={form.nama_pelanggan}
              onChange={e => setForm(f => ({ ...f, nama_pelanggan: e.target.value }))}
              disabled={!editing}
              placeholder="Nama pelanggan/instansi"
              className={`${inputClass(editing)} pl-9`}
            />
          </div>
        </div>

        {/* Sektor Industri */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Sektor Industri</label>
          {editing ? (
            <FieldSelect label="Sektor" placeholder="Pilih sektor"
              value={String(form.sektor)}
              onValueChange={value => setForm(f => ({ ...f, sektor: value }))}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 bg-white"
            >
              {SEKTOR_OPTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </FieldSelect>
          ) : (
            <div className="px-3 py-2.5 bg-slate-50 rounded-lg text-sm text-slate-700">
              {form.sektor || '-'}
            </div>
          )}
        </div>

        {/* Lokasi */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Lokasi Pelanggan</label>
          <div className="relative">
            <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={form.lokasi}
              onChange={e => setForm(f => ({ ...f, lokasi: e.target.value }))}
              disabled={!editing}
              placeholder="Kota/Kabupaten, Provinsi"
              className={`${inputClass(editing)} pl-9`}
            />
          </div>
        </div>

        {/* Keterangan */}
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Keterangan</label>
          <textarea
            value={form.keterangan}
            onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))}
            disabled={!editing}
            rows={3}
            placeholder="Deskripsi singkat kebutuhan layanan pelanggan"
            className={`w-full px-3 py-2.5 border rounded-lg text-sm resize-none ${
              editing
                ? 'border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-red-400'
                : 'border-transparent bg-slate-50'
            }`}
          />
        </div>
      </div>

      {budgetError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {budgetError}
        </div>
      )}

      {editing && canEdit && (
        <div className="flex gap-3 pt-2">
          <button
            onClick={handleSaveAndContinue}
            disabled={savingBudget}
            className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90"
            style={{ background: '#e21e26' }}
          >
            <Save size={15} /> {savingBudget ? 'Menyimpan...' : 'Simpan & Lanjut Input Parameter'}
          </button>
          {simulation.budget_input && (
            <button
              onClick={() => { setForm(simulation.budget_input!); setRupiahStr(formatRupiahDisplay(simulation.budget_input!.pagu_anggaran)); setEditing(false); }}
              className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <ConfirmationDialog title="Hapus pagu anggaran?" description={`Data anggaran dan pelanggan pada simulasi ${simulation.sim_code} akan dihapus permanen.`}
          action="Hapus pagu" onCancel={() => setShowDeleteConfirm(false)} onConfirm={handleDelete} />
      )}

    </div>
  );
};
