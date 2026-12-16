import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING } from './MotionPrimitives';
import {
  Disc3,
  FolderHeart,
  Grid2x2,
  LogIn,
  LogOut,
  ReceiptText,
  Shield,
  ShoppingBag,
  UserCheck,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import type { BackendHealth, DemoUser } from '../../types/preset';

interface NavbarProps {
  activeHash: string;
  cartCount: number;
  ownedCount: number;
  user: DemoUser | null;
  health: BackendHealth | null;
  healthChecked?: boolean;
  onNavigate: (hash: string) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeHash,
  cartCount,
  ownedCount,
  user,
  health,
  healthChecked = true,
  onNavigate,
  onOpenAuth,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { hash: '#studio', label: 'Beranda', icon: Disc3, match: (h: string) => h === '#studio' || h === '' },
    {
      hash: '#katalog',
      label: 'Katalog',
      icon: Grid2x2,
      match: (h: string) => h.startsWith('#katalog') || (h.startsWith('#video/') && !h.endsWith('/editor')),
    },
    {
      hash: '#template-saya',
      label: 'Template Saya',
      icon: FolderHeart,
      badge: ownedCount > 0 ? ownedCount : undefined,
      match: (h: string) => h.startsWith('#template-saya') || h.startsWith('#edit/'),
    },
    {
      hash: '#pesanan',
      label: 'Pesanan',
      icon: ReceiptText,
      match: (h: string) => h.startsWith('#pesanan'),
    },
  ];

  const apiOnline = Boolean(health?.ok);

  return (
    <header className="sticky top-0 z-40 border-b border-[#bcbcB2] bg-[#E8E8E3]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand Hardware Plate */}
        <button
          type="button"
          onClick={() => onNavigate('#studio')}
          className="group flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#121316] bg-[#18191B] text-[#F4F4F0] shadow-[0_2px_0_#9b9b92] transition-transform group-active:translate-y-0.5">
            <span className="h-3 w-3 rounded-sm bg-[#FF4D00]" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight text-[#18191B]">
                {BRAND_CONFIG.name}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded border border-[#bcbcB2] bg-[#F4F4F0] px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#585A60]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiOnline
                      ? 'bg-[#00A859] led-pulse'
                      : !healthChecked
                        ? 'bg-[#2E6BE6] animate-pulse'
                        : 'bg-[#D99B16]'
                  }`}
                />
                {apiOnline ? 'API LIVE' : !healthChecked ? 'SYNC...' : 'OFFLINE'}
              </span>
            </div>
            <p className="hidden md:block font-mono-tech text-[10px] tracking-wider text-[#7E8087]">
              {health?.remotionAvailable ? 'REMOTION + SQLITE WORKSTATION' : 'MOTION PRESET WORKSTATION'}
            </p>
          </div>
        </button>

        {/* Center Tactile Switch Tabs */}
        <nav className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[#C6C6BE] bg-[#DCDCD4] p-1 shadow-[inset_0_2px_4px_rgba(24,25,27,0.08)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(activeHash);
            return (
              <button
                key={item.hash}
                type="button"
                onClick={() => onNavigate(item.hash)}
                className={`relative flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#18191B]' : 'text-[#585A60] hover:text-[#18191B]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={HARDWARE_SPRING}
                    className="absolute inset-0 rounded-lg bg-[#F4F4F0] border border-[#b4b4ab] shadow-[0_2px_0_#aeaea4]"
                  />
                )}
                <Icon className={`relative z-10 h-3.5 w-3.5 ${active ? 'text-[#FF4D00]' : 'text-[#7E8087]'}`} />
                <span className="relative z-10">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="relative z-10 ml-0.5 rounded bg-[#18191B] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#C9D6C5]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Actions: Admin, Cart & Account */}
        <div className="flex items-center gap-2">
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('#admin')}
              className={`keycap px-3 py-2 text-xs font-bold ${
                activeHash.startsWith('#admin') ? 'ring-2 ring-[#FF4D00]' : ''
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('#keranjang')}
            className={`keycap px-3 py-2 text-xs font-semibold ${
              activeHash.startsWith('#keranjang') ? 'ring-2 ring-[#FF4D00]' : ''
            }`}
            aria-label="Keranjang"
          >
            <ShoppingBag className="h-4 w-4 text-[#18191B]" />
            <span className="hidden sm:inline">Keranjang</span>
            <motion.span
              key={cartCount}
              initial={{ scale: 1.35 }}
              animate={{ scale: 1 }}
              transition={HARDWARE_SPRING}
              className={`rounded px-1.5 py-0.5 font-mono-tech text-[11px] font-bold ${
                cartCount > 0 ? 'bg-[#FF4D00] text-white' : 'bg-[#DCDCD4] text-[#585A60]'
              }`}
            >
              {cartCount}
            </motion.span>
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="keycap px-2.5 py-1.5 text-xs font-semibold"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-md object-cover border border-[#18191B]"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#18191B] font-mono-tech text-[10px] font-bold text-[#C9D6C5]">
                    {user.avatarInitials}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="module-panel absolute right-0 z-40 mt-2 w-64 p-3 origin-top-right"
                    >
                    <div className="border-b border-[#C6C6BE] pb-2.5 mb-2.5">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-[#00A859]" />
                        <span className="text-xs font-bold text-[#18191B]">{user.name}</span>
                      </div>
                      <p className="mt-0.5 font-mono-tech text-[11px] text-[#585A60] truncate">
                        {user.email}
                      </p>
                      <span className="mt-1.5 inline-block rounded bg-[#C9D6C5] border border-[#262A24] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[#19241B]">
                        {user.role === 'admin' ? 'ADMIN STUDIO' : 'AKUN TERVERIFIKASI'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate('#template-saya');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#18191B] hover:bg-[#DCDCD4] cursor-pointer"
                      >
                        <span>Template Saya</span>
                        <span className="font-mono-tech text-[11px] text-[#585A60]">{ownedCount}</span>
                      </button>

                      {user.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('#admin');
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#18191B] hover:bg-[#DCDCD4] cursor-pointer"
                        >
                          <Shield className="h-3.5 w-3.5 text-[#FF4D00]" />
                          <span>Console Admin</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenAuth();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#585A60] hover:bg-[#DCDCD4] hover:text-[#18191B] cursor-pointer"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        <span>Ganti Akun</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#FF4D00] hover:bg-[#FF4D00]/10 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Keluar Akun</span>
                      </button>
                    </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="keycap-dark px-3.5 py-2 text-xs font-semibold"
            >
              <LogIn className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span>Masuk</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <div className="grid grid-cols-4 gap-1 border-t border-[#C6C6BE] bg-[#DCDCD4]/80 px-2.5 py-1.5 lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.match(activeHash);
          const mobileLabel = item.hash === '#template-saya' ? 'Koleksi' : item.label;
          return (
            <button
              key={item.hash}
              type="button"
              onClick={() => onNavigate(item.hash)}
              className={`relative flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                active ? 'text-[#18191B]' : 'text-[#585A60]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={HARDWARE_SPRING}
                  className="absolute inset-0 rounded-lg bg-[#F4F4F0] border border-[#b4b4ab] shadow-[0_1px_0_#aeaea4]"
                />
              )}
              <Icon className={`relative z-10 h-3.5 w-3.5 shrink-0 ${active ? 'text-[#FF4D00]' : 'text-[#7E8087]'}`} />
              <span className="relative z-10 truncate hidden sm:inline">{item.label}</span>
              <span className="relative z-10 truncate sm:hidden">{mobileLabel}</span>
              {item.badge !== undefined && (
                <span className="relative z-10 rounded bg-[#18191B] px-1 py-0.5 font-mono-tech text-[9px] text-[#C9D6C5]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};
