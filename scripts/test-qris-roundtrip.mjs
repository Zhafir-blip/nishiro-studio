import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import jsQRModule from 'jsqr';
import {
  convertStaticToDynamicQris,
  extractQrisMerchantMeta,
  parseEmvTlv,
  renderQrisDataUrl,
  validateQrisPayload,
} from '../server/services/qrisDynamic.ts';

dotenv.config({ path: path.resolve('d:\\my_project_preset\\.env') });

const jsQR = jsQRModule.default ?? jsQRModule;
const staticPayload = process.env.STATIC_QRIS_PAYLOAD;
if (!staticPayload) {
  throw new Error('STATIC_QRIS_PAYLOAD missing from .env');
}

const amount = 15142;
const dynamicQr = convertStaticToDynamicQris(staticPayload, amount);
validateQrisPayload(dynamicQr);

const tags = parseEmvTlv(dynamicQr);
const tagMap = Object.fromEntries(tags.map((t) => [t.tag, t.value]));
const meta = extractQrisMerchantMeta(dynamicQr);

if (tagMap['01'] !== '12') throw new Error(`Expected tag 01=12, got ${tagMap['01']}`);
if (tagMap['54'] !== String(amount)) throw new Error(`Expected tag 54=${amount}, got ${tagMap['54']}`);
if (meta.merchantName !== 'Nishiro_Store') throw new Error(`Unexpected merchantName: ${meta.merchantName}`);
if (meta.nmid !== 'ID1026650792520') throw new Error(`Unexpected NMID: ${meta.nmid}`);

const dataUrl = await renderQrisDataUrl(dynamicQr);
if (!dataUrl.startsWith('data:image/png;base64,')) {
  throw new Error('renderQrisDataUrl did not return a PNG data URL');
}

const tmpDir = path.resolve('d:\\my_project_preset\\server\\storage\\tmp');
fs.mkdirSync(tmpDir, { recursive: true });
const pngPath = path.join(tmpDir, 'qris-selftest.png');
const base64Body = dataUrl.replace(/^data:image\/png;base64,/, '');
fs.writeFileSync(pngPath, Buffer.from(base64Body, 'base64'));

try {
  const probeRaw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', pngPath],
    { encoding: 'utf8', windowsHide: true }
  );
  const probe = JSON.parse(probeRaw);
  const width = probe.streams[0].width;
  const height = probe.streams[0].height;
  const rgba = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', pngPath, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'],
    { maxBuffer: 20 * 1024 * 1024, windowsHide: true }
  );

  const decoded = jsQR(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), width, height);
  if (!decoded || decoded.data !== dynamicQr) {
    throw new Error(`Round-trip QR mismatch!\nExpected: ${dynamicQr}\nDecoded:  ${decoded?.data ?? 'null'}`);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        roundTripMatched: true,
        merchantName: meta.merchantName,
        nmid: meta.nmid,
        amount,
        crc: dynamicQr.slice(-4),
        dynamicLength: dynamicQr.length,
        pngBytes: fs.statSync(pngPath).size,
      },
      null,
      2
    )
  );
} finally {
  fs.rmSync(pngPath, { force: true });
}
