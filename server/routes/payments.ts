import crypto from 'node:crypto';
import { Router } from 'express';
import { BRAND_CONFIG } from '../../src/config/brand';
import { getOfferBySlug } from '../../src/data/catalog';
import { ALLOW_SANDBOX_CONFIRM } from '../config';
import { requireAuth } from '../middleware/auth';
import { getCatalogOfferBySlug, listCatalog } from '../services/catalogStore';
import {
  claimTransactionRrn,
  computeRealtimeSoldStats,
  createTransactionRecord,
  ensureUserPersisted,
  getAuthorizedOwnedOrder,
  getTransactionByCode,
  getTransactionById,
  listOwnedOrdersForUser,
  listTransactionsForUser,
  settleTransactionAndUnlockAsync,
} from '../services/commerceStore';
import { notifyNewQrisOrder, notifyRrnClaim } from '../services/notifier';
import { getStoreSettings } from '../services/storeSettings';
import {
  createQrisCharge,
  getConfiguredQrisMeta,
  verifyMidtransSignature,
} from '../services/paymentGateway';

export const paymentsRouter = Router();

paymentsRouter.get('/stats', async (_req, res) => {
  try {
    const stats = await computeRealtimeSoldStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat statistik penjualan.',
    });
  }
});

paymentsRouter.get('/orders', requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    await ensureUserPersisted(user);
    const [ownedOrders, transactions, catalog] = await Promise.all([
      listOwnedOrdersForUser(user.id),
      listTransactionsForUser(user.id),
      listCatalog(),
    ]);
    const catalogBySlug = new Map(catalog.map((p) => [p.slug, p]));
    const enrichedOrders = ownedOrders.map((ord) => {
      const offer = catalogBySlug.get(ord.slug);
      if (offer?.productType === 'digital_file') {
        return {
          ...ord,
          digitalDownloadUrl: offer.downloadUrl || undefined,
          digitalInstructions: offer.downloadInstructions || undefined,
        };
      }
      return ord;
    });
    res.json({ ownedOrders: enrichedOrders, transactions });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat riwayat pesanan.',
    });
  }
});

paymentsRouter.post('/qris', requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    await ensureUserPersisted(user);
    const storeSettings = await getStoreSettings();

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
      const orderRow = await getAuthorizedOwnedOrder(targetOrderId, user.id, user.role === 'admin');
      if (!orderRow) {
        res.status(404).json({ error: 'Order preset tidak ditemukan.' });
        return;
      }
      const offer = (await getCatalogOfferBySlug(orderRow.slug)) ?? getOfferBySlug(orderRow.slug);
      subtotal = storeSettings.topUpQuotaPrice;
      items = [
        {
          slug: orderRow.slug,
          name: `+${storeSettings.topUpQuotaAmount} Kuota Render (${offer?.name ?? orderRow.orderId})`,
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
      if (
        storeSettings.promoCode &&
        promoCode === storeSettings.promoCode &&
        subtotal >= storeSettings.promoMinSpend
      ) {
        discount = Math.min(subtotal, storeSettings.promoDiscount);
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

    const mapped = await createTransactionRecord({
      id: txId,
      code: txCode,
      userId: user.id,
      type,
      targetOrderId,
      items,
      subtotal,
      discount,
      uniqueCode,
      totalPaid,
      provider: charge.provider,
      providerRef: charge.providerRef ?? null,
      qrString: charge.qrString,
      createdAt: now,
    });

    await notifyNewQrisOrder({
      txCode,
      customerEmail: user.email,
      customerName: user.name,
      totalPaid,
      itemsSummary: items.map((i) => i.name).join(', '),
      merchantName: charge.merchantName || 'NISHIRO_STORE',
    }).catch(() => {});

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

paymentsRouter.get('/qris/:txId', requireAuth, async (req, res) => {
  try {
    const tx = await getTransactionById(String(req.params.txId));
    if (!tx || (tx.userId !== req.user!.id && req.user!.role !== 'admin')) {
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }
    const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...cleanTx } = tx;
    const meta = getConfiguredQrisMeta();
    res.json({
      transaction: cleanTx,
      merchantName: meta.merchantName,
      nmid: meta.nmid,
      allowSandboxConfirm: ALLOW_SANDBOX_CONFIRM,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memeriksa status QRIS.',
    });
  }
});

paymentsRouter.post('/qris/:txId/claim-rrn', requireAuth, async (req, res) => {
  try {
    const rrn = String(req.body?.rrn ?? '').trim();
    if (rrn.length < 6) {
      res.status(400).json({ error: 'Masukkan minimal 6 digit nomor referensi (RRN).' });
      return;
    }
    const updated = await claimTransactionRrn(String(req.params.txId), req.user!.id, rrn);
    if (!updated) {
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }

    await notifyRrnClaim({
      txCode: updated.code,
      rrn,
      customerEmail: req.user!.email,
      totalPaid: updated.totalPaid,
    }).catch(() => {});

    const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...cleanTx } = updated;
    res.json({ transaction: cleanTx });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal mengirim klaim RRN.',
    });
  }
});

paymentsRouter.post('/qris/:txId/confirm-sandbox', requireAuth, async (req, res) => {
  if (!ALLOW_SANDBOX_CONFIRM) {
    res.status(403).json({
      error: 'Konfirmasi sandbox dinonaktifkan. Gunakan verifikasi RRN atau persetujuan Admin.',
    });
    return;
  }
  try {
    const tx = await getTransactionById(String(req.params.txId));
    if (!tx || tx.userId !== req.user!.id) {
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }

    const settled = await settleTransactionAndUnlockAsync(tx.id);
    res.json({ transaction: settled });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal konfirmasi transaksi sandbox.',
    });
  }
});

paymentsRouter.post('/webhook/midtrans', async (req, res) => {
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

  try {
    if (txStatus === 'settlement' || txStatus === 'capture') {
      const tx = await getTransactionByCode(String(orderId));
      if (tx) {
        await settleTransactionAndUnlockAsync(tx.id);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memproses webhook Midtrans.',
    });
  }
});
