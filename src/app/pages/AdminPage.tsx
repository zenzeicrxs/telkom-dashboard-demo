import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, Database, Activity, Clock3, Plus, Save, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface AdminSummary {
  totalSimulations: number;
  totalProducts: number;
  pendingReview: number;
  revenueRules: number;
  auditLogs: Array<{
    id: string;
    action: string;
    details: string;
    created_at: string;
    actor_name: string;
    actor_role: string;
  }>;
}

interface RevenueRule {
  id: string;
  name: string;
  status: string;
  witel: number;
  regional: number;
  dws: number;
  hq: number;
  description: string;
}

const emptyRuleForm = {
  name: '',
  witel: 40,
  regional: 20,
  dws: 25,
  hq: 15,
  description: '',
};

export const AdminPage: React.FC = () => {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [rules, setRules] = useState<RevenueRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ruleForm, setRuleForm] = useState(emptyRuleForm);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadSummary = async () => {
    try {
      const [data, ruleData] = await Promise.all([
        apiRequest<AdminSummary>('/admin/summary'),
        apiRequest<RevenueRule[]>('/revenue-rules'),
      ]);
      setSummary(data);
      setRules(ruleData);
    } catch (err) {
      console.error(err);
      setError('Gagal memuat ringkasan admin dan rule revenue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const handleRuleSubmit = async () => {
    setSaving(true);
    setError('');

    try {
      const payload = {
        ...ruleForm,
        witel: Number(ruleForm.witel),
        regional: Number(ruleForm.regional),
        dws: Number(ruleForm.dws),
        hq: Number(ruleForm.hq),
      };

      if (editingRuleId) {
        await apiRequest(`/revenue-rules/${editingRuleId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/revenue-rules', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setRuleForm(emptyRuleForm);
      setEditingRuleId(null);
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan rule revenue.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await apiRequest(`/revenue-rules/${id}`, { method: 'DELETE' });
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus rule revenue.');
    }
  };

  const totalSimulations = summary?.totalSimulations ?? 0;
  const totalProducts = summary?.totalProducts ?? 0;
  const pendingReview = summary?.pendingReview ?? 0;
  const auditLogs = summary?.auditLogs ?? [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Admin Setup & Monitoring</h1>
        <p className="text-slate-500 text-sm mt-0.5">Manajemen master data, akses, dan audit trail sistem</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Total Simulasi</p>
              <p className="text-2xl font-bold text-slate-800">{totalSimulations}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Database size={18} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Master Produk</p>
              <p className="text-2xl font-bold text-slate-800">{totalProducts}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
              <Users size={18} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Menunggu Review</p>
              <p className="text-2xl font-bold text-slate-800">{pendingReview}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock3 size={18} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Aktivitas Audit</p>
              <p className="text-2xl font-bold text-slate-800">{auditLogs.length}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ShieldCheck size={18} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-800">Revenue Split Rule</h2>
            <button
              type="button"
              onClick={() => {
                setEditingRuleId(null);
                setRuleForm(emptyRuleForm);
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <Plus size={13} /> Rule Baru
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="text-xs text-slate-600">Nama Rule</label>
              <input
                value={ruleForm.name}
                onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                placeholder="Default Split"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Deskripsi</label>
              <input
                value={ruleForm.description}
                onChange={e => setRuleForm(f => ({ ...f, description: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                placeholder="Aturan default"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Witel %</label>
              <input
                type="number"
                value={ruleForm.witel}
                onChange={e => setRuleForm(f => ({ ...f, witel: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Regional %</label>
              <input
                type="number"
                value={ruleForm.regional}
                onChange={e => setRuleForm(f => ({ ...f, regional: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">DWS %</label>
              <input
                type="number"
                value={ruleForm.dws}
                onChange={e => setRuleForm(f => ({ ...f, dws: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">HQ %</label>
              <input
                type="number"
                value={ruleForm.hq}
                onChange={e => setRuleForm(f => ({ ...f, hq: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRuleSubmit}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60"
              style={{ background: '#e21e26' }}
            >
              <Save size={14} />
              {saving ? 'Menyimpan...' : editingRuleId ? 'Update Rule' : 'Simpan Rule'}
            </button>
            {editingRuleId && (
              <button
                type="button"
                onClick={() => {
                  setEditingRuleId(null);
                  setRuleForm(emptyRuleForm);
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50"
              >
                <X size={14} /> Batal
              </button>
            )}
          </div>

          {error && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={18} className="text-slate-700" />
            <h2 className="text-sm font-semibold text-slate-800">Audit Trail Terbaru</h2>
          </div>

          <div className="space-y-3">
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada aktivitas audit.</p>
            ) : (
              auditLogs.slice(0, 10).map(log => (
                <div key={log.id} className="border border-slate-100 rounded-lg p-3 bg-slate-50">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{log.action}</p>
                      <p className="text-xs text-slate-500">{log.actor_name} · {log.actor_role}</p>
                    </div>
                    <span className="text-[10px] text-slate-500">{new Date(log.created_at).toLocaleString('id-ID')}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2">{log.details}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-800">Daftar Rule yang Aktif</h2>
          <span className="text-xs text-slate-500">{rules.length} rule</span>
        </div>

        <div className="space-y-3">
          {rules.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada rule revenue.</p>
          ) : (
            rules.map(rule => (
              <div key={rule.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{rule.name}</div>
                  <div className="text-xs text-slate-500">{rule.description || 'Tanpa deskripsi'}</div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    Witel {rule.witel}% · Regional {rule.regional}% · DWS {rule.dws}% · HQ {rule.hq}%
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRuleId(rule.id);
                      setRuleForm({
                        name: rule.name,
                        description: rule.description,
                        witel: rule.witel,
                        regional: rule.regional,
                        dws: rule.dws,
                        hq: rule.hq,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(rule.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={12} /> Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 text-sm text-slate-600">
        <p>{loading ? 'Memuat ringkasan admin...' : `Revenue rules aktif: ${summary?.revenueRules ?? rules.length}`}</p>
      </div>
    </div>
  );
};
