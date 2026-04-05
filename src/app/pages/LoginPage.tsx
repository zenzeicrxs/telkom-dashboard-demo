import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff, Lock, User, AlertCircle } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setTimeout(() => {
      const success = login(username, password);
      if (success) {
        const role = username === 'legal01' ? 'legal' : 'sales';
        navigate(role === 'legal' ? '/legal' : '/dashboard', { replace: true });
      } else {
        setError('Username atau password salah. Silakan coba kembali.');
      }
      setLoading(false);
    }, 600);
  };

  const fillDemo = (role: 'sales' | 'legal') => {
    setUsername(role === 'sales' ? 'sales01' : 'legal01');
    setPassword('Password123');
    setError('');
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, #1E3A5F 0%, #0f2440 50%, #1a1a2e 100%)' }}>
      {/* Left branding panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#CC0000' }}>
            <span className="text-white text-xl font-black">T</span>
          </div>
          <div>
            <div className="text-white text-2xl font-black tracking-wider">TELKOM</div>
            <div className="text-blue-300 text-xs tracking-widest">INDONESIA</div>
          </div>
        </div>

        <div>
          <h1 className="text-4xl font-bold text-white leading-tight mb-6">
            Sistem Simulasi Tarif<br />
            <span style={{ color: '#FF6B6B' }}>& Revenue Splitting</span><br />
            Otomatis
          </h1>
          <p className="text-white/60 text-base leading-relaxed max-w-md">
            Platform Decision Support System terintegrasi untuk proses pre-sales layanan enterprise
            pada <strong className="text-white/80">Telkom Witel Sulawesi Bagian Selatan</strong>.
          </p>
          <div className="grid grid-cols-2 gap-4 mt-8">
            {[
              { label: 'Simulasi Tarif Real-Time', desc: 'Kalkulasi otomatis berbasis rule engine' },
              { label: 'Revenue Splitting Otomatis', desc: 'Pembagian pendapatan 4 unit' },
              { label: 'Automasi Dokumen PDF', desc: 'Generate dokumen penawaran instan' },
              { label: 'Alur Persetujuan Legal', desc: 'Review & approval digital' },
            ].map(f => (
              <div key={f.label} className="bg-white/8 rounded-xl p-4 border border-white/10">
                <div className="text-white text-sm font-semibold mb-1">{f.label}</div>
                <div className="text-white/50 text-xs">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-white/30 text-xs">
          © 2026 PT Telkom Indonesia (Persero) Tbk · Witel Sulbagsel
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-2 mb-6 justify-center">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: '#CC0000' }}>
                <span className="text-white font-black">T</span>
              </div>
              <div>
                <div className="text-slate-800 text-lg font-black">TELKOM</div>
                <div className="text-slate-400 text-[10px] tracking-widest">WITEL SULBAGSEL</div>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-slate-800 mb-1">Masuk ke Sistem</h2>
            <p className="text-slate-500 text-sm mb-6">Pre-Sales DSS · Witel Sulbagsel</p>

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">
                <AlertCircle size={16} className="shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Username</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Masukkan username"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Masukkan password"
                    required
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg text-white font-semibold text-sm transition-all disabled:opacity-60"
                style={{ background: loading ? '#999' : '#CC0000' }}
              >
                {loading ? 'Memverifikasi...' : 'Masuk ke Sistem'}
              </button>
            </form>

            {/* Quick login buttons */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs text-slate-400 mb-3 text-center">Demo — Login Cepat</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => fillDemo('sales')}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium">
                  🎯 Sales (sales01)
                </button>
                <button onClick={() => fillDemo('legal')}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium">
                  ⚖️ Legal (legal01)
                </button>
              </div>
              <p className="text-[11px] text-slate-400 text-center mt-2">Password: Password123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
