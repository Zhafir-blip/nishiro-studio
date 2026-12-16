import { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } from '../config';

interface TelegramResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

async function sendTelegramText(text: string): Promise<TelegramResult> {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return { sent: false, skipped: true };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(TELEGRAM_BOT_TOKEN)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text,
        }),
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { sent: false, error: `Telegram HTTP ${res.status}: ${body.slice(0, 120)}` };
    }
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[notifier] Telegram notification skipped: ${message}`);
    return { sent: false, error: message };
  }
}

export async function notifyNewQrisOrder(params: {
  txCode: string;
  customerEmail: string;
  customerName: string;
  totalPaid: number;
  itemsSummary: string;
  merchantName: string;
}): Promise<TelegramResult> {
  const amountFmt = `Rp ${Math.round(params.totalPaid).toLocaleString('id-ID')}`;
  const text = [
    `[NISHIRO STUDIO] Invoice QRIS Baru`,
    `Kode: ${params.txCode}`,
    `Merchant: ${params.merchantName}`,
    `Total: ${amountFmt}`,
    `Pembeli: ${params.customerName} (${params.customerEmail})`,
    `Item: ${params.itemsSummary}`,
    `Status: MENUNGGU TRANSFER QRIS`,
  ].join('\n');
  return sendTelegramText(text);
}

export async function notifyRrnClaim(params: {
  txCode: string;
  rrn: string;
  customerEmail: string;
  totalPaid: number;
}): Promise<TelegramResult> {
  const amountFmt = `Rp ${Math.round(params.totalPaid).toLocaleString('id-ID')}`;
  const text = [
    `[NISHIRO STUDIO] Klaim Bukti Bayar / RRN`,
    `Kode: ${params.txCode}`,
    `RRN / Ref: ${params.rrn}`,
    `Nominal: ${amountFmt}`,
    `Pembeli: ${params.customerEmail}`,
    `Aksi: Cek mutasi QRIS di GoPay Merchant & setujui di Dashboard Admin.`,
  ].join('\n');
  return sendTelegramText(text);
}
