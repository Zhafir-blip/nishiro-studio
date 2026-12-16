import type { StoreSettings } from '../config/brand';
import type {
  BackendHealth,
  DemoUser,
  EditorConfigState,
  OwnedOrder,
  RenderJobRecord,
  TemplateOffer,
  TransactionRecord,
} from '../types/preset';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export type SoldBreakdownMap = Record<string, { base: number; real: number; total: number }>;

export interface AdminOverviewResponse {
  kpis: {
    totalRevenue: number;
    paidTransactions: number;
    totalUsers: number;
    totalOwnedOrders: number;
    completedRenders: number;
  };
  health: BackendHealth;
  transactions: (TransactionRecord & { userName: string; userEmail: string })[];
  ownedOrders: (OwnedOrder & { userName: string; userEmail: string })[];
  renderJobs: (RenderJobRecord & { userEmail: string })[];
}

export const api = {
  health: () => requestJson<BackendHealth>('/api/health'),
  settings: () => requestJson<{ settings: StoreSettings }>('/api/settings'),

  catalog: {
    list: () =>
      requestJson<{ presets: TemplateOffer[]; storageMode: 'supabase' | 'local' }>('/api/catalog'),
  },

  auth: {
    me: () => requestJson<{ user: DemoUser | null }>('/api/auth/me'),
    providers: () =>
      requestJson<{
        googleClientId: string | null;
        googleEnabled: boolean;
        allowDemoLogin: boolean;
      }>('/api/auth/providers'),
    google: (credential: string) =>
      requestJson<{ user: DemoUser }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      }),
    login: (email: string, password: string) =>
      requestJson<{ user: DemoUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (name: string, email: string, password: string) =>
      requestJson<{ user: DemoUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      }),
    demo: (account: 'user' | 'admin') =>
      requestJson<{ user: DemoUser }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ account }),
      }),
    logout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  },

  payments: {
    stats: () =>
      requestJson<{ soldCounts: Record<string, number>; breakdown?: SoldBreakdownMap }>(
        '/api/payments/stats'
      ),
    orders: () =>
      requestJson<{ ownedOrders: OwnedOrder[]; transactions: TransactionRecord[] }>(
        '/api/payments/orders'
      ),
    createQris: (body: {
      type: 'preset' | 'quota';
      slugs?: string[];
      promoCode?: string;
      orderId?: string;
    }) =>
      requestJson<{
        transaction: TransactionRecord;
        qrImageUrl: string | null;
        merchantName?: string | null;
        nmid?: string | null;
        allowSandboxConfirm?: boolean;
      }>('/api/payments/qris', { method: 'POST', body: JSON.stringify(body) }),
    getQrisStatus: (txId: string) =>
      requestJson<{
        transaction: TransactionRecord;
        merchantName?: string | null;
        nmid?: string | null;
        allowSandboxConfirm?: boolean;
      }>(`/api/payments/qris/${txId}`),
    claimRrn: (txId: string, rrn: string) =>
      requestJson<{ transaction: TransactionRecord }>(`/api/payments/qris/${txId}/claim-rrn`, {
        method: 'POST',
        body: JSON.stringify({ rrn }),
      }),
    confirmSandbox: (txId: string) =>
      requestJson<{ transaction: TransactionRecord }>(
        `/api/payments/qris/${txId}/confirm-sandbox`,
        { method: 'POST' }
      ),
  },

  cloud: {
    saveConfig: (orderId: string, config: EditorConfigState) =>
      requestJson<{ order: OwnedOrder }>('/api/cloud/save-config', {
        method: 'POST',
        body: JSON.stringify({ orderId, config }),
      }),
    uploadPhoto: (orderId: string, slotKey: string, file: File) => {
      const fd = new FormData();
      fd.append('orderId', orderId);
      fd.append('slotKey', slotKey);
      fd.append('file', file);
      return requestJson<{ url: string; slotKey: string }>('/api/cloud/upload-photo', {
        method: 'POST',
        body: fd,
      });
    },
    saveStickerMask: (orderId: string, slotKey: string, dataUrl: string) =>
      requestJson<{ url: string; slotKey: string }>('/api/cloud/save-sticker-mask', {
        method: 'POST',
        body: JSON.stringify({ orderId, slotKey, dataUrl }),
      }),
    uploadAudio: (orderId: string, file: File) => {
      const fd = new FormData();
      fd.append('orderId', orderId);
      fd.append('file', file);
      return requestJson<{ url: string; fileName: string }>('/api/cloud/upload-audio', {
        method: 'POST',
        body: fd,
      });
    },
    previewStill: (orderId: string, slug: string, timeSec: number, config: EditorConfigState) =>
      requestJson<{ url: string; frame: number; engine: 'remotion' | 'client-live' }>(
        '/api/cloud/preview-still',
        {
          method: 'POST',
          body: JSON.stringify({ orderId, slug, timeSec, config }),
        }
      ),
    startRender: (orderId: string, slug: string, config: EditorConfigState, testClip: boolean) =>
      requestJson<{ job: RenderJobRecord }>('/api/cloud/render', {
        method: 'POST',
        body: JSON.stringify({ orderId, slug, config, testClip }),
      }),
    getJob: (jobId: string) => requestJson<{ job: RenderJobRecord }>(`/api/cloud/jobs/${jobId}`),
    cancelJob: (jobId: string) =>
      requestJson<{ job: RenderJobRecord }>(`/api/cloud/jobs/${jobId}/cancel`, {
        method: 'POST',
      }),
  },

  admin: {
    overview: () => requestJson<AdminOverviewResponse>('/api/admin/overview'),
    approveTx: (txId: string) =>
      requestJson<{ transaction: TransactionRecord }>(`/api/admin/transactions/${txId}/approve`, {
        method: 'POST',
      }),
    deleteTx: (txId: string) =>
      requestJson<{ ok: boolean }>(`/api/admin/transactions/${encodeURIComponent(txId)}`, {
        method: 'DELETE',
      }),
    grantQuota: (orderId: string, amount = 5) =>
      requestJson<{ order: OwnedOrder }>(`/api/admin/orders/${orderId}/grant-quota`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
      }),
    deleteOrder: (orderId: string) =>
      requestJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
      }),
    getSettings: () => requestJson<{ settings: StoreSettings }>('/api/admin/settings'),
    saveSettings: (settings: Partial<StoreSettings>) =>
      requestJson<{ settings: StoreSettings }>('/api/admin/settings', {
        method: 'POST',
        body: JSON.stringify(settings),
      }),
    prebuildBundle: (force = false) =>
      requestJson<{ ok: boolean; bundleReady: boolean }>('/api/admin/remotion/prebuild-bundle', {
        method: 'POST',
        body: JSON.stringify({ force }),
      }),
    presets: () =>
      requestJson<{
        presets: TemplateOffer[];
        soldCounts?: Record<string, number>;
        soldBreakdown?: SoldBreakdownMap;
        storageMode: 'supabase' | 'local';
      }>('/api/admin/presets'),
    savePreset: (preset: Partial<TemplateOffer> & { name: string; price: number }) =>
      requestJson<{
        preset: TemplateOffer;
        presets: TemplateOffer[];
        soldCounts?: Record<string, number>;
        soldBreakdown?: SoldBreakdownMap;
      }>('/api/admin/presets', {
        method: 'POST',
        body: JSON.stringify(preset),
      }),
    deletePreset: (slug: string) =>
      requestJson<{
        ok: boolean;
        presets: TemplateOffer[];
        soldCounts?: Record<string, number>;
        soldBreakdown?: SoldBreakdownMap;
      }>(`/api/admin/presets/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
    restoreDefaultPresets: () =>
      requestJson<{
        ok: boolean;
        presets: TemplateOffer[];
        soldCounts?: Record<string, number>;
        soldBreakdown?: SoldBreakdownMap;
      }>('/api/admin/presets/restore-defaults', { method: 'POST' }),
    testUnlock: (slug: string) =>
      requestJson<{ order: OwnedOrder }>('/api/admin/test-unlock', {
        method: 'POST',
        body: JSON.stringify({ slug }),
      }),
    uploadPresetMedia: async (file: File): Promise<{ url: string; storage: 'supabase' | 'local' }> => {
      const signed = await requestJson<{
        mode: 'supabase_signed' | 'proxy';
        signedUrl?: string;
        publicUrl?: string;
      }>('/api/admin/presets/signed-upload', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type || 'application/octet-stream',
        }),
      });

      if (signed.mode === 'supabase_signed' && signed.signedUrl && signed.publicUrl) {
        const putRes = await fetch(signed.signedUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
            'x-upsert': 'true',
          },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Upload media ke cloud gagal (${putRes.status})`);
        }
        return { url: signed.publicUrl, storage: 'supabase' };
      }

      const fd = new FormData();
      fd.append('file', file);
      return requestJson<{ url: string; storage: 'supabase' | 'local' }>(
        '/api/admin/presets/upload',
        { method: 'POST', body: fd }
      );
    },
  },
};
