import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  ArrowLeft, Wallet, Settings, BarChart2, PieChart, FileText,
  Shield, ChevronRight, Info, Trash2, XCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_COLORS } from '../data/mockData';
import { BudgetTab } from '../components/simulation/BudgetTab';
import { ParametersTab } from '../components/simulation/ParametersTab';
import { ResultsTab } from '../components/simulation/ResultsTab';
import { RevenueSplitTab } from '../components/simulation/RevenueSplitTab';
import { DocumentsTab } from '../components/simulation/DocumentsTab';
import { LegalReviewTab } from '../components/simulation/LegalReviewTab';

type TabKey = 'budget' | 'params' | 'results' | 'revenue' | 'review' | 'documents';

// Tab order: review sebelum documents
const TABS: { key: TabKey; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: 'budget', label: 'Pagu Anggaran', icon: <Wallet size={15} />, desc: 'Input data pelanggan & budget' },
  { key: 'params', label: 'Parameter Layanan', icon: <Settings size={15} />, desc: 'Tambah & kelola layanan' },
  { key: 'results', label: 'Hasil Simulasi', icon: <BarChart2 size={15} />, desc: 'Kalkulasi tarif detail' },
  { key: 'revenue', label: 'Revenue Splitting', icon: <PieChart size={15} />, desc: 'Pembagian pendapatan' },
  { key: 'review', label: 'Review Legal', icon: <Shield size={15} />, desc: 'Alur persetujuan' },
  { key: 'documents', label: 'Dokumen PDF', icon: <FileText size={15} />, desc: 'Generate & preview dokumen' },
];

export const SimulationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { simulations, currentUser, cancelSimulation, markLegalViewed } = useApp();

  // Jika status Revisi, langsung buka tab Parameter Layanan
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    const s = simulations.find(sim => sim.id === id);
    return s?.status === 'Revisi' ? 'params' : 'budget';
  });

  // Guard: apakah parameter berubah setelah simulasi terakhir dijalankan?
  const [paramsStale, setParamsStale] = useState(false);

  const sim = simulations.find(s => s.id === id);

  // Tandai sebagai sudah dibaca ketika legal membuka simulasi yang unread
  useEffect(() => {
    if (sim && currentUser?.role === 'legal' && sim.legal_unread) {
      markLegalViewed(sim.id);
    }
  }, [sim?.id, sim?.legal_unread, currentUser?.role]);

  if (!sim) {
    return (
      <div className="p-6 text-center py-16 text-slate-400">
        <FileText size={40} className="mx-auto mb-3 text-slate-200" />
        <p>Simulasi tidak ditemukan.</p>
        <button onClick={() => navigate('/simulations')} className="mt-3 text-red-600 text-sm font-medium">
          Kembali ke daftar
        </button>
      </div>
    );
  }

  const canEdit = currentUser?.role === 'sales' &&
    ['Draft', 'Revisi'].includes(sim.status) &&
    sim.sales_id === currentUser.id;

  const stepDone = {
    budget: !!sim.budget_input,
    params: sim.service_parameters.length > 0,
    results: !!sim.revenue_splitting,
    revenue: !!sim.revenue_splitting,
    review: sim.status !== 'Draft',
    documents: !!sim.revenue_splitting && !!sim.budget_input,
  };

  const handleTabClick = (tabKey: TabKey) => {
    // Blokir akses ke Hasil/Revenue jika params berubah — diam-diam kunci saja
    if (
      paramsStale &&
      sim?.revenue_splitting &&
      (tabKey === 'results' || tabKey === 'revenue') &&
      canEdit
    ) {
      return; // diam-diam tolak, tab tetap terkunci
    }
    setActiveTab(tabKey);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-100 px-4 lg:px-6 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-lg font-bold text-slate-800">{sim.sim_code}</span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[sim.status]}`}>
                {sim.status}
              </span>
              {sim.revision_count > 0 && (
                <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">
                  Revisi ke-{sim.revision_count}
                </span>
              )}
              {sim.status === 'Dibatalkan' && (
                <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <XCircle size={10} /> Dibatalkan
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
              <span>{sim.budget_input?.nama_pelanggan ?? 'Belum ada pelanggan'}</span>
              {sim.budget_input?.sektor && (
                <><ChevronRight size={10} /><span>{sim.budget_input.sektor}</span></>
              )}
              <ChevronRight size={10} />
              <span>Sales: {sim.sales_name}</span>
              <ChevronRight size={10} />
              <span>{new Date(sim.updated_at).toLocaleDateString('id-ID')}</span>
            </div>
          </div>

          {/* Hapus tombol Hapus — tidak ada tombol hapus di sini */}
        </div>

        {/* Tab navigation */}
        <div className="flex overflow-x-auto gap-1 mt-3 pb-1">
          {TABS.map(tab => {
            const done = stepDone[tab.key];
            const active = activeTab === tab.key;
            const isDocLocked = tab.key === 'documents' && !['Disetujui', 'Final'].includes(sim.status);
            const isStaleBlocked = paramsStale && sim.revenue_splitting &&
              (tab.key === 'results' || tab.key === 'revenue') && canEdit;
            return (
              <button
                key={tab.key}
                onClick={() => handleTabClick(tab.key)}
                title={isStaleBlocked ? 'Jalankan simulasi dulu untuk memperbarui hasil' : undefined}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'text-white'
                    : isStaleBlocked
                      ? 'text-slate-300 cursor-not-allowed'
                      : done
                        ? 'text-slate-600 hover:bg-slate-100'
                        : 'text-slate-400 hover:bg-slate-50'
                }`}
                style={active ? { background: '#CC0000' } : {}}
              >
                {tab.icon}
                {tab.label}
                {isStaleBlocked && !active && (
                  <span className="text-slate-300">🔒</span>
                )}
                {done && !active && !isDocLocked && !isStaleBlocked && (
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                )}
                {isDocLocked && !active && (
                  <span className="text-slate-300">🔒</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6">
        {/* Cancelled banner */}
        {sim.status === 'Dibatalkan' && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 flex items-start gap-2">
            <XCircle size={15} className="text-slate-500 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600">
              <strong>Simulasi Dibatalkan.</strong>
              {sim.cancelled_notes && <> Alasan: {sim.cancelled_notes}</>}
            </div>
          </div>
        )}

        {/* Revision info banner */}
        {sim.status === 'Revisi' && currentUser?.role === 'sales' && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-4 flex items-start gap-2">
            <Info size={15} className="text-orange-500 shrink-0 mt-0.5" />
            <div className="text-xs text-orange-700">
              <strong>Perlu Revisi:</strong> {sim.legal_review?.notes}
            </div>
          </div>
        )}

        {activeTab === 'budget' && (
          <BudgetTab
            simulation={sim}
            canEdit={canEdit}
            onBudgetSaved={sim.status === 'Draft' ? () => setActiveTab('params') : undefined}
          />
        )}
        {activeTab === 'params' && (
          <ParametersTab
            simulation={sim}
            canEdit={canEdit}
            onParamChange={() => { setParamsStale(true); }}
            onSimRun={() => { setParamsStale(false); setActiveTab('results'); }}
          />
        )}
        {activeTab === 'results' && <ResultsTab simulation={sim} />}
        {activeTab === 'revenue' && <RevenueSplitTab simulation={sim} />}
        {activeTab === 'review' && <LegalReviewTab simulation={sim} />}
        {activeTab === 'documents' && <DocumentsTab simulation={sim} />}
      </div>
    </div>
  );
};