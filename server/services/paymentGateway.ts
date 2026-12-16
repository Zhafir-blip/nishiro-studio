import crypto from 'node:crypto';
import {
  MIDTRANS_IS_PRODUCTION,
  MIDTRANS_SERVER_KEY,
  PAYMENT_PROVIDER,
  STATIC_QRIS_PAYLOAD,
} from '../config';
import {
  convertStaticToDynamicQris,
  extractQrisMerchantMeta,
  renderQrisDataUrl,
} from './qrisDynamic';

export interface ChargeResult {
  provider: 'qris_dynamic' | 'midtrans' | 'sandbox';
  providerRef: string;
  qrString: string;
  qrImageUrl?: string;
  merchantName?: string;
  nmid?: string | null;
}

export function getConfiguredQrisMeta(): {
  merchantName: string | null;
  nmid: string | null;
} {
  if (!STATIC_QRIS_PAYLOAD) {
    return { merchantName: null, nmid: null };
  }
  try {
    const meta = extractQrisMerchantMeta(STATIC_QRIS_PAYLOAD);
    return { merchantName: meta.merchantName, nmid: meta.nmid };
  } catch {
    return { merchantName: null, nmid: null };
  }
}

export async function createQrisCharge(params: {
  txCode: string;
  grossAmount: number;
  customerEmail: string;
  customerName: string;
  items: { slug: string; name: string; price: number }[];
}): Promise<ChargeResult> {
  if (PAYMENT_PROVIDER === 'midtrans' && MIDTRANS_SERVER_KEY) {
    const baseUrl = MIDTRANS_IS_PRODUCTION
      ? 'https://api.midtrans.com/v2/charge'
      : 'https://api.sandbox.midtrans.com/v2/charge';

    const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString('base64');
    const resp = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        payment_type: 'qris',
        transaction_details: {
          order_id: params.txCode,
          gross_amount: Math.round(params.grossAmount),
        },
        customer_details: {
          first_name: params.customerName,
          email: params.customerEmail,
        },
      }),
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Midtrans charge failed (${resp.status}): ${txt}`);
    }

    const data = (await resp.json()) as {
      transaction_id?: string;
      qr_string?: string;
      actions?: { name: string; url: string }[];
    };
    const qrAction = data.actions?.find((a) => a.name === 'generate-qr-code');

    return {
      provider: 'midtrans',
      providerRef: data.transaction_id || params.txCode,
      qrString: data.qr_string || qrAction?.url || `MIDTRANS:${params.txCode}`,
      qrImageUrl: qrAction?.url,
      merchantName: 'NISHIRO STUDIO',
      nmid: null,
    };
  }

  if (PAYMENT_PROVIDER === 'qris_dynamic' && STATIC_QRIS_PAYLOAD) {
    const meta = extractQrisMerchantMeta(STATIC_QRIS_PAYLOAD);
    const dynamicQr = convertStaticToDynamicQris(STATIC_QRIS_PAYLOAD, params.grossAmount);
    const qrImageUrl = await renderQrisDataUrl(dynamicQr);
    return {
      provider: 'qris_dynamic',
      providerRef: `QRIS-${params.txCode}`,
      qrString: dynamicQr,
      qrImageUrl,
      merchantName: meta.merchantName,
      nmid: meta.nmid,
    };
  }

  // Local Sandbox QRIS payload
  const syntheticQr = `00020101021226580014ID.CO.NISHIRO0215${params.txCode}520457345303360540${params.grossAmount}5802ID5913NISHIRO_STORE6007JAKARTA6304`;
  const qrImageUrl = await renderQrisDataUrl(syntheticQr);
  return {
    provider: 'sandbox',
    providerRef: `SBX-${params.txCode}`,
    qrString: syntheticQr,
    qrImageUrl,
    merchantName: 'NISHIRO_STORE (Sandbox)',
    nmid: null,
  };
}

export function verifyMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string
): boolean {
  if (!MIDTRANS_SERVER_KEY || !signatureKey) return false;
  const raw = `${orderId}${statusCode}${grossAmount}${MIDTRANS_SERVER_KEY}`;
  const expected = crypto.createHash('sha512').update(raw).digest('hex');
  return expected === signatureKey;
}
