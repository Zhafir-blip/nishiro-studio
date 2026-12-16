import crypto from 'node:crypto';
import { Router } from 'express';
import { BRAND_CONFIG } from '../../src/config/brand';
import { getOfferBySlug, TEMPLATE_CATALOG } from '../../src/data/catalog';
import { getSchemaBySlug, getSchemaOrFallback } from '../../src/data/schemas';
import { ALLOW_SANDBOX_CONFIRM } from '../config';
import {
  db,
  mapOwnedOrderRow,
  mapTransactionRow,
  settleTransactionAndUnlock,
} from '../db';
import { requireAuth } from '../middleware/auth';
import { getCatalogOfferBySlug } from '../services/catalogStore';
import {
  listCloudRenderJobsForOrder,
  listCloudRenderJobsForUser,
} from '../services/cloudRenderStore';
import { notifyNewQrisOrder, notifyRrnClaim } from '../services/notifier';
import {
  createQrisCharge,
  getConfiguredQrisMeta,
  verifyMidtransSignature,
} from '../services/paymentGateway';

export const paymentsRouter = Router();

paymentsRouter.get('/stats', (_req, res) => {
  const counts: Record<string, number> = {};
  for (const item of TEMPLATE_CATALOG) {
    counts[item.slug] = item.soldCount;
  }

  const paidRows = db
    .prepare(`SELECT items_json FROM transactions WHERE status = 'LUNAS' AND type = 'preset'`)
    .all();

  for (const row of paidRows) {
    try {
      const items = JSON.parse(String(row.items_json)) as { slug: string }[];
      for (const item of items) {
        if (typeof counts[item.slug] === 'number') {
          counts[item.slug] += 1;
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  res.json({ soldCounts: counts });
});

paymentsRouter.get('/orders', requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const orderRows = db
    .prepare(`SELECT * FROM owned_orders WHERE user_id = ? ORDER BY updated_at DESC`)
    .all(userId);
  const txRows = db
    .prepare(`SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC`)
    .all(userId);

  const ownedOrders = await Promise.all(
    orderRows.map(async (row) => {
      const mapped = mapOwnedOrderRow(row);
      const cloudJobs = await listCloudRenderJobsForOrder(mapped.orderId);
      if (cloudJobs.length > 0) {
        mapped.renderHistory = cloudJobs;
      }
      return mapped;
    })
  );

  // On cold serverless containers, restore Admin test orders that already have cloud renders in Supabase
  if (req.user!.role === 'admin') {
    const existingIds = new Set(ownedOrders.map((o) => o.orderId));
    const userCloudJobs = await listCloudRenderJobsForUser(userId);
    const missingAdminOrders = new Map<string, typeof userCloudJobs>();
    for (const job of userCloudJobs) {
      if (job.orderId.startsWith('ORD-ADM-') && !existingIds.has(job.orderId)) {
        const list = missingAdminOrders.get(job.orderId) ?? [];
        list.push(job);
        missingAdminOrders.set(job.orderId, list);
      }
    }
    for (const [orderId, jobs] of missingAdminOrders.entries()) {
      const slug = jobs[0].slug;
      const now = jobs[0].createdAt || new Date().toISOString();
      const offer = (await getCatalogOfferBySlug(slug)) ?? getOfferBySlug(slug);
      const schema = offer ? getSchemaOrFallback(offer) : getSchemaBySlug(slug);
      const defaultConfig = schema?.defaults ?? getSchemaBySlug('teh-hijau-edit')!.defaults;
      try {
        db.prepare(
          `INSERT OR IGNORE INTO owned_orders (
            order_id, user_id, slug, remaining_quota, total_quota, config_json, purchased_at, updated_at
          ) VALUES (?, ?, ?, 10, 10, ?, ?, ?)`
        ).run(orderId, userId, slug, JSON.stringify(defaultConfig), now, now);
      } catch {
        // ignore
      }
      ownedOrders.push({
        orderId,
        slug,
        remainingQuota: 10,
        totalQuota: 10,
        purchasedAt: now,
        updatedAt: now,
        config: defaultConfig,
        renderHistory: jobs,
      });
    }
  }

  res.json({
    ownedOrders,
    transactions: txRows.map(mapTransactionRow),
  });
});

paymentsRouter.post('/qris', requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    const type = req.body?.type === 'quota' ? 'quota' : 'preset';
    const promoCode = String(req.body?.promoCode ?? '').trim().toUpperCase();
    const targetOrderId = req.body?.orderId ? String(req.body.orderId) : null;

    let items: { slug: string; name: string; price: number }[] = [];
    let subtotal = 0;
    let discount = 0;

    if (type === 'quota') {
      if (!targetOrderId) {
        res.status(400).json({ error: 'orderId wajib diisi untuk top-up kuota.' });
        return;
      }
      const orderRow = db
        .prepare('SELECT * FROM owned_orders WHERE order_id = ? AND user_id = ?')
        .get(targetOrderId, user.id);
      if (!orderRow) {
        res.status(404).json({ error: 'Order preset tidak ditemukan.' });
        return;
      }
      const offer = getOfferBySlug(String(orderRow.slug));
      subtotal = BRAND_CONFIG.topUpQuotaPrice;
      items = [
        {
          slug: String(orderRow.slug),
          name: `+${BRAND_CONFIG.topUpQuotaAmount} Kuota Render (${offer?.name ?? orderRow.order_id})`,
          price: subtotal,
        },
      ];
    } else {
      const slugs = Array.isArray(req.body?.slugs) ? (req.body.slugs as string[]) : [];
      const uniqueSlugs = Array.from(new Set(slugs)).filter(Boolean);
      for (const slug of uniqueSlugs) {
        const offer = (await getCatalogOfferBySlug(slug)) ?? getOfferBySlug(slug);
        if (offer && !offer.comingSoon) {
          items.push({ slug: offer.slug, name: offer.name, price: offer.price });
          subtotal += offer.price;
        }
      }
      if (items.length === 0) {
        res.status(400).json({ error: 'Tidak ada preset valid yang dipilih.' });
        return;
      }
      if (promoCode === BRAND_CONFIG.promoCode) {
        discount = Math.min(subtotal, BRAND_CONFIG.promoDiscount);
      }
    }

    const uniqueCode = 100 + Math.floor(Math.random() * 800);
    const totalPaid = Math.max(0, subtotal - discount) + uniqueCode;
    const txId = `tx_${crypto.randomBytes(6).toString('hex')}`;
    const txCode = `NS-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const now = new Date().toISOString();

    const charge = await createQrisCharge({
      txCode,
      grossAmount: totalPaid,
      customerEmail: user.email,
      customerName: user.name,
      items,
    });

    db.prepare(
      `INSERT INTO transactions (
        id, code, user_id, type, target_order_id, items_json,
        subtotal, discount, unique_code, total_paid, status,
        provider, provider_ref, qr_string, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`
    ).run(
      txId,
      txCode,
      user.id,
      type,
      targetOrderId,
      JSON.stringify(items),
      subtotal,
      discount,
      uniqueCode,
      totalPaid,
      charge.provider,
      charge.providerRef,
      charge.qrString,
      now
    );

    const txRow = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId)!;
    const mapped = mapTransactionRow(txRow);

    void notifyNewQrisOrder({
      txCode,
      customerEmail: user.email,
      customerName: user.name,
      totalPaid,
      itemsSummary: items.map((i) => i.name).join(', '),
      merchantName: charge.merchantName || 'NISHIRO_STORE',
    });

    res.json({
      transaction: mapped,
      qrImageUrl: charge.qrImageUrl ?? null,
      merchantName: charge.merchantName ?? null,
      nmid: charge.nmid ?? null,
      allowSandboxConfirm: ALLOW_SANDBOX_CONFIRM,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal membuat tagihan QRIS.',
    });
  }
});

paymentsRouter.get('/qris/:txId', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(req.params.txId, req.user!.id);
  if (!row) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  const meta = getConfiguredQrisMeta();
  res.json({
    transaction: mapTransactionRow(row),
    merchantName: meta.merchantName,
    nmid: meta.nmid,
    allowSandboxConfirm: ALLOW_SANDBOX_CONFIRM,
  });
});

paymentsRouter.post('/qris/:txId/claim-rrn', requireAuth, (req, res) => {
  const rrn = String(req.body?.rrn ?? '').trim();
  if (rrn.length < 6) {
    res.status(400).json({ error: 'Masukkan minimal 6 digit nomor referensi (RRN).' });
    return;
  }
  const row = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(req.params.txId, req.user!.id);
  if (!row) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  db.prepare('UPDATE transactions SET rrn_claim = ? WHERE id = ?').run(rrn, req.params.txId);
  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.txId)!;

  void notifyRrnClaim({
    txCode: String(updated.code),
    rrn,
    customerEmail: req.user!.email,
    totalPaid: Number(updated.total_paid),
  });

  res.json({ transaction: mapTransactionRow(updated) });
});

paymentsRouter.post('/qris/:txId/confirm-sandbox', requireAuth, (req, res) => {
  if (!ALLOW_SANDBOX_CONFIRM) {
    res.status(403).json({
      error: 'Konfirmasi sandbox dinonaktifkan. Gunakan verifikasi RRN atau persetujuan Admin.',
    });
    return;
  }
  const row = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(req.params.txId, req.user!.id);
  if (!row) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }

  const settled = settleTransactionAndUnlock(String(row.id));
  res.json({ transaction: settled });
});

paymentsRouter.post('/webhook/midtrans', (req, res) => {
  const {
    order_id: orderId,
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: signatureKey,
    transaction_status: txStatus,
  } = req.body ?? {};

  if (!verifyMidtransSignature(String(orderId), String(statusCode), String(grossAmount), String(signatureKey))) {
    res.status(403).json({ error: 'Invalid signature' });
    return;
  }

  if (txStatus === 'settlement' || txStatus === 'capture') {
    const row = db.prepare('SELECT id FROM transactions WHERE code = ?').get(String(orderId));
    if (row) {
      settleTransactionAndUnlock(String(row.id));
    }
  }
  res.json({ ok: true });
});
