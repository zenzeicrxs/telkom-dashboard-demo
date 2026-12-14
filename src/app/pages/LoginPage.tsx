import { SimtaraBrand, TelkomBrand } from '../components/TelkomBrand';
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, EyeOff, Lock, User, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const ok = await login(username, password);
      if (!ok) {
        setError('Username atau password salah. Silakan coba kembali.');
        return;
      }

      const raw = localStorage.getItem('telkom_presales_user');
      const storedUser = raw ? JSON.parse(raw) : null;
      const role = String(storedUser?.role ?? 'sales').toLowerCase();
      const route = role === 'legal' ? '/legal' : role === 'admin' ? '/admin' : '/dashboard';
      navigate(route, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Username atau password salah. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: 'sales' | 'legal' | 'admin') => {
    setUsername(role === 'sales' ? 'sales01' : role === 'legal' ? 'legal01' : 'admin01');
    setPassword('Password123');
    setError('');
  };

  return (
    <div className="telkom-login min-h-screen flex">
      {/* Left branding panel */}
      <div className="telkom-login-panel hidden lg:flex flex-col justify-between w-1/2 p-12">
        <div className="space-y-5"><TelkomBrand /><SimtaraBrand className="w-[240px]" /></div>

        <div>
          <h1 className="text-4xl font-bold text-white leading-tight mb-6">
            Dari simulasi tarif<br />
            <span style={{ color: '#e21e26' }}>ke penawaran tepat.</span>
          </h1>
          <p className="text-white/60 text-base leading-relaxed max-w-md">
            SIMTARA membantu proses simulasi tarif, pembagian pendapatan, dan persetujuan layanan enterprise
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
          <div className="bg-white p-6 sm:p-8">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-2 mb-6 justify-center">
              <div className="flex flex-col items-center gap-3"><SimtaraBrand className="w-[210px]" /><TelkomBrand /></div>
            </div>

            <h2 className="text-2xl font-bold text-slate-800 mb-1">Masuk ke Sistem</h2>
            <p className="text-slate-500 text-sm mb-6">SIMTARA · Telkom Witel Sulbagsel</p>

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
                style={{ background: loading ? '#999' : '#e21e26' }}
              >
                {loading ? 'Memverifikasi...' : 'Masuk ke Sistem'}
              </button>
            </form>

            {/* Quick login buttons */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs text-slate-400 mb-3 text-center">Demo — Login Cepat</p>
              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => fillDemo('sales')}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium">
                  Sales
                </button>
                <button onClick={() => fillDemo('legal')}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium">
                  Legal
                </button>
                <button onClick={() => fillDemo('admin')}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium">
                  Admin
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
