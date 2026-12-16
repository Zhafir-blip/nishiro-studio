import { execFileSync } from 'node:child_process';
import jsQRModule from 'jsqr';

const jsQR = jsQRModule.default ?? jsQRModule;

const DEFAULT_IMAGE =
  'C:\\Users\\lenovo\\.gemini\\antigravity\\brain\\0edc9cf6-feba-409b-965a-cf8f65f72f3e\\.user_uploaded\\media_1797401497947_ea36c060.jpg';

function crc16CcittFalse(input) {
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

function parseEmvTlv(payload) {
  const tags = [];
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const lenStr = payload.slice(i + 2, i + 4);
    const len = Number.parseInt(lenStr, 10);
    if (!Number.isFinite(len) || len < 0 || i + 4 + len > payload.length) {
      throw new Error(`Invalid EMV TLV at offset ${i} (tag=${tag}, len=${lenStr})`);
    }
    const value = payload.slice(i + 4, i + 4 + len);
    tags.push({ tag, value });
    i += 4 + len;
  }
  return tags;
}

function decodeImageWithFilter(imagePath, vf) {
  const probeRaw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', imagePath],
    { encoding: 'utf8', windowsHide: true },
  );
  const probe = JSON.parse(probeRaw);
  let width = probe.streams?.[0]?.width;
  let height = probe.streams?.[0]?.height;
  if (!width || !height) {
    throw new Error(`Unable to read dimensions for ${imagePath}`);
  }

  const args = ['-v', 'error', '-i', imagePath];
  if (vf) {
    // Re-probe exact filtered frame dimensions using showinfo or fixed crop math;
    // even simpler: scale or crop to known dimensions or probe with lavfi?
    // Here we compute dimensions when vf is crop/scale or run ffprobe on movie filter.
    args.push('-vf', vf);
  }
  args.push('-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1');

  const rgba = execFileSync('ffmpeg', args, { maxBuffer: 50 * 1024 * 1024, windowsHide: true });

  if (vf && vf.startsWith('crop=')) {
    const match = vf.match(/crop=(\d+):(\d+)/);
    if (match) {
      width = Number.parseInt(match[1], 10);
      height = Number.parseInt(match[2], 10);
    }
  } else {
    const expectedPixels = rgba.length / 4;
    if (expectedPixels !== width * height) {
      throw new Error(`Unexpected RGBA buffer size: got ${rgba.length}, expected ${width * height * 4}`);
    }
  }

  const result = jsQR(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), width, height, {
    inversionAttempts: 'attemptBoth',
  });
  return result?.data ?? null;
}

const imagePath = process.argv[2] || DEFAULT_IMAGE;
const candidates = [
  null,
  // Center QR area crop on standard GoPay Merchant 724x1024 poster fallback
  'crop=560:560:82:290',
];

let decoded = null;
for (const vf of candidates) {
  try {
    decoded = decodeImageWithFilter(imagePath, vf);
    if (decoded) break;
  } catch (err) {
    // try next candidate
  }
}

if (!decoded) {
  console.error('FAILED: Could not decode QR code from image.');
  process.exit(1);
}

const crcTagIdx = decoded.lastIndexOf('6304');
if (crcTagIdx === -1 || crcTagIdx + 8 !== decoded.length) {
  console.error('FAILED: Decoded string does not end with EMVCo tag 6304 + 4 hex CRC.');
  process.exit(1);
}

const bodyWithoutCrcVal = decoded.slice(0, crcTagIdx + 4);
const expectedCrc = decoded.slice(crcTagIdx + 4);
const computedCrc = crc16CcittFalse(bodyWithoutCrcVal);
if (computedCrc !== expectedCrc) {
  console.error(`FAILED: CRC mismatch! Expected ${expectedCrc}, got ${computedCrc}`);
  process.exit(1);
}

const tags = parseEmvTlv(decoded);
const map = Object.fromEntries(tags.map((t) => [t.tag, t.value]));
let nmid = null;
if (map['51']) {
  try {
    const sub51 = parseEmvTlv(map['51']);
    nmid = sub51.find((s) => s.tag === '02')?.value ?? null;
  } catch {
    // ignore
  }
}
if (!nmid) {
  for (const t of tags) {
    if (t.tag >= '26' && t.tag <= '51') {
      try {
        const sub = parseEmvTlv(t.value);
        const idTag = sub.find((s) => /^ID\d{10,}$/i.test(s.value));
        if (idTag) {
          nmid = idTag.value;
          break;
        }
      } catch {
        // ignore non-TLV merchant tags
      }
    }
  }
}

console.log(
  JSON.stringify(
    {
      ok: true,
      crcValid: true,
      poiMethod: map['01'] ?? null,
      merchantName: map['59'] ?? null,
      merchantCity: map['60'] ?? null,
      nmid,
      payload: decoded,
    },
    null,
    2,
  ),
);
