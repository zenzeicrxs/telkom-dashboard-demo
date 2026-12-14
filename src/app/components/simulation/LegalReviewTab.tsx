import { ConfirmationDialog } from '../ConfirmationDialog';
import React, { useState } from 'react';
import { CheckCircle, XCircle, Clock, MessageSquare, Send, AlertTriangle, Shield } from 'lucide-react';
import { Simulation, formatCurrency } from '../../data/mockData';
import { useApp } from '../../context/AppContext';

interface Props { simulation: Simulation; }

export const LegalReviewTab: React.FC<Props> = ({ simulation }) => {
  const { currentUser, legalReview, sendToLegal, finalizeSimulation } = useApp();
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [revisionOpen, setRevisionOpen] = useState(false);
  const [error, setError] = useState('');
  const revisionInput = React.useRef<HTMLTextAreaElement>(null);
  const isLegal = currentUser?.role === 'legal';
  const isSales = currentUser?.role === 'sales';
  const review = simulation.legal_review;

  const canSendToLegal = isSales &&
    (simulation.status === 'Draft' || simulation.status === 'Simulated' || simulation.status === 'Revisi') &&
    simulation.service_parameters.length > 0 &&
    simulation.budget_input !== undefined &&
    simulation.revenue_splitting !== undefined;

  const canReview = isLegal && simulation.status === 'Menunggu Legal';
  const canFinalize = isSales && simulation.status === 'Disetujui';

  const perform = async (operation: () => Promise<void>) => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await operation();
    } catch {
      setError('Perubahan gagal disimpan. Periksa koneksi Anda lalu coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = (decision: 'disetujui' | 'ditolak') => {
    if (decision === 'ditolak' && !notes.trim()) {
      setError('Tuliskan bagian yang perlu diperbaiki oleh Sales.');
      revisionInput.current?.focus();
      return;
    }
    void perform(async () => {
      await legalReview(simulation.id, notes.trim(), decision);
      setRevisionOpen(false);
      setNotes('');
    });
  };

  const handleSendToLegal = () => perform(() => sendToLegal(simulation.id));
  const handleFinalize = () => perform(() => finalizeSimulation(simulation.id));

  const statusInfo = {
    'Draft': { icon: <Clock size={16} />, text: 'Draft - Belum dikirim ke Legal', color: 'text-slate-500', bg: 'bg-slate-50' },
    'Simulated': { icon: <CheckCircle size={16} />, text: 'Simulasi selesai dihitung - Belum dikirim ke Legal', color: 'text-sky-600', bg: 'bg-sky-50' },
    'Menunggu Legal': { icon: <Clock size={16} />, text: 'Sedang menunggu review tim Legal', color: 'text-amber-600', bg: 'bg-amber-50' },
    'Revisi': { icon: <AlertTriangle size={16} />, text: 'Dikembalikan untuk revisi', color: 'text-orange-600', bg: 'bg-orange-50' },
    'Disetujui': { icon: <CheckCircle size={16} />, text: 'Disetujui oleh Tim Legal', color: 'text-green-600', bg: 'bg-green-50' },
    'Final': { icon: <Shield size={16} />, text: 'Dokumen telah difinalisasi', color: 'text-blue-600', bg: 'bg-blue-50' },
    'Dibatalkan': { icon: <XCircle size={16} />, text: 'Simulasi dibatalkan', color: 'text-slate-500', bg: 'bg-slate-50' },
  };

  const st = statusInfo[simulation.status] ?? statusInfo.Draft;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold text-slate-800">Review Tim Legal</h3>
        <p className="text-sm text-slate-500">Alur persetujuan dan catatan review dokumen simulasi</p>
      </div>

      {/* Status banner */}
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${st.bg}`}>
        <span className={st.color}>{st.icon}</span>
        <span className={`text-sm font-semibold ${st.color}`}>{st.text}</span>
        {simulation.revision_count > 0 && (
          <span className="ml-auto text-xs text-slate-500">Revisi ke-{simulation.revision_count}</span>
        )}
      </div>

      {/* Progress flow */}
      <div className="bg-white rounded-xl border border-slate-100 p-5">
        <h4 className="text-sm font-semibold text-slate-700 mb-4">Alur Proses</h4>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {['Draft', 'Menunggu Legal', 'Review', 'Disetujui / Revisi', 'Final'].map((step, i) => {
            const steps = ['Draft', 'Menunggu Legal', 'Revisi', 'Disetujui', 'Final'];
            const currentIdx = steps.indexOf(simulation.status);
            const isActive = i <= currentIdx;
            const isCurrent = i === Math.min(currentIdx, 4);
            return (
              <React.Fragment key={step}>
                <div className={`flex flex-col items-center shrink-0 ${isActive ? 'opacity-100' : 'opacity-30'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    isCurrent ? 'text-white' : isActive ? 'text-white' : 'bg-slate-200 text-slate-400'
                  }`} style={isActive ? { background: '#e21e26' } : {}}>
                    {i + 1}
                  </div>
                  <div className={`text-[10px] mt-1 text-center w-16 ${isActive ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>
                    {step}
                  </div>
                </div>
                {i < 4 && <div className={`h-0.5 flex-1 min-w-4 rounded ${isActive ? '' : 'bg-slate-200'}`}
                  style={isActive ? { background: '#e21e26' } : {}} />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Review history */}
      {review?.revision_history && review.revision_history.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
            <h4 className="text-sm font-semibold text-slate-700">Riwayat Review</h4>
          </div>
          <div className="divide-y divide-slate-50">
            {review.revision_history.map((h, i) => (
              <div key={i} className="px-5 py-4 flex items-start gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  h.status === 'disetujui' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {h.status === 'disetujui'
                    ? <CheckCircle size={14} className="text-green-600" />
                    : <XCircle size={14} className="text-red-600" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      h.status === 'disetujui' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>{h.status === 'disetujui' ? 'Disetujui' : 'Ditolak'}</span>
                    <span className="text-xs text-slate-400">{new Date(h.date).toLocaleString('id-ID')}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{h.notes || '-'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Current review notes */}
      {review && review.notes && review.status !== 'pending' && (
        <div className={`rounded-xl border p-5 ${
          review.status === 'disetujui' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center gap-2 mb-3">
            {review.status === 'disetujui'
              ? <CheckCircle size={18} className="text-green-600" />
              : <XCircle size={18} className="text-red-600" />}
            <span className={`text-sm font-semibold ${review.status === 'disetujui' ? 'text-green-700' : 'text-red-700'}`}>
              {review.status === 'disetujui' ? 'Dokumen Disetujui' : 'Dokumen Ditolak — Perlu Revisi'}
            </span>
          </div>
          <div className="text-sm text-slate-600 bg-white/70 rounded-lg p-3">
            <span className="font-medium text-slate-700">Catatan Legal:</span> {review.notes}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            Oleh: {review.reviewer_name} · {review.reviewed_at ? new Date(review.reviewed_at).toLocaleString('id-ID') : '-'}
          </div>
        </div>
      )}

      {error && !revisionOpen && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {revisionOpen && (
        <ConfirmationDialog title="Kembalikan simulasi untuk revisi?" description={`Sales akan menerima catatan Anda untuk memperbaiki simulasi ${simulation.sim_code}.`}
          action="Kirim permintaan revisi" busy={submitting} onCancel={() => { setRevisionOpen(false); setError(''); }} onConfirm={() => handleDecision('ditolak')}>
          <div>
            <label htmlFor="revision-note" className="mb-2 block text-sm font-medium">Catatan revisi (wajib)</label>
            <textarea id="revision-note" ref={revisionInput} disabled={submitting} rows={4} value={notes}
              onChange={e => { setNotes(e.target.value); setError(''); }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          </div>
        </ConfirmationDialog>
      )}
      {/* Sales actions */}
      {isSales && (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Send size={15} /> Tindakan Sales
          </h4>
          {canSendToLegal && (
            <div>
              <p className="text-sm text-slate-500 mb-3">
                {simulation.status === 'Revisi'
                  ? 'Simulasi telah direvisi. Kirim ulang ke Tim Legal untuk review.'
                  : 'Simulasi siap dikirim ke Tim Legal untuk review dan persetujuan.'}
              </p>
              {simulation.revenue_splitting && (
                <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 mb-4">
                  Nilai kontrak: <strong>{formatCurrency(simulation.revenue_splitting.total_contract)}</strong>
                  {simulation.budget_input && (
                    <> · Pelanggan: <strong>{simulation.budget_input.nama_pelanggan}</strong></>
                  )}
                </div>
              )}
              <button
                onClick={handleSendToLegal}
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold disabled:opacity-60 hover:opacity-90"
                style={{ background: '#3d3d3d' }}
              >
                <Send size={15} />
                {submitting ? 'Mengirim...' : 'Kirim ke Tim Legal'}
              </button>
            </div>
          )}
          {canFinalize && (
            <div>
              <p className="text-sm text-green-700 mb-3 font-medium">
                ✓ Dokumen telah disetujui Tim Legal. Lakukan finalisasi untuk menyelesaikan proses.
              </p>
              <button
                onClick={handleFinalize}
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold disabled:opacity-60 hover:opacity-90"
                style={{ background: '#16A34A' }}
              >
                <Shield size={15} />
                {submitting ? 'Memproses...' : 'Finalisasi Dokumen'}
              </button>
            </div>
          )}
          {simulation.status === 'Final' && (
            <div className="flex items-center gap-2 text-blue-700 bg-blue-50 p-3 rounded-lg text-sm">
              <Shield size={16} /> Simulasi telah difinalisasi.
            </div>
          )}
          {simulation.status === 'Menunggu Legal' && (
            <div className="flex items-center gap-2 text-amber-600 text-sm">
              <Clock size={15} /> Menunggu review Tim Legal...
            </div>
          )}
          {!canSendToLegal && !canFinalize && simulation.status !== 'Final' && simulation.status !== 'Menunggu Legal' && (
            <div className="text-sm text-slate-500">
              {!simulation.budget_input && <p className="text-orange-600">⚠ Lengkapi data pagu anggaran</p>}
              {simulation.service_parameters.length === 0 && <p className="text-orange-600">⚠ Tambahkan parameter layanan</p>}
              {!simulation.revenue_splitting && <p className="text-orange-600">⚠ Jalankan simulasi tarif</p>}
            </div>
          )}
        </div>
      )}

      {/* Legal actions */}
      {isLegal && canReview && (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <MessageSquare size={15} /> Form Review Legal
          </h4>
          <div className="mb-4">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Catatan review
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={4}
              placeholder="Tuliskan catatan review, pertimbangan persetujuan, atau alasan penolakan..."
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => handleDecision('disetujui')}
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold disabled:opacity-60 hover:opacity-90"
              style={{ background: '#16A34A' }}
            >
              <CheckCircle size={15} />
              {submitting ? 'Memproses...' : 'Setujui Dokumen'}
            </button>
            <button
              onClick={() => { setError(''); setRevisionOpen(true); }}
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold disabled:opacity-60 hover:opacity-90 bg-red-600"
            >
              <XCircle size={15} />
              {submitting ? 'Memproses...' : 'Tolak & Revisi'}
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-2">Catatan wajib diisi saat menolak dokumen</p>
        </div>
      )}
    </div>
  );
};
