import React, { useState } from 'react';
import { FileText, Printer, Download, QrCode, Shield, CheckCircle, Lock } from 'lucide-react';
import { Simulation, formatCurrency, calculateTariff, SLA_MODIFIER } from '../../data/mockData';
import { useApp } from '../../context/AppContext';

interface Props { simulation: Simulation; }

const QRCodeMock: React.FC<{ value: string }> = ({ value }) => {
  const size = 80;
  const cells = 9;
  const cellSize = size / cells;
  const hash = value.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) & 0xffff, 0);
  const pattern = Array.from({ length: cells * cells }, (_, i) => {
    const x = i % cells; const y = Math.floor(i / cells);
    if ((x < 3 && y < 3) || (x >= cells - 3 && y < 3) || (x < 3 && y >= cells - 3)) return true;
    return ((hash >> (i % 16)) & 1) === 1;
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="border border-slate-200">
      <rect width={size} height={size} fill="white" />
      {pattern.map((filled, i) => filled && (
        <rect key={i}
          x={(i % cells) * cellSize}
          y={Math.floor(i / cells) * cellSize}
          width={cellSize - 0.5} height={cellSize - 0.5}
          fill="#1a1a1a" />
      ))}
    </svg>
  );
};

// Format ISO date untuk display dokumen
const formatDocDate = (iso: string): string => {
  if (!iso) return '-';
  try {
    return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
  } catch { return iso; }
};

export const DocumentsTab: React.FC<Props> = ({ simulation }) => {
  const { products } = useApp();
  const [showPreview, setShowPreview] = useState(false);
  const budget = simulation.budget_input;
  const params = simulation.service_parameters;
  const rs = simulation.revenue_splitting;

  const canGenerate = budget && params.length > 0 && rs;
  const isApproved = simulation.status === 'Disetujui' || simulation.status === 'Final';

  const handlePrint = () => {
    setShowPreview(false);
    setTimeout(() => {
      window.print();
    }, 200);
  };

  // Case 1: Data belum lengkap
  if (!canGenerate) {
    return (
      <div className="text-center py-16 text-slate-400">
        <FileText size={40} className="mx-auto mb-3 text-slate-200" />
        <p className="text-sm font-semibold text-slate-600">Data simulasi belum lengkap</p>
        <ul className="text-xs mt-2 space-y-1">
          {!budget && <li className="text-orange-500">⚠ Pagu anggaran belum diisi</li>}
          {params.length === 0 && <li className="text-orange-500">⚠ Parameter layanan belum ditambahkan</li>}
          {!rs && <li className="text-orange-500">⚠ Simulasi belum dijalankan</li>}
        </ul>
      </div>
    );
  }

  // Case 2: Data lengkap tapi belum disetujui Legal
  if (!isApproved) {
    return (
      <div className="space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-800">Dokumen PDF Penawaran</h3>
          <p className="text-sm text-slate-500">Dokumen penawaran resmi berdasarkan hasil simulasi</p>
        </div>

        {/* Locked state */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
            <Lock size={28} className="text-amber-500" />
          </div>
          <h4 className="text-base font-bold text-amber-800 mb-2">Dokumen Belum Dapat Diakses</h4>
          <p className="text-sm text-amber-700 max-w-sm mx-auto mb-4">
            Dokumen penawaran dan Berita Acara Revenue Splitting hanya dapat dilihat dan diunduh setelah simulasi <strong>disetujui oleh Tim Legal</strong>.
          </p>
          <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-700 text-xs font-semibold px-4 py-2 rounded-full">
            <span>Status saat ini:</span>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold
              {simulation.status === 'Menunggu Legal' ? 'bg-amber-200 text-amber-800' : ''}
            ">
              {simulation.status}
            </span>
          </div>
        </div>

        {/* Document list preview (locked) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { title: 'Dokumen Penawaran', desc: 'Surat penawaran layanan enterprise', icon: <FileText size={20} /> },
            { title: 'Berita Acara Split', desc: 'Dokumen revenue splitting resmi', icon: <Shield size={20} /> },
            { title: 'Ringkasan Eksekutif', desc: 'Ringkasan simulasi untuk manajemen', icon: <CheckCircle size={20} /> },
          ].map(d => (
            <div key={d.title} className="bg-slate-50 rounded-xl border border-slate-100 p-4 text-center opacity-50 relative overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <Lock size={24} className="text-slate-300" />
              </div>
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-300">
                {d.icon}
              </div>
              <div className="text-sm font-semibold text-slate-400">{d.title}</div>
              <div className="text-xs text-slate-300 mt-1">{d.desc}</div>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-400 text-center">
          Pastikan simulasi telah dikirim ke Tim Legal dan mendapat persetujuan sebelum mengakses dokumen.
        </p>
      </div>
    );
  }

  // Case 3: Sudah disetujui — tampilkan dokumen penuh
  const docDate = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const verifyCode = `TLK-${simulation.sim_code}-${simulation.id.slice(-6).toUpperCase()}`;
  const approvedDate = simulation.legal_review?.reviewed_at
    ? new Date(simulation.legal_review.reviewed_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    : '-';

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-slate-800">Dokumen PDF Penawaran</h3>
        <p className="text-sm text-slate-500">Dokumen penawaran resmi berdasarkan hasil simulasi</p>
      </div>

      {/* Approval banner */}
      <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
        <CheckCircle size={18} className="text-green-600 shrink-0" />
        <div className="text-sm">
          <span className="font-semibold text-green-700">Dokumen Disetujui Tim Legal</span>
          <span className="text-green-600 ml-2 text-xs">
            oleh {simulation.legal_review?.reviewer_name} · {approvedDate}
          </span>
        </div>
        {simulation.status === 'Final' && (
          <span className="ml-auto text-xs font-semibold bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full">Final</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { title: 'Dokumen Penawaran', desc: 'Surat penawaran layanan enterprise', icon: <FileText size={20} /> },
          { title: 'Berita Acara Split', desc: 'Dokumen revenue splitting resmi', icon: <Shield size={20} /> },
          { title: 'Ringkasan Eksekutif', desc: 'Ringkasan simulasi untuk manajemen', icon: <CheckCircle size={20} /> },
        ].map(d => (
          <div key={d.title} className="bg-white rounded-xl border border-slate-100 p-4 text-center hover:shadow-sm transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mx-auto mb-3" style={{ color: '#CC0000' }}>
              {d.icon}
            </div>
            <div className="text-sm font-semibold text-slate-700">{d.title}</div>
            <div className="text-xs text-slate-400 mt-1">{d.desc}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setShowPreview(true)}
          className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90"
          style={{ background: '#CC0000' }}
        >
          <FileText size={15} /> Preview Dokumen
        </button>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 font-medium"
        >
          <Printer size={15} /> Cetak / Unduh PDF
        </button>
      </div>

      {/* Document preview modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white">
              <div className="flex items-center gap-2">
                <div className="text-sm font-semibold text-slate-700">Preview Dokumen — {simulation.sim_code}</div>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">✓ Disetujui</span>
              </div>
              <div className="flex gap-2">
                <button onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-white rounded-lg text-xs font-semibold hover:opacity-90"
                  style={{ background: '#CC0000' }}>
                  <Printer size={12} /> Cetak/PDF
                </button>
                <button onClick={() => setShowPreview(false)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50">
                  Tutup
                </button>
              </div>
            </div>

            {/* Document content */}
            <div id="pdf-content" className="p-8 font-serif text-slate-800 text-sm leading-relaxed">
              {/* Letterhead */}
              <div className="flex items-start justify-between mb-8 pb-6 border-b-2 border-red-600">
                <div>
                  <div className="text-2xl font-black tracking-widest" style={{ color: '#CC0000' }}>TELKOM</div>
                  <div className="text-xs text-slate-500 tracking-wider">PT TELKOM INDONESIA (PERSERO) TBK</div>
                  <div className="text-xs text-slate-500">Witel Sulawesi Bagian Selatan</div>
                  <div className="text-xs text-slate-400">Jl. AP. Pettarani No.2, Makassar 90231</div>
                  <div className="text-xs text-slate-400">Telp: (0411) 123456 | witel.sulbagsel@telkom.co.id</div>
                </div>
                <QRCodeMock value={verifyCode} />
              </div>

              {/* Doc info */}
              <div className="mb-6">
                <div className="text-center">
                  <div className="text-lg font-bold text-slate-800 uppercase mb-1">
                    DOKUMEN PENAWARAN LAYANAN ENTERPRISE
                  </div>
                  <div className="text-sm text-slate-500">
                    Nomor: {budget.nomor_pengajuan || `TN/DOC/${simulation.sim_code}/2026`}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">Tanggal Dokumen: {docDate}</div>
                  <div className="text-xs text-slate-400 mt-0.5">Kode Simulasi: {simulation.sim_code}</div>
                  <div className="text-xs text-green-600 mt-1 font-semibold">
                    ✓ Disetujui Tim Legal pada {approvedDate}
                  </div>
                </div>
              </div>

              {/* Customer info */}
              <div className="mb-5 bg-slate-50 rounded-lg p-4">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Data Pelanggan</div>
                <table className="w-full text-xs">
                  <tbody>
                    {[
                      ['Nama Pelanggan/Instansi', budget.nama_pelanggan],
                      ['Sektor Industri', budget.sektor],
                      ['Lokasi', budget.lokasi],
                      ['Tanggal Pengajuan', formatDocDate(budget.tanggal_pengajuan)],
                      ['Pagu Anggaran', formatCurrency(budget.pagu_anggaran)],
                      ['Keterangan', budget.keterangan],
                    ].map(([k, v]) => (
                      <tr key={k as string} className="border-b border-slate-100">
                        <td className="py-1.5 font-medium text-slate-600 w-48">{k}</td>
                        <td className="py-1.5 text-slate-400 w-4">:</td>
                        <td className="py-1.5 text-slate-800">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Service parameters */}
              <div className="mb-5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Parameter Layanan</div>
                <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="text-left px-3 py-2 font-semibold">Produk</th>
                      <th className="text-center px-3 py-2 font-semibold">BW (Mbps)</th>
                      <th className="text-center px-3 py-2 font-semibold">SLA</th>
                      <th className="text-center px-3 py-2 font-semibold">Durasi</th>
                      <th className="text-right px-3 py-2 font-semibold">Nilai Kontrak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {params.map((p, i) => {
                      const product = products.find(pr => pr.id === p.product_id);
                      const tarif = product ? calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla) : 0;
                      return (
                        <tr key={p.id} className={i % 2 === 0 ? '' : 'bg-slate-50'}>
                          <td className="px-3 py-2">{product?.product_name ?? '-'}</td>
                          <td className="px-3 py-2 text-center">{p.bandwidth}</td>
                          <td className="px-3 py-2 text-center">{p.sla}% (×{SLA_MODIFIER[p.sla]})</td>
                          <td className="px-3 py-2 text-center">{p.durasi_kontrak} bulan</td>
                          <td className="px-3 py-2 text-right font-semibold">{formatCurrency(tarif)}</td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-100 font-bold">
                      <td colSpan={4} className="px-3 py-2 text-right">Total Nilai Kontrak</td>
                      <td className="px-3 py-2 text-right" style={{ color: '#CC0000' }}>
                        {formatCurrency(rs.total_contract)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Revenue splitting */}
              <div className="mb-5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Berita Acara Revenue Splitting</div>
                <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="text-left px-3 py-2 font-semibold">Unit</th>
                      <th className="text-center px-3 py-2 font-semibold">Persentase</th>
                      <th className="text-right px-3 py-2 font-semibold">Nominal (IDR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Witel Sulbagsel', rs.percentage_witel, rs.nominal_witel],
                      ['Regional Sulawesi', rs.percentage_regional, rs.nominal_regional],
                      ['DWS (Divisi Wholesale)', rs.percentage_dws, rs.nominal_dws],
                      ['Divisi HQ Telkom', rs.percentage_hq, rs.nominal_hq],
                    ].map(([unit, pct, nom], i) => (
                      <tr key={unit as string} className={i % 2 === 0 ? '' : 'bg-slate-50'}>
                        <td className="px-3 py-2">{unit as string}</td>
                        <td className="px-3 py-2 text-center">{pct as number}%</td>
                        <td className="px-3 py-2 text-right font-semibold">{formatCurrency(nom as number)}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold">
                      <td className="px-3 py-2">Total</td>
                      <td className="px-3 py-2 text-center">100%</td>
                      <td className="px-3 py-2 text-right" style={{ color: '#CC0000' }}>{formatCurrency(rs.total_contract)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="mt-8 pt-6 border-t border-slate-200">
                <div className="grid grid-cols-3 gap-6 text-center text-xs">
                  {[
                    { label: 'Dibuat oleh', role: 'Account Sales', name: simulation.sales_name, signed: true },
                    { label: 'Diperiksa oleh', role: 'Tim Legal', name: simulation.legal_review?.reviewer_name || '_______________', signed: !!simulation.legal_review?.reviewer_name },
                    { label: 'Disetujui oleh', role: 'Manajer Witel', name: '_______________', signed: simulation.status === 'Final' },
                  ].map(sig => (
                    <div key={sig.label}>
                      <div className="text-slate-500 mb-1">{sig.label}</div>
                      <div className="h-16 border-b border-slate-300 flex items-center justify-center">
                        {sig.signed && (
                          <div className="text-green-500 text-lg italic font-light" style={{ fontFamily: 'cursive' }}>
                            ✓ {sig.name.split(' ')[0]}
                          </div>
                        )}
                      </div>
                      <div className="mt-2">
                        <div className="font-semibold text-slate-700">{sig.name}</div>
                        <div className="text-slate-500">{sig.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="mt-6 pt-4 border-t border-slate-100 text-center text-[10px] text-slate-400">
                <div>Kode Verifikasi: <span className="font-mono font-bold text-slate-600">{verifyCode}</span></div>
                <div className="mt-0.5">Dokumen ini digenerate secara otomatis oleh Sistem Pre-Sales DSS Telkom Witel Sulbagsel</div>
                <div>© 2026 PT Telkom Indonesia (Persero) Tbk — Dokumen Bersifat Rahasia</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print styles */}
      <style>{`
        @media print {
          body > *:not(#print-root) { display: none !important; }
          #pdf-content { display: block !important; }
        }
      `}</style>
    </div>
  );
};