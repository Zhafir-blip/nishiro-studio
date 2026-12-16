import { BRAND_CONFIG } from '../config/brand';
import { getOfferBySlug } from '../data/catalog';
import { getSchemaBySlug } from '../data/schemas';
import type {
  DemoUser,
  EditorConfigState,
  OwnedOrder,
  RenderJobRecord,
  StudioStoreState,
  TransactionRecord,
} from '../types/preset';

const STORAGE_KEY = 'nishiro_state_v1';

const DEFAULT_DEMO_USER: DemoUser = {
  id: 'usr_demo_01',
  name: 'Kreator Demo',
  email: 'kreator@nishiro.studio',
  role: 'user',
  avatarInitials: 'KD',
};

function cloneConfig(config: EditorConfigState): EditorConfigState {
  return {
    ...config,
    media: { ...config.media },
    crops: { ...config.crops },
    stickerMasks: { ...config.stickerMasks },
    texts: { ...config.texts },
    colors: { ...config.colors },
  };
}

export function createInitialStoreState(): StudioStoreState {
  const tehSchema = getSchemaBySlug('teh-hijau-edit');
  const nowIso = new Date().toISOString();

  const initialOrders: OwnedOrder[] = tehSchema
    ? [
        {
          orderId: 'ORD-DEMO-01',
          slug: 'teh-hijau-edit',
          remainingQuota: 3,
          totalQuota: 3,
          purchasedAt: nowIso,
          updatedAt: nowIso,
          config: cloneConfig(tehSchema.defaults),
          renderHistory: [],
        },
      ]
    : [];

  const initialTransactions: TransactionRecord[] = [
    {
      id: 'tx_demo_01',
      code: 'NS-202612-001',
      type: 'preset',
      items: [{ slug: 'teh-hijau-edit', name: 'Teh Hijau Lyric Edit', price: 15000 }],
      subtotal: 15000,
      discount: 0,
      uniqueCode: 142,
      totalPaid: 15142,
      status: 'LUNAS',
      createdAt: nowIso,
    },
  ];

  return {
    user: DEFAULT_DEMO_USER,
    cart: ['her-minimalist-sky'],
    ownedOrders: initialOrders,
    transactions: initialTransactions,
  };
}

export function loadStoreState(): StudioStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialStoreState();
      saveStoreState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as StudioStoreState;
    if (!parsed || !Array.isArray(parsed.ownedOrders) || !Array.isArray(parsed.cart)) {
      return createInitialStoreState();
    }
    return parsed;
  } catch {
    return createInitialStoreState();
  }
}

export function saveStoreState(state: StudioStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors if large dataURLs are used in demo mode
  }
}

export function resetAllDemoData(): StudioStoreState {
  const fresh = createInitialStoreState();
  saveStoreState(fresh);
  return fresh;
}

export function createDefaultConfigForSlug(slug: string): EditorConfigState {
  const schema = getSchemaBySlug(slug);
  if (schema) return cloneConfig(schema.defaults);
  return {
    media: {},
    crops: {},
    stickerMasks: {},
    texts: {},
    colors: {},
    audioUrl: '',
    audioFileName: 'Default Audio',
    audioStartSec: 0,
    renderPresetId: '1080p60',
    selectedAspect: '9:16',
    stickerMode: 'diecut',
    stickerFraming: 'upper',
    calendarDay: 12,
  };
}

export function unlockPresetsInState(
  state: StudioStoreState,
  slugs: string[],
  discount: number,
  uniqueCode: number
): StudioStoreState {
  const nowIso = new Date().toISOString();
  const nextOrders = [...state.ownedOrders];
  const txItems: { slug: string; name: string; price: number }[] = [];
  let subtotal = 0;

  slugs.forEach((slug, index) => {
    const offer = getOfferBySlug(slug);
    if (!offer || offer.comingSoon) return;
    subtotal += offer.price;
    txItems.push({ slug: offer.slug, name: offer.name, price: offer.price });

    const existingIdx = nextOrders.findIndex((o) => o.slug === slug);
    if (existingIdx >= 0) {
      const existing = nextOrders[existingIdx];
      nextOrders[existingIdx] = {
        ...existing,
        remainingQuota: existing.remainingQuota + offer.defaultQuota,
        totalQuota: existing.totalQuota + offer.defaultQuota,
        updatedAt: nowIso,
      };
    } else {
      const orderNum = String(nextOrders.length + 1 + index).padStart(2, '0');
      nextOrders.unshift({
        orderId: `ORD-${Date.now().toString().slice(-4)}-${orderNum}`,
        slug,
        remainingQuota: offer.defaultQuota,
        totalQuota: offer.defaultQuota,
        purchasedAt: nowIso,
        updatedAt: nowIso,
        config: createDefaultConfigForSlug(slug),
        renderHistory: [],
      });
    }
  });

  const tx: TransactionRecord = {
    id: `tx_${Date.now()}`,
    code: `NS-${Date.now().toString().slice(-6)}`,
    type: 'preset',
    items: txItems,
    subtotal,
    discount,
    uniqueCode,
    totalPaid: Math.max(0, subtotal - discount) + uniqueCode,
    status: 'LUNAS',
    createdAt: nowIso,
  };

  return {
    ...state,
    cart: state.cart.filter((s) => !slugs.includes(s)),
    ownedOrders: nextOrders,
    transactions: [tx, ...state.transactions],
  };
}

export function addQuotaTopUpInState(
  state: StudioStoreState,
  orderId: string,
  uniqueCode: number
): StudioStoreState {
  const nowIso = new Date().toISOString();
  const target = state.ownedOrders.find((o) => o.orderId === orderId);
  const offer = target ? getOfferBySlug(target.slug) : undefined;

  const nextOrders = state.ownedOrders.map((order) =>
    order.orderId === orderId
      ? {
          ...order,
          remainingQuota: order.remainingQuota + BRAND_CONFIG.topUpQuotaAmount,
          totalQuota: order.totalQuota + BRAND_CONFIG.topUpQuotaAmount,
          updatedAt: nowIso,
        }
      : order
  );

  const tx: TransactionRecord = {
    id: `tx_quota_${Date.now()}`,
    code: `NS-QT-${Date.now().toString().slice(-5)}`,
    type: 'quota',
    items: [
      {
        slug: target?.slug ?? 'quota',
        name: `+${BRAND_CONFIG.topUpQuotaAmount} Kuota Render (${offer?.name ?? orderId})`,
        price: BRAND_CONFIG.topUpQuotaPrice,
      },
    ],
    subtotal: BRAND_CONFIG.topUpQuotaPrice,
    discount: 0,
    uniqueCode,
    totalPaid: BRAND_CONFIG.topUpQuotaPrice + uniqueCode,
    status: 'LUNAS',
    createdAt: nowIso,
  };

  return {
    ...state,
    ownedOrders: nextOrders,
    transactions: [tx, ...state.transactions],
  };
}

export function saveOrderConfigInState(
  state: StudioStoreState,
  orderId: string,
  config: EditorConfigState
): StudioStoreState {
  const nowIso = new Date().toISOString();
  return {
    ...state,
    ownedOrders: state.ownedOrders.map((o) =>
      o.orderId === orderId ? { ...o, config: cloneConfig(config), updatedAt: nowIso } : o
    ),
  };
}

export function recordCompletedRenderInState(
  state: StudioStoreState,
  orderId: string,
  job: RenderJobRecord
): StudioStoreState {
  const nowIso = new Date().toISOString();
  return {
    ...state,
    ownedOrders: state.ownedOrders.map((o) => {
      if (o.orderId !== orderId) return o;
      return {
        ...o,
        remainingQuota: Math.max(0, o.remainingQuota - 1),
        updatedAt: nowIso,
        renderHistory: [job, ...o.renderHistory].slice(0, 10),
      };
    }),
  };
}

export function signInDemoUser(name?: string, email?: string): DemoUser {
  const trimmedName = (name ?? '').trim() || DEFAULT_DEMO_USER.name;
  const trimmedEmail = (email ?? '').trim() || DEFAULT_DEMO_USER.email;
  const initials = trimmedName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'KD';

  return {
    id: 'usr_demo_01',
    name: trimmedName,
    email: trimmedEmail,
    role: 'user',
    avatarInitials: initials,
  };
}
