import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { HARDWARE_SPRING } from './components/ui/MotionPrimitives';
import { applyStoreSettings, BRAND_CONFIG } from './config/brand';
import { getOfferBySlug, TEMPLATE_CATALOG } from './data/catalog';
import { api } from './services/api';
import { Navbar } from './components/ui/Navbar';
import { Footer } from './components/ui/Footer';
import { AuthModal } from './components/ui/AuthModal';
import { QrisModal, type QrisCheckoutRequest } from './components/ui/QrisModal';
import { LandingView } from './views/LandingView';
import { CatalogView } from './views/CatalogView';
import { PresetDetailView } from './views/PresetDetailView';
import { StudioEditorView } from './views/StudioEditorView';
import { CartView } from './views/CartView';
import { LibraryView } from './views/LibraryView';
import { OrdersView } from './views/OrdersView';
import { AdminView } from './views/AdminView';
import type {
  BackendHealth,
  DemoUser,
  OwnedOrder,
  TemplateOffer,
  TransactionRecord,
} from './types/preset';

const CART_STORAGE_KEY = 'nishiro_cart_v1';

function normalizeHash(raw: string): string {
  const h = raw.trim();
  if (!h || h === '#' || h === '#/') return '#studio';
  return h.startsWith('#') ? h : `#${h}`;
}

function loadCart(): string[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as string[]).filter((slug) => typeof slug === 'string' && slug.trim().length > 0);
  } catch {
    return [];
  }
}

export function App() {
  const [hash, setHash] = useState<string>(() => normalizeHash(window.location.hash));
  const [user, setUser] = useState<DemoUser | null>(null);
  const [cart, setCart] = useState<string[]>(() => loadCart());
  const [ownedOrders, setOwnedOrders] = useState<OwnedOrder[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [soldCounts, setSoldCounts] = useState<Record<string, number>>({});
  const [catalog, setCatalog] = useState<TemplateOffer[]>(TEMPLATE_CATALOG);
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [, setSettingsVersion] = useState(0);

  const [authOpen, setAuthOpen] = useState(false);
  const [qrisRequest, setQrisRequest] = useState<QrisCheckoutRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setHash(normalizeHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const refreshStatsAndHealth = useCallback(async () => {
    try {
      const [h, st, cat, cfg] = await Promise.all([
        api.health(),
        api.payments.stats(),
        api.catalog.list().catch(() => null),
        api.settings().catch(() => null),
      ]);
      setHealth(h);
      setSoldCounts(st.soldCounts);
      if (cfg?.settings) {
        applyStoreSettings(cfg.settings);
        setSettingsVersion((v) => v + 1);
      }
      if (cat && Array.isArray(cat.presets)) {
        setCatalog(cat.presets);
        const activeSlugs = new Set(
          cat.presets.filter((p) => !p.comingSoon).map((p) => p.slug)
        );
        setCart((prev) => prev.filter((slug) => activeSlugs.has(slug)));
      }
    } catch {
      setHealth(null);
    }
  }, []);

  const refreshUserOrders = useCallback(async () => {
    try {
      const res = await api.payments.orders();
      setOwnedOrders(res.ownedOrders);
      setTransactions(res.transactions);
    } catch {
      setOwnedOrders([]);
      setTransactions([]);
    }
  }, []);

  // Initial hydration from backend + real-time sold count polling
  useEffect(() => {
    void refreshStatsAndHealth();
    api.auth
      .me()
      .then((res) => {
        setUser(res.user);
        if (res.user) {
          void refreshUserOrders();
        }
      })
      .catch(() => {});

    const pollStats = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        api.payments
          .stats()
          .then((st) => setSoldCounts(st.soldCounts))
          .catch(() => {});
      }
    }, 25000);

    return () => window.clearInterval(pollStats);
  }, [refreshStatsAndHealth, refreshUserOrders]);

  // Refresh real-time sold counts when browsing storefront views
  useEffect(() => {
    if (hash === '#studio' || hash.startsWith('#katalog') || hash.startsWith('#video/')) {
      api.payments
        .stats()
        .then((st) => setSoldCounts(st.soldCounts))
        .catch(() => {});
    }
  }, [hash]);

  const navigate = (nextHash: string) => {
    const target = normalizeHash(nextHash);
    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      setHash(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const findOffer = (slug: string) =>
    catalog.find((o) => o.slug === slug) ?? getOfferBySlug(slug);

  const handleAddToCart = (slug: string) => {
    const offer = findOffer(slug);
    if (!offer || offer.comingSoon) return;
    if (ownedOrders.some((o) => o.slug === slug)) {
      showToast(`${offer.name} sudah ada di Template Saya`);
      return;
    }
    setCart((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
    showToast(`${offer.name} ditambahkan ke keranjang`);
  };

  const handleRemoveFromCart = (slug: string) => {
    setCart((prev) => prev.filter((s) => s !== slug));
  };

  const openPresetQrisCheckout = (slugs: string[], discount = 0) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const items = slugs
      .map((s) => findOffer(s))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));
    if (items.length === 0) return;

    setQrisRequest({
      title:
        items.length === 1
          ? `Pembelian Preset: ${items[0].name}`
          : `Checkout ${items.length} Preset Motion Graphics`,
      type: 'preset',
      slugs,
      promoCode: discount > 0 ? BRAND_CONFIG.promoCode : '',
      onSettled: () => {
        setCart((prev) => prev.filter((s) => !slugs.includes(s)));
        void refreshUserOrders();
        void refreshStatsAndHealth();
        showToast('Pembayaran lunas! Preset aktif di Template Saya.');
        navigate('#template-saya');
      },
    });
  };

  const openQuotaTopUp = (orderId: string) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setQrisRequest({
      title: `Top-Up +${BRAND_CONFIG.topUpQuotaAmount} Kuota Render`,
      type: 'quota',
      orderId,
      onSettled: () => {
        void refreshUserOrders();
        showToast(`+${BRAND_CONFIG.topUpQuotaAmount} kuota render berhasil ditambahkan!`);
      },
    });
  };

  const handleOrderUpdated = useCallback((updatedOrder: OwnedOrder) => {
    setOwnedOrders((prev) =>
      prev.map((o) => (o.orderId === updatedOrder.orderId ? updatedOrder : o))
    );
  }, []);

  const renderView = () => {
    if (hash.startsWith('#admin')) {
      return (
        <AdminView
          onShowToast={showToast}
          onRefreshGlobal={() => {
            void refreshStatsAndHealth();
            if (user) void refreshUserOrders();
          }}
          onCatalogUpdated={(nextCatalog) => setCatalog(nextCatalog)}
        />
      );
    }

    if (hash.startsWith('#katalog')) {
      return (
        <CatalogView
          catalog={catalog}
          cart={cart}
          ownedOrders={ownedOrders}
          soldCounts={soldCounts}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
        />
      );
    }

    if (hash.startsWith('#keranjang')) {
      return (
        <CartView
          catalog={catalog}
          cart={cart}
          user={user}
          onNavigate={navigate}
          onRemoveFromCart={handleRemoveFromCart}
          onCheckout={openPresetQrisCheckout}
          onOpenAuth={() => setAuthOpen(true)}
        />
      );
    }

    if (hash.startsWith('#template-saya')) {
      return (
        <LibraryView
          catalog={catalog}
          user={user}
          ownedOrders={ownedOrders}
          onNavigate={navigate}
          onOpenAuth={() => setAuthOpen(true)}
          onTopUpQuota={openQuotaTopUp}
        />
      );
    }

    if (hash.startsWith('#pesanan')) {
      return <OrdersView transactions={transactions} onNavigate={navigate} />;
    }

    const editMatch = hash.match(/^#edit\/([^/]+)\/([^/]+)$/);
    if (editMatch) {
      const [, orderId, slug] = editMatch;
      const owned = ownedOrders.find((o) => o.orderId === orderId && o.slug === slug);
      return (
        <StudioEditorView
          catalog={catalog}
          slug={slug}
          order={owned}
          isAdmin={user?.role === 'admin'}
          onNavigate={navigate}
          onBuyNow={(s) => openPresetQrisCheckout([s])}
          onTopUpQuota={openQuotaTopUp}
          onOrderUpdated={handleOrderUpdated}
          onRefreshOrders={refreshUserOrders}
          onShowToast={showToast}
        />
      );
    }

    const editorPreviewMatch = hash.match(/^#video\/([^/]+)\/editor$/);
    if (editorPreviewMatch) {
      const slug = editorPreviewMatch[1];
      const owned = ownedOrders.find((o) => o.slug === slug);
      return (
        <StudioEditorView
          catalog={catalog}
          slug={slug}
          order={owned}
          isAdmin={user?.role === 'admin'}
          onNavigate={navigate}
          onBuyNow={(s) => openPresetQrisCheckout([s])}
          onTopUpQuota={openQuotaTopUp}
          onOrderUpdated={handleOrderUpdated}
          onRefreshOrders={refreshUserOrders}
          onShowToast={showToast}
        />
      );
    }

    const detailMatch = hash.match(/^#video\/([^/]+)$/);
    if (detailMatch) {
      return (
        <PresetDetailView
          catalog={catalog}
          slug={detailMatch[1]}
          cart={cart}
          ownedOrders={ownedOrders}
          soldCounts={soldCounts}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
          onBuyNow={(s) => openPresetQrisCheckout([s])}
        />
      );
    }

    return <LandingView catalog={catalog} soldCounts={soldCounts} onNavigate={navigate} />;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col">
        <Navbar
          activeHash={hash}
          cartCount={cart.length}
          ownedCount={ownedOrders.length}
          user={user}
          health={health}
          onNavigate={navigate}
          onOpenAuth={() => setAuthOpen(true)}
          onLogout={() => {
            void api.auth.logout().then(() => {
              setUser(null);
              setOwnedOrders([]);
              setTransactions([]);
              showToast('Kamu keluar dari akun');
            });
          }}
        />

        <main className="flex-1 overflow-x-clip">
          <AnimatePresence mode="wait">
            <motion.div
              key={hash}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={navigate} />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={(loggedInUser) => {
            setUser(loggedInUser);
            void refreshUserOrders();
            showToast(`Masuk sebagai ${loggedInUser.name}`);
          }}
        />

        <QrisModal request={qrisRequest} onClose={() => setQrisRequest(null)} />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={HARDWARE_SPRING}
              className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#262A24] bg-[#18191B] px-4 py-3 text-xs font-semibold text-[#F4F4F0] shadow-xl"
            >
              <CheckCircle2 className="h-4 w-4 text-[#00A859] shrink-0" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default App;
