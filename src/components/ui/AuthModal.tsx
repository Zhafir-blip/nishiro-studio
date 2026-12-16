import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING } from './MotionPrimitives';
import { LogIn, Shield, UserPlus, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { api } from '../../services/api';
import type { DemoUser } from '../../types/preset';

interface AuthProvidersState {
  googleClientId: string | null;
  googleEnabled: boolean;
  allowDemoLogin: boolean;
}

interface GoogleAccountsId {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    ux_mode?: 'popup' | 'redirect';
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      logo_alignment?: 'left' | 'center';
      width?: number | string;
      locale?: string;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

let gisLoadPromise: Promise<GoogleAccountsId> | null = null;

function loadGoogleIdentityScript(): Promise<GoogleAccountsId> {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<GoogleAccountsId>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-gis="true"]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.google?.accounts?.id) resolve(window.google.accounts.id);
        else reject(new Error('Google Identity script loaded without accounts.id'));
      });
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Google Sign-In')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gis = 'true';
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        reject(new Error('Google Identity API tidak tersedia'));
      }
    };
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Gagal memuat script login Google'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

const GoogleIconSvg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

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
  const [infoMessage, setInfoMessage] = useState('');
  const [providers, setProviders] = useState<AuthProvidersState | null>(null);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const onAuthRef = useRef(onAuthenticated);
  const onCloseRef = useRef(onClose);
  onAuthRef.current = onAuthenticated;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setError('');
      setInfoMessage('');
      return;
    }

    let cancelled = false;
    api.auth
      .providers()
      .then((res) => {
        if (!cancelled) setProviders(res);
      })
      .catch(() => {
        if (!cancelled) {
          setProviders({ googleClientId: null, googleEnabled: false, allowDemoLogin: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !providers?.googleEnabled || !providers.googleClientId) return;
    let cancelled = false;

    loadGoogleIdentityScript()
      .then((gis) => {
        if (cancelled || !googleBtnRef.current) return;
        gis.initialize({
          client_id: providers.googleClientId!,
          callback: async (response) => {
            if (!response.credential) {
              setError('Google tidak mengembalikan token login.');
              return;
            }
            setError('');
            setInfoMessage('');
            setLoading(true);
            try {
              const res = await api.auth.google(response.credential);
              onAuthRef.current(res.user);
              onCloseRef.current();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
            } finally {
              setLoading(false);
            }
          },
        });
        googleBtnRef.current.innerHTML = '';
        gis.renderButton(googleBtnRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: 352,
          locale: 'id',
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat tombol Google Login.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, providers?.googleEnabled, providers?.googleClientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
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
    setInfoMessage('');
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

  const handleUnconfiguredGoogleClick = () => {
    setError('');
    setInfoMessage(
      'Google OAuth siap aktif begitu GOOGLE_CLIENT_ID (Web Client ID dari Google Cloud Console) diisi di Vercel / .env.'
    );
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

            <div className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              {/* Google Sign-In Section */}
              <div className="module-well p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#585A60]">
                    MASUK INSTAN DENGAN GOOGLE
                  </p>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${
                      providers?.googleEnabled
                        ? 'bg-[#00A859]/15 text-[#007E43]'
                        : 'bg-[#DCDCD4] text-[#585A60]'
                    }`}
                  >
                    {providers?.googleEnabled ? 'OAUTH SIAP' : 'SETUP CLIENT ID'}
                  </span>
                </div>

                {providers?.googleEnabled ? (
                  <div className="flex flex-col items-center justify-center min-h-[42px]">
                    <div ref={googleBtnRef} className="flex justify-center w-full overflow-hidden" />
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleUnconfiguredGoogleClick}
                    className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#b4b4ab] bg-white px-4 py-2.5 text-xs font-bold text-[#18191B] shadow-[0_2px_0_#b4b4ab] transition hover:border-[#18191B] active:translate-y-0.5 cursor-pointer"
                  >
                    <GoogleIconSvg />
                    <span>Lanjutkan dengan Google</span>
                  </button>
                )}

                {infoMessage && (
                  <p className="rounded-lg border border-[#2E6BE6]/30 bg-[#2E6BE6]/10 px-3 py-2 text-[11px] font-medium text-[#18191B]">
                    {infoMessage}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="h-px flex-1 bg-[#C6C6BE]" />
                <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                  ATAU EMAIL & DEMO
                </span>
                <div className="h-px flex-1 bg-[#C6C6BE]" />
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
                  {mode === 'login' ? (
                    <LogIn className="h-3.5 w-3.5" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {loading ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun'}
                  </span>
                </button>
              </form>

              {providers?.allowDemoLogin !== false && (
                <div className="module-well p-3 space-y-2">
                  <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#585A60]">
                    AKSES CEPAT DEMO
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
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
