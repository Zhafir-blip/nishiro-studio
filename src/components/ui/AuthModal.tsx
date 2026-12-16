import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING } from './MotionPrimitives';
import { LogIn, Shield, UserPlus, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { api } from '../../services/api';
import type { DemoUser } from '../../types/preset';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: DemoUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.auth.login(email, password)
          : await api.auth.register(name, email, password);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (account: 'user' | 'admin') => {
    setError('');
    setLoading(true);
    try {
      const res = await api.auth.demo(account);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk akun demo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={HARDWARE_SPRING}
            className="module-panel w-full max-w-md overflow-hidden"
          >
        <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#DCDCD4] px-5 py-3">
          <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#18191B]">
            <span className="h-2 w-2 rounded-full bg-[#00A859]" />
            <span>AUTH MODULE // {BRAND_CONFIG.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#585A60] hover:bg-[#C6C6BE] hover:text-[#18191B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Quick Demo Switchers */}
          <div className="module-well p-3.5 space-y-2.5">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#585A60]">
              AKSES CEPAT (DATABASE SQLITE LOKAL)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('user')}
                className="keycap py-2 text-xs font-bold"
              >
                <LogIn className="h-3.5 w-3.5 text-[#00A859]" />
                <span>Demo Kreator</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('admin')}
                className="keycap-dark py-2 text-xs font-bold"
              >
                <Shield className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span>Demo Admin</span>
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#C6C6BE] bg-[#DCDCD4] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                mode === 'login' ? 'bg-[#F4F4F0] text-[#18191B] shadow' : 'text-[#585A60]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                mode === 'register' ? 'bg-[#F4F4F0] text-[#18191B] shadow' : 'text-[#585A60]'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div>
                <label className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#585A60] mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Contoh: Raka Pratama"
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-sm text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#585A60] mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="email@domain.com"
                className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-sm text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#585A60] mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-sm text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-[#FF4D00]/40 bg-[#FF4D00]/10 px-3 py-2 text-xs font-semibold text-[#AD3200]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="keycap-primary w-full py-2.5 text-xs font-bold"
            >
              {mode === 'login' ? <LogIn className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
              <span>{loading ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun'}</span>
            </button>
          </form>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
