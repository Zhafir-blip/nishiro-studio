import QRCode from 'qrcode';

export interface EmvTag {
  tag: string;
  value: string;
}

export interface QrisMerchantMeta {
  merchantName: string;
  merchantCity: string;
  nmid: string | null;
  poiMethod: string;
}

export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function parseEmvTlv(payload: string): EmvTag[] {
  const tags: EmvTag[] = [];
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const lenStr = payload.slice(i + 2, i + 4);
    const len = Number.parseInt(lenStr, 10);
    if (!Number.isFinite(len) || len < 0 || i + 4 + len > payload.length) {
      throw new Error(`Invalid EMVCo TLV at offset ${i} (tag=${tag}, len=${lenStr})`);
    }
    const value = payload.slice(i + 4, i + 4 + len);
    tags.push({ tag, value });
    i += 4 + len;
  }
  if (i !== payload.length) {
    throw new Error(`Trailing bytes in EMVCo TLV payload at offset ${i}`);
  }
  return tags;
}

export function serializeEmvTlv(tags: EmvTag[]): string {
  return tags
    .map(({ tag, value }) => {
      const len = String(value.length).padStart(2, '0');
      return `${tag}${len}${value}`;
    })
    .join('');
}

export function validateQrisPayload(payload: string): void {
  const trimmed = payload.trim();
  const crcIdx = trimmed.lastIndexOf('6304');
  if (crcIdx === -1 || crcIdx + 8 !== trimmed.length) {
    throw new Error('QRIS payload tidak memiliki tag CRC-16 (6304) yang valid.');
  }
  const bodyForCrc = trimmed.slice(0, crcIdx + 4);
  const expectedCrc = trimmed.slice(crcIdx + 4).toUpperCase();
  const actualCrc = crc16CcittFalse(bodyForCrc);
  if (actualCrc !== expectedCrc) {
    throw new Error(`Checksum QRIS tidak cocok (expected ${expectedCrc}, got ${actualCrc}).`);
  }
}

export function extractQrisMerchantMeta(payload: string): QrisMerchantMeta {
  const trimmed = payload.trim();
  const tags = parseEmvTlv(trimmed);
  const byTag = new Map(tags.map((t) => [t.tag, t.value]));

  let nmid: string | null = null;
  const tag51 = byTag.get('51');
  if (tag51) {
    try {
      const sub51 = parseEmvTlv(tag51);
      nmid = sub51.find((s) => s.tag === '02')?.value ?? null;
    } catch {
      nmid = null;
    }
  }

  if (!nmid) {
    for (const t of tags) {
      if (t.tag >= '26' && t.tag <= '51') {
        try {
          const sub = parseEmvTlv(t.value);
          const candidate = sub.find((s) => /^ID\d{10,}$/i.test(s.value));
          if (candidate) {
            nmid = candidate.value;
            break;
          }
        } catch {
          // ignore non-TLV merchant templates
        }
      }
    }
  }

  return {
    merchantName: byTag.get('59') || 'MERCHANT QRIS',
    merchantCity: byTag.get('60') || 'INDONESIA',
    nmid,
    poiMethod: byTag.get('01') || '11',
  };
}

/**
 * Converts a verified static EMVCo QRIS payload into a Dynamic QRIS payload
 * with an embedded exact IDR transaction amount (Tag 54) and recalculated CRC-16/CCITT-FALSE (Tag 63).
 */
export function convertStaticToDynamicQris(staticPayload: string, amountIdr: number): string {
  const trimmed = staticPayload.trim();
  validateQrisPayload(trimmed);

  const amount = Math.round(amountIdr);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Nominal QRIS tidak valid: ${amountIdr}`);
  }

  const tags = parseEmvTlv(trimmed).filter((t) => t.tag !== '63');
  const nextTags: EmvTag[] = [];
  let hasInserted54 = false;

  for (const tag of tags) {
    if (tag.tag === '01') {
      nextTags.push({ tag: '01', value: '12' });
      continue;
    }
    if (tag.tag === '54') {
      nextTags.push({ tag: '54', value: String(amount) });
      hasInserted54 = true;
      continue;
    }
    if (tag.tag === '58' && !hasInserted54) {
      nextTags.push({ tag: '54', value: String(amount) });
      hasInserted54 = true;
    }
    nextTags.push(tag);
  }

  if (!hasInserted54) {
    nextTags.push({ tag: '54', value: String(amount) });
  }

  const bodyWithCrcPrefix = `${serializeEmvTlv(nextTags)}6304`;
  const crc = crc16CcittFalse(bodyWithCrcPrefix);
  return `${bodyWithCrcPrefix}${crc}`;
}

export async function renderQrisDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#111111',
      light: '#FFFFFF',
    },
  });
}
