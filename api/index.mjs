// server/app.ts
import fs5 from "node:fs";
import path6 from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";

// server/config.ts
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);
var ROOT_DIR = path.resolve(__dirname, "..");
var SERVER_DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), "nishiro-data") : path.join(ROOT_DIR, "server", "data");
var STORAGE_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), "nishiro-storage") : path.join(ROOT_DIR, "server", "storage");
var ORDERS_STORAGE_DIR = path.join(STORAGE_DIR, "orders");
var STILLS_STORAGE_DIR = path.join(STORAGE_DIR, "stills");
var RENDERS_STORAGE_DIR = path.join(STORAGE_DIR, "renders");
var PRESETS_STORAGE_DIR = path.join(STORAGE_DIR, "presets");
var TMP_STORAGE_DIR = path.join(STORAGE_DIR, "tmp");
var REMOTION_BUNDLE_DIR = path.join(STORAGE_DIR, "remotion-bundle");
var SAMPLES_DIR = path.join(ROOT_DIR, "public", "samples");
var PREVIEWS_DIR = path.join(ROOT_DIR, "public", "previews");
var DIST_DIR = path.join(ROOT_DIR, "dist");
var LOCAL_WORKER_DIR = path.join(ROOT_DIR, "remotion-worker");
var PORT = Number(process.env.PORT || 3001);
var API_LOCAL_ORIGIN = `http://127.0.0.1:${PORT}`;
var PUBLIC_API_ORIGIN = (process.env.PUBLIC_API_ORIGIN || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : API_LOCAL_ORIGIN)).replace(/\/+$/, "");
var ENV_REMOTION_DIR = (process.env.REMOTION_PROJECT_DIR || "").trim();
var REMOTION_PROJECT_DIR = ENV_REMOTION_DIR && fs.existsSync(ENV_REMOTION_DIR) ? ENV_REMOTION_DIR : fs.existsSync(LOCAL_WORKER_DIR) ? LOCAL_WORKER_DIR : ENV_REMOTION_DIR || "d:\\my_project\\tiktok-studio";
var REMOTION_CLI_JS = path.join(
  REMOTION_PROJECT_DIR,
  "node_modules",
  "@remotion",
  "cli",
  "remotion-cli.js"
);
var DEFAULT_FFMPEG = path.join(
  process.env.LOCALAPPDATA || "",
  "Programs",
  "ffmpeg",
  "bin",
  "ffmpeg.exe"
);
var FFMPEG_BIN = process.env.FFMPEG_BIN || (DEFAULT_FFMPEG && fs.existsSync(DEFAULT_FFMPEG) ? DEFAULT_FFMPEG : "ffmpeg");
var STATIC_QRIS_PAYLOAD = (process.env.STATIC_QRIS_PAYLOAD || "").trim();
var PAYMENT_PROVIDER = process.env.PAYMENT_PROVIDER === "midtrans" && process.env.MIDTRANS_SERVER_KEY ? "midtrans" : STATIC_QRIS_PAYLOAD && process.env.PAYMENT_PROVIDER !== "sandbox" ? "qris_dynamic" : "sandbox";
var ALLOW_SANDBOX_CONFIRM = process.env.ALLOW_SANDBOX_CONFIRM ? process.env.ALLOW_SANDBOX_CONFIRM === "true" : PAYMENT_PROVIDER === "sandbox";
var RENDER_ENGINE = process.env.RENDER_ENGINE === "github_actions" ? "github_actions" : "local";
var GITHUB_TOKEN = (process.env.GITHUB_TOKEN || "").trim();
var GITHUB_REPO = (process.env.GITHUB_REPO || "").trim();
var GITHUB_WORKFLOW_ID = (process.env.GITHUB_WORKFLOW_ID || "render-video.yml").trim();
var GITHUB_REF = (process.env.GITHUB_REF || "main").trim();
var RENDER_WEBHOOK_SECRET = (process.env.RENDER_WEBHOOK_SECRET || "").trim();
var TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
var TELEGRAM_CHAT_ID = (process.env.TELEGRAM_CHAT_ID || "").trim();
var GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
var ALLOW_DEMO_LOGIN = process.env.ALLOW_DEMO_LOGIN ? process.env.ALLOW_DEMO_LOGIN === "true" : !IS_SERVERLESS;
var defaultAdmins = ALLOW_DEMO_LOGIN ? "zhafirsulaiman2@gmail.com,admin@nishiro.studio" : "zhafirsulaiman2@gmail.com";
var ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || defaultAdmins).split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)
);
var SESSION_SECRET = (process.env.SESSION_SECRET || process.env.RENDER_WEBHOOK_SECRET || "nishiro-studio-session-secret-2026").trim();
var SUPABASE_URL = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
var SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
var MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || "";
var MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";
function ensureServerDirectories() {
  [
    SERVER_DATA_DIR,
    STORAGE_DIR,
    ORDERS_STORAGE_DIR,
    STILLS_STORAGE_DIR,
    RENDERS_STORAGE_DIR,
    PRESETS_STORAGE_DIR,
    TMP_STORAGE_DIR
  ].forEach((dir) => {
    fs.mkdirSync(dir, { recursive: true });
  });
}

// server/db.ts
import crypto from "node:crypto";
import path2 from "node:path";
import { DatabaseSync } from "node:sqlite";

// src/config/brand.ts
var BRAND_CONFIG = {
  name: "NISHIRO STUDIO",
  systemLabel: "STUDIO OS 1.0",
  tagline: "Toko Preset Motion Graphics TikTok & Browser Studio Editor",
  whatsappNumber: "6285188794067",
  whatsappDefaultMessage: "Halo Admin NISHIRO STUDIO, saya mau tanya soal preset motion graphics & render MP4.",
  defaultRenderQuota: 3,
  topUpQuotaAmount: 5,
  topUpQuotaPrice: 5e3,
  promoCode: "NISHIRO5K",
  promoDiscount: 5e3,
  promoMinSpend: 15e3,
  retentionHours: 48
};
var DEFAULT_STORE_SETTINGS = {
  storeName: BRAND_CONFIG.name,
  tagline: BRAND_CONFIG.tagline,
  whatsappNumber: BRAND_CONFIG.whatsappNumber,
  whatsappDefaultMessage: BRAND_CONFIG.whatsappDefaultMessage,
  promoCode: BRAND_CONFIG.promoCode,
  promoDiscount: BRAND_CONFIG.promoDiscount,
  promoMinSpend: BRAND_CONFIG.promoMinSpend,
  topUpQuotaAmount: BRAND_CONFIG.topUpQuotaAmount,
  topUpQuotaPrice: BRAND_CONFIG.topUpQuotaPrice,
  announcementEnabled: true,
  announcementMode: "both",
  announcementTone: "orange",
  announcementBannerText: "\u{1F9E1} Full server gratis! Maaf kalau render kadang antre \u2014 dukungan kamu beli preset bantu kami upgrade server!",
  announcementPopupTitle: "Catatan Kecil Sebelum Mulai \u{1F3AC}",
  announcementPopupBody: "Halo! Website ini masih berjalan sepenuhnya di hosting & domain gratis. Mohon maaf ya kalau suatu saat proses render video mengalami kendala atau agak lambat \u2014 kalau ada error, langsung hubungi WA Admin ya, pasti dibantu!\n\nMembeli preset di sini sangat membantu saya mengembangkan NISHIRO STUDIO biar ke depannya bisa pindah ke server yang lebih cepat. Makasih banyak sudah mampir & support! \u{1F64C}",
  announcementCtaLabel: "Lihat Katalog Preset \u2197",
  announcementCtaHref: "#katalog"
};

// src/data/catalog.ts
var TEMPLATE_CATALOG = [
  {
    slug: "teh-hijau-edit",
    code: "MOD-01",
    remotionId: "TehHijauEdit",
    name: "Teh Hijau Lyric Edit",
    tagline: "Lirik kinetik kertas grid, polaroid stempel printer, & penutup layar digicam.",
    category: "lyric",
    aspectLabel: "9:16 TikTok",
    aspectRatio: "9:16",
    width: 1080,
    height: 1920,
    fps: 60,
    durationSec: 20,
    totalFrames: 1200,
    price: 15e3,
    originalPrice: 25e3,
    discountPercent: 40,
    soldCount: 0,
    defaultQuota: 3,
    previewVideo: "/previews/teh-hijau-edit.mp4",
    posterImage: "/previews/teh-hijau-edit.jpg",
    defaultAudio: "/samples/audio/teh-hijau-20s.mp3",
    defaultAudioTitle: "Teh Hijau \u2014 Acoustic Beat (20s)",
    pills: ["3 Foto + Stiker AI", "Kuas Rapihin", "Custom Warna", "Ganti Lagu"],
    hasStickerAI: true
  },
  {
    slug: "sticker-beat-drop",
    code: "MOD-02",
    remotionId: "StickerBeatDrop",
    name: "Sticker Beat Drop 4:5",
    tagline: "Kalender tanggal lingkar, beat drop goyang, & 3 stiker die-cut anti-ribet.",
    category: "sticker",
    aspectLabel: "4:5 Feed",
    aspectRatio: "4:5",
    width: 1080,
    height: 1350,
    fps: 60,
    durationSec: 19.1,
    totalFrames: 1148,
    price: 15e3,
    originalPrice: 25e3,
    discountPercent: 40,
    soldCount: 0,
    defaultQuota: 3,
    previewVideo: "/previews/teh-hijau-edit.mp4",
    posterImage: "/samples/teh-hijau/teh-hijau-2.jpg",
    defaultAudio: "/samples/audio/teh-hijau-20s.mp3",
    defaultAudioTitle: "Beat Drop Pantun \u2014 128 BPM (19s)",
    pills: ["3 Stiker Die-Cut", "Kalender Custom", "Kuas Rapihin", "2K Master"],
    hasStickerAI: true
  },
  {
    slug: "rekap-tahun-dual",
    code: "MOD-03",
    remotionId: "RekapTahunDual",
    name: "Rekap 2026 Dual Deck",
    tagline: "Rekap akhir tahun auto-loop 6 foto unggulan dengan switch rasio 9:16 & 16:9.",
    category: "recap",
    aspectLabel: "Dual 9:16 & 16:9",
    aspectRatio: "9:16",
    dualAspect: true,
    width: 1080,
    height: 1920,
    fps: 60,
    durationSec: 26.6,
    totalFrames: 1596,
    price: 25e3,
    originalPrice: 45e3,
    discountPercent: 44,
    soldCount: 0,
    defaultQuota: 5,
    previewVideo: "/previews/teh-hijau-edit.mp4",
    posterImage: "/samples/generic/blossom-sky.jpg",
    defaultAudio: "/samples/audio/dawn-piano-65s.mp3",
    defaultAudioTitle: "Year Recap Anthem (26.6s)",
    pills: ["Dual 9:16 & 16:9", "6 Slot Foto", "5 Kuota Awal", "Ganti Lagu"]
  },
  {
    slug: "her-minimalist-sky",
    code: "MOD-04",
    remotionId: "HerMinimalistSky",
    name: "Minimalist Sky (Versi Template)",
    tagline: "6 babak sinematik langit fajar, bunga mekar, & kartu ucapan \u2014 versi template umum sedang disiapkan.",
    category: "romantic",
    aspectLabel: "9:16 TikTok",
    aspectRatio: "9:16",
    width: 1080,
    height: 1920,
    fps: 60,
    durationSec: 65,
    totalFrames: 3900,
    price: 2e4,
    originalPrice: 35e3,
    discountPercent: 43,
    soldCount: 0,
    defaultQuota: 3,
    previewVideo: "",
    posterImage: "/samples/generic/blossom-sky.jpg",
    defaultAudio: "/samples/audio/dawn-piano-65s.mp3",
    defaultAudioTitle: "Dawn Piano Remix (65s)",
    pills: ["Versi Template Baru", "10 Slot Foto", "60 FPS Native"],
    comingSoon: true
  },
  {
    slug: "her-wrapped-birthday",
    code: "MOD-05",
    remotionId: "HerWrappedBirthday",
    name: "Wrapped Story (Versi Template)",
    tagline: "Montase ala Wrapped: 12 slot foto, story bar, & now-playing finale \u2014 versi template umum sedang disiapkan.",
    category: "romantic",
    aspectLabel: "9:16 TikTok",
    aspectRatio: "9:16",
    width: 1080,
    height: 1920,
    fps: 60,
    durationSec: 65,
    totalFrames: 3900,
    price: 2e4,
    originalPrice: 35e3,
    discountPercent: 43,
    soldCount: 0,
    defaultQuota: 3,
    previewVideo: "",
    posterImage: "/samples/teh-hijau/teh-hijau-3.jpg",
    defaultAudio: "/samples/audio/dawn-piano-65s.mp3",
    defaultAudioTitle: "Story Edit Mix (65s)",
    pills: ["Versi Template Baru", "12 Slot Foto", "60 FPS Native"],
    comingSoon: true
  },
  {
    slug: "analog-35mm-reel",
    code: "MOD-06",
    remotionId: "Analog35mmReel",
    name: "Analog 35mm Contact Sheet",
    tagline: "Efek rol film 35mm, light leak organik, & stempel tanggal kamera retro.",
    category: "recap",
    aspectLabel: "3:4 Portrait",
    aspectRatio: "4:5",
    width: 1080,
    height: 1350,
    fps: 60,
    durationSec: 16,
    totalFrames: 960,
    price: 2e4,
    originalPrice: 35e3,
    discountPercent: 43,
    soldCount: 0,
    defaultQuota: 3,
    previewVideo: "",
    posterImage: "/samples/generic/blossom-sky.jpg",
    defaultAudio: "",
    defaultAudioTitle: "Segera Hadir",
    pills: ["9 Slot Foto", "2 Style Kamera", "Segera Rilis"],
    comingSoon: true
  },
  {
    slug: "retro-cassette-1x1",
    code: "MOD-07",
    remotionId: "RetroCassetteEdit",
    name: "Kok Masih Rindu? Retro 1:1",
    tagline: "Kaset C-60 3D, vinyl berputar, VU meter analog, film slide 35mm, & kalender benang merah 1:1.",
    category: "lyric",
    aspectLabel: "1:1 Square",
    aspectRatio: "1:1",
    width: 1080,
    height: 1080,
    fps: 60,
    durationSec: 30.33,
    totalFrames: 1820,
    price: 15e3,
    originalPrice: 25e3,
    discountPercent: 40,
    soldCount: 0,
    defaultQuota: 3,
    previewVideo: "/previews/retro-cassette-edit.mp4",
    posterImage: "/previews/retro-cassette-edit.jpg",
    defaultAudio: "/samples/audio/kok-masih-rindu-30s.mp3",
    defaultAudioTitle: "Kok Masih Rindu? \u2014 Retro 90s (30s)",
    pills: ["1:1 Square", "8 Slot Foto", "Kaset 3D & Vinyl", "60 FPS Native"]
  }
];
function getOfferBySlug(slug) {
  return TEMPLATE_CATALOG.find((item) => item.slug === slug);
}

// src/data/schemas.ts
var BASE_TABS = [
  { id: "media", code: "01", label: "FOTO & STIKER", color: "blue" },
  { id: "text", code: "02", label: "TEKS & WARNA", color: "ochre" },
  { id: "audio", code: "03", label: "AUDIO & EXPORT", color: "mint" }
];
var STANDARD_EXPORT_PRESETS = [
  {
    id: "1080p60",
    label: "Full HD TikTok",
    resolution: "1080 \xD7 1920",
    fpsLabel: "60 FPS \xB7 High Bitrate",
    badge: "REKOMENDASI"
  },
  {
    id: "2k60",
    label: "2K Master Studio",
    resolution: "1440 \xD7 2560",
    fpsLabel: "60 FPS \xB7 Ultra Crisp",
    badge: "PRO"
  },
  {
    id: "draft540",
    label: "Fast Draft 540p",
    resolution: "540 \xD7 960",
    fpsLabel: "60 FPS \xB7 Render Kilat",
    badge: "HEMAT WAKTU"
  }
];
var TEMPLATE_SCHEMAS = {
  "her-paper-editorial": {
    slug: "her-paper-editorial",
    tabs: BASE_TABS,
    mediaSlots: [
      { key: "photo01", label: "Foto 01 \u2014 Amplop & Polaroid Pembuka", hint: "Muncul dari amplop kertas di babak 1 & kolase finale", supportsCrop: true, defaultCrop: "top" },
      { key: "photo02", label: "Foto 02 \u2014 Torn Paper Sanctuary", hint: "Babak 2 sobekan kertas vertikal & kolase finale", supportsCrop: true, defaultCrop: "top" },
      { key: "photo03", label: "Foto 03 \u2014 X-Tape Gallery 01", hint: "Babak 3 foto pertama dengan selotip kertas", supportsCrop: true, defaultCrop: "center" },
      { key: "photo04", label: "Foto 04 \u2014 X-Tape Gallery 02", hint: "Babak 3 foto kedua dengan selotip kertas", supportsCrop: true, defaultCrop: "center" },
      { key: "photo05", label: "Foto 05 \u2014 X-Tape Lock 03", hint: "Babak 3 penutup galeri X-Tape", supportsCrop: true, defaultCrop: "top" },
      { key: "photo06", label: "Foto 06 \u2014 Paper Heart Alive", hint: "Babak 4 kertas arang & hati kertas hidup kembali", supportsCrop: true, defaultCrop: "top" },
      { key: "photo07", label: "Foto 07 \u2014 Scorched Puzzle", hint: "Babak 5 efek tepi kertas terbakar & puzzle magnet", supportsCrop: true, defaultCrop: "center" },
      { key: "photo08", label: "Foto 08 \u2014 Pop-Up Spread Kiri", hint: "Babak 6 halaman pop-up editorial finale", supportsCrop: true, defaultCrop: "top" },
      { key: "photo09", label: "Foto 09 \u2014 Pop-Up Spread Utama", hint: "Babak 6 foto puncak kartu ucapan finale", supportsCrop: true, defaultCrop: "top" }
    ],
    textFields: [
      { key: "headline", label: "Judul Pembuka Finale", placeholder: "Happy Birthday,", type: "text", maxLength: 32, group: "Kartu Editorial Finale" },
      { key: "recipientName", label: "Nama Penerima / Judul Utama", placeholder: "Someone Special", type: "text", maxLength: 36, group: "Kartu Editorial Finale" },
      { key: "dateStamp", label: "Stempel Tanggal Arsip", placeholder: "12 \xB7 17 \xB7 26", type: "text", maxLength: 24, group: "Kartu Editorial Finale" },
      { key: "closingMessage", label: "Pesan Penutup Surat Kertas", placeholder: "Tulis pesan hangat di halaman pop-up terakhir...", type: "textarea", maxLength: 260, group: "Kartu Editorial Finale" }
    ],
    colorFields: [
      {
        key: "accentColor",
        label: "Warna Tinta Stempel & Aksen",
        swatches: ["#D63329", "#1E3A5F", "#6A9E5B", "#B45309", "#18191B"]
      }
    ],
    scenes: [
      { id: "hp1", code: "CH-01", label: "Origami Map", timeSec: 0, description: "Peta kertas katun, pesawat origami, & amplop polaroid" },
      { id: "hp2", code: "CH-02", label: "Paper Sanctuary", timeSec: 7, description: "Kertas kusut membuka polaroid sobekan vertikal" },
      { id: "hp3", code: "CH-03", label: "X-Tape Gallery", timeSec: 13.2, description: "Sobekan kertas kelopak & galeri 3 foto selotip X-Tape" },
      { id: "hp4", code: "CH-04", label: "Paper Heart", timeSec: 26.8, description: "Kertas arang gelap & hati paper-cut yang kembali hidup" },
      { id: "hp5", code: "CH-05", label: "Burn & Puzzle", timeSec: 39.8, description: "Efek tepi kertas hangus & kepingan puzzle menyatu" },
      { id: "hp6", code: "CH-06", label: "Pop-Up Finale", timeSec: 51, description: "Bunga kering, burung origami, & kartu ucapan editorial" }
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo01: "/samples/paper-preset/tpl_01.jpg",
        photo02: "/samples/paper-preset/tpl_02.jpg",
        photo03: "/samples/paper-preset/tpl_03.jpg",
        photo04: "/samples/paper-preset/tpl_04.jpg",
        photo05: "/samples/paper-preset/tpl_05.jpg",
        photo06: "/samples/paper-preset/tpl_06.jpg",
        photo07: "/samples/paper-preset/tpl_07.jpg",
        photo08: "/samples/paper-preset/tpl_08.jpg",
        photo09: "/samples/paper-preset/tpl_09.jpg"
      },
      crops: {},
      stickerMasks: {},
      texts: {
        headline: "Happy Birthday,",
        recipientName: "Someone Special",
        dateStamp: "12 \xB7 17 \xB7 26",
        closingMessage: "I never really knew what I was looking for\u2014until I found you. Thank you for being my favorite chapter, my calm, and my home."
      },
      colors: {
        accentColor: "#D63329"
      },
      audioUrl: "/samples/audio/her-paper-65s.mp3",
      audioFileName: "her-paper-65s.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "1080p60",
      selectedAspect: "9:16",
      stickerMode: "rounded",
      stickerFraming: "upper",
      calendarDay: 17
    }
  },
  "her-minimalist-sky": {
    slug: "her-minimalist-sky",
    tabs: BASE_TABS,
    mediaSlots: [
      { key: "blossomCover", label: "Cover Lukisan / Pembuka", hint: "Muncul di babak 1 sebelum foto utama", supportsCrop: true, defaultCrop: "center" },
      { key: "p01", label: "Foto 01 \u2014 Langit Bintang", hint: "Babak 5 pencarian malam", supportsCrop: true, defaultCrop: "center" },
      { key: "p02", label: "Foto 02 \u2014 Galeri Kiri", hint: "Babak 3 kolase minimalis", supportsCrop: true, defaultCrop: "top" },
      { key: "p03", label: "Foto 03 \u2014 Galeri Tengah", hint: "Babak 3 fokus utama", supportsCrop: true, defaultCrop: "top" },
      { key: "p04", label: "Foto 04 \u2014 Galeri Kanan", hint: "Babak 3 bingkai akhir", supportsCrop: true, defaultCrop: "center" },
      { key: "p05", label: "Foto 05 \u2014 Detak Malam A", hint: "Babak 4 midnight heartbeat", supportsCrop: true, defaultCrop: "top" },
      { key: "p06", label: "Foto 06 \u2014 Detak Malam B", hint: "Babak 4 pasangan bingkai", supportsCrop: true, defaultCrop: "top" },
      { key: "p07", label: "Foto 07 \u2014 Potret Iris Pembuka", hint: "Muncul pas transisi bunga babak 1", supportsCrop: true, defaultCrop: "top" },
      { key: "p08", label: "Foto 08 \u2014 Misty Calm", hint: "Babak 2 kartu 3D kabut fajar", supportsCrop: true, defaultCrop: "top" },
      { key: "p09", label: "Foto 09 \u2014 Grand Finale", hint: "Klimaks bunga mekar babak 6", supportsCrop: true, defaultCrop: "top" }
    ],
    textFields: [
      { key: "recipientName", label: "Nama Penerima / Judul Utama", placeholder: "Contoh: Nama Pasangan", type: "text", maxLength: 36, group: "Identitas Video" },
      { key: "birthdayDate", label: "Tanggal Spesial / Label", placeholder: "Contoh: 01 JANUARI 2027", type: "text", maxLength: 32, group: "Identitas Video" },
      { key: "closingMessage", label: "Pesan Kartu Ucapan Finale", placeholder: "Tulis pesan penutup untuk babak terakhir...", type: "textarea", maxLength: 280, group: "Kartu Ucapan Akhir" }
    ],
    scenes: [
      { id: "s1", code: "01", label: "Opening Dawn", timeSec: 0, description: "Kartu musik melayang + ranting bunga mekar" },
      { id: "s2", code: "02", label: "Misty Calm", timeSec: 7, description: "Kartu 3D kabut fajar & tipografi roman" },
      { id: "s3", code: "03", label: "Blink Gallery", timeSec: 13.2, description: "Transisi kedip mata + galeri 3 bingkai" },
      { id: "s4", code: "04", label: "Midnight ECG", timeSec: 26.8, description: "Langit malam berbintang + garis detak jantung" },
      { id: "s5", code: "05", label: "Starlit Dawn", timeSec: 39.8, description: "Cahaya fajar terbit menuju puncak" },
      { id: "s6", code: "06", label: "Grand Finale", timeSec: 51, description: "Judul italic, bunga mekar penuh & kartu ucapan" }
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        blossomCover: "/samples/generic/blossom-sky.jpg",
        p01: "/samples/teh-hijau/teh-hijau-1.jpg",
        p02: "/samples/teh-hijau/teh-hijau-2.jpg",
        p03: "/samples/teh-hijau/teh-hijau-3.jpg",
        p04: "/samples/generic/blossom-sky.jpg",
        p05: "/samples/teh-hijau/teh-hijau-1.jpg",
        p06: "/samples/teh-hijau/teh-hijau-2.jpg",
        p07: "/samples/teh-hijau/teh-hijau-3.jpg",
        p08: "/samples/generic/blossom-sky.jpg",
        p09: "/samples/teh-hijau/teh-hijau-1.jpg"
      },
      crops: {},
      stickerMasks: {},
      texts: {
        recipientName: "Nama Pasangan",
        birthdayDate: "01 JANUARI 2027",
        closingMessage: "Terima kasih sudah menjadi bagian paling hangat dalam cerita tahun ini. Semoga semua langkah baik selalu menyertai ke depan."
      },
      colors: {},
      audioUrl: "/samples/audio/dawn-piano-65s.mp3",
      audioFileName: "dawn-piano-65s.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "1080p60",
      selectedAspect: "9:16",
      stickerMode: "diecut",
      stickerFraming: "upper",
      calendarDay: 1
    }
  },
  "her-wrapped-birthday": {
    slug: "her-wrapped-birthday",
    tabs: BASE_TABS,
    mediaSlots: [
      { key: "photo01", label: "Foto 01 \u2014 Cover Utama", hint: "Muncul di pembuka & finale", supportsCrop: true, defaultCrop: "top" },
      { key: "photo02", label: "Foto 02 \u2014 Kartu Statistik", hint: "Babak Wrapped Now Playing", supportsCrop: true, defaultCrop: "top" },
      { key: "photo03", label: "Foto 03 \u2014 Montase 1", hint: "Montase cepat beat awal", supportsCrop: true, defaultCrop: "center" },
      { key: "photo04", label: "Foto 04 \u2014 Montase 2", hint: "Montase cepat beat awal", supportsCrop: true, defaultCrop: "center" },
      { key: "photo05", label: "Foto 05 \u2014 Kolase Grid A", hint: "Grid cerita bagian tengah", supportsCrop: true, defaultCrop: "center" },
      { key: "photo06", label: "Foto 06 \u2014 Kolase Grid B", hint: "Muncul di Part 1 & Part 2", supportsCrop: true, defaultCrop: "top" },
      { key: "photo07", label: "Foto 07 \u2014 Polaroid A", hint: "Frame polaroid miring", supportsCrop: true, defaultCrop: "center" },
      { key: "photo08", label: "Foto 08 \u2014 Polaroid B", hint: "Frame polaroid & finale", supportsCrop: true, defaultCrop: "top" },
      { key: "photo09", label: "Foto 09 \u2014 Flash Cut A", hint: "Transisi beat cepat", supportsCrop: true, defaultCrop: "center" },
      { key: "photo10", label: "Foto 10 \u2014 Spotlight", hint: "Babak Now Playing", supportsCrop: true, defaultCrop: "top" },
      { key: "photo11", label: "Foto 11 \u2014 Memory Lane", hint: "Babak menuju penutup", supportsCrop: true, defaultCrop: "top" },
      { key: "photo12", label: "Foto 12 \u2014 Penutup Film", hint: "Muncul saat fade akhir", supportsCrop: true, defaultCrop: "top" }
    ],
    textFields: [
      { key: "recipientName", label: "Nama Utama / Top Artist", placeholder: "Contoh: Nama Pasangan", type: "text", maxLength: 36, group: "Profil Wrapped" },
      { key: "birthdayDate", label: "Tanggal / Edisi Tahun", placeholder: "Contoh: 01 JANUARI 2027", type: "text", maxLength: 32, group: "Profil Wrapped" },
      { key: "closingMessage", label: "Catatan Penutup Film", placeholder: "Tulis surat pendek untuk akhir video...", type: "textarea", maxLength: 280, group: "Penutup" }
    ],
    scenes: [
      { id: "w1", code: "01", label: "Wrapped Intro", timeSec: 0, description: "Story bar + statistik pembuka ala Wrapped" },
      { id: "w2", code: "02", label: "Fast Montage", timeSec: 13.5, description: "Potongan foto cepat mengikuti tempo lagu" },
      { id: "w3", code: "03", label: "Now Playing", timeSec: 26.8, description: "Pemutar musik interaktif + lirik berjalan" },
      { id: "w4", code: "04", label: "Floral Memory", timeSec: 41, description: "Bingkai bunga dan kilas balik foto" },
      { id: "w5", code: "05", label: "Movie Ending", timeSec: 54, description: "Kartu ucapan panjang + fade-to-black sinematik" }
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo01: "/samples/teh-hijau/teh-hijau-1.jpg",
        photo02: "/samples/teh-hijau/teh-hijau-2.jpg",
        photo03: "/samples/teh-hijau/teh-hijau-3.jpg",
        photo04: "/samples/generic/blossom-sky.jpg",
        photo05: "/samples/teh-hijau/teh-hijau-1.jpg",
        photo06: "/samples/teh-hijau/teh-hijau-2.jpg",
        photo07: "/samples/teh-hijau/teh-hijau-3.jpg",
        photo08: "/samples/generic/blossom-sky.jpg",
        photo09: "/samples/teh-hijau/teh-hijau-1.jpg",
        photo10: "/samples/teh-hijau/teh-hijau-2.jpg",
        photo11: "/samples/teh-hijau/teh-hijau-3.jpg",
        photo12: "/samples/generic/blossom-sky.jpg"
      },
      crops: {},
      stickerMasks: {},
      texts: {
        recipientName: "Nama Pasangan",
        birthdayDate: "01 JANUARI 2027",
        closingMessage: "Terima kasih sudah jadi tokoh utama paling hangat sepanjang tahun ini. Selamat merayakan babak berikutnya."
      },
      colors: {},
      audioUrl: "/samples/audio/dawn-piano-65s.mp3",
      audioFileName: "dawn-piano-65s.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "1080p60",
      selectedAspect: "9:16",
      stickerMode: "diecut",
      stickerFraming: "upper",
      calendarDay: 1
    }
  },
  "teh-hijau-edit": {
    slug: "teh-hijau-edit",
    tabs: BASE_TABS,
    supportsStickerMode: true,
    mediaSlots: [
      { key: "photo1", label: "Slot 01 \u2014 Polaroid Kiri", hint: "Muncul di scene Dual Polaroid & Kolase", supportsStickerAI: true, supportsCrop: true, defaultCrop: "center" },
      { key: "photo2", label: "Slot 02 \u2014 Printer Slot & Polaroid Kanan", hint: "Keluar dari slot printer + kolase utama", supportsStickerAI: true, supportsCrop: true, defaultCrop: "center" },
      { key: "photo3", label: "Slot 03 \u2014 Layar Digicam Penutup", hint: "Tampil di viewfinder kamera silver outro", supportsStickerAI: true, supportsCrop: true, defaultCrop: "center" }
    ],
    textFields: [
      { key: "songTitle", label: "Judul Lagu / Stiker Header", placeholder: "Contoh: TEH HIJAU \u2014 TULUS", type: "text", maxLength: 40, group: "Teks Lirik & Stiker" },
      { key: "watermarkTag", label: "Tag Akun / Watermark Kamera", placeholder: "Contoh: @studio.kamu", type: "text", maxLength: 28, group: "Teks Lirik & Stiker" },
      { key: "lyricHook", label: "Lirik Drop Utama", placeholder: "Contoh: MUNGKIN!", type: "text", maxLength: 24, group: "Teks Lirik & Stiker" }
    ],
    colorFields: [
      { key: "matchaColor", label: "Warna Aksen Utama", swatches: ["#6A9E5B", "#FF4D00", "#2E6BE6", "#D99B16", "#18191B"] },
      { key: "creamBg", label: "Warna Kertas Grid", swatches: ["#FAF6EE", "#F4F4F0", "#FFF3D6", "#EBF3EA"] },
      { key: "stampColor", label: "Warna Stempel & Badge", swatches: ["#E04F3E", "#FF4D00", "#1D39C4", "#0F766E"] }
    ],
    scenes: [
      { id: "t1", code: "01", label: "Kaca Pembesar", timeSec: 0, description: "Ilustrasi gelas matcha + kaca pembesar" },
      { id: "t2", code: "02", label: "Roda Siklus", timeSec: 4.3, description: "Roda siklus berputar + stiker daun teh" },
      { id: "t3", code: "03", label: "Drop Mungkin!", timeSec: 9, description: "Sunburst drop + teks outline tebal" },
      { id: "t4", code: "04", label: "Dual Polaroid", timeSec: 10.6, description: "Dua polaroid berstempel goyang" },
      { id: "t5", code: "05", label: "Printer Slot", timeSec: 13, description: "Foto keluar dari mesin printer instan" },
      { id: "t6", code: "06", label: "Kolase 3 Foto", timeSec: 15.4, description: "Kolase 3 foto + stiker hati gembok" },
      { id: "t7", code: "07", label: "Digicam Outro", timeSec: 18.4, description: "Frame kamera digital perak 2000-an" }
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo1: "/samples/teh-hijau/teh-hijau-1.jpg",
        photo2: "/samples/teh-hijau/teh-hijau-2.jpg",
        photo3: "/samples/teh-hijau/teh-hijau-3.jpg"
      },
      crops: { photo1: "center", photo2: "center", photo3: "center" },
      stickerMasks: {},
      texts: {
        songTitle: "TEH HIJAU \u2014 TULUS",
        watermarkTag: "@nishiro.studio",
        lyricHook: "MUNGKIN!"
      },
      colors: {
        matchaColor: "#6A9E5B",
        creamBg: "#FAF6EE",
        stampColor: "#E04F3E"
      },
      audioUrl: "/samples/audio/teh-hijau-20s.mp3",
      audioFileName: "teh-hijau-20s.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "1080p60",
      selectedAspect: "9:16",
      stickerMode: "diecut",
      stickerFraming: "upper",
      calendarDay: 12
    }
  },
  "sticker-beat-drop": {
    slug: "sticker-beat-drop",
    tabs: BASE_TABS,
    supportsStickerMode: true,
    supportsCalendarDate: true,
    mediaSlots: [
      { key: "sticker1", label: "Stiker 01 \u2014 Foto Pantun Awal", hint: "Otomatis dipotong outline putih", supportsStickerAI: true, supportsCrop: true, defaultCrop: "top" },
      { key: "sticker2", label: "Stiker 02 \u2014 Foto Printer Drop", hint: "Keluar dari slot saat beat masuk", supportsStickerAI: true, supportsCrop: true, defaultCrop: "top" },
      { key: "sticker3", label: "Stiker 03 \u2014 Foto Digicam", hint: "Kolase akhir di layar kamera", supportsStickerAI: true, supportsCrop: true, defaultCrop: "center" }
    ],
    textFields: [
      { key: "monthLabel", label: "Bulan Kalender", placeholder: "Contoh: DESEMBER", type: "text", maxLength: 18, group: "Scene Kalender" },
      { key: "hookText", label: "Kata Klimaks Beat Drop", placeholder: "Contoh: DATANG!", type: "text", maxLength: 20, group: "Beat Drop" },
      { key: "stampText", label: "Teks Stempel", placeholder: "Contoh: LAGI", type: "text", maxLength: 12, group: "Beat Drop" },
      { key: "cameraTag", label: "Label Kamera", placeholder: "Contoh: DSC_0001", type: "text", maxLength: 18, group: "Outro Digicam" }
    ],
    colorFields: [
      { key: "sunburstColor", label: "Warna Sunburst Beat", swatches: ["#FFD426", "#FF4D00", "#A3E635", "#60A5FA"] }
    ],
    scenes: [
      { id: "b1", code: "01", label: "Sumur & Bebek", timeSec: 0, description: "Ilustrasi vektor pembuka" },
      { id: "b2", code: "02", label: "Kalender", timeSec: 6, description: "Lingkari tanggal pilihanmu" },
      { id: "b3", code: "03", label: "Beat Drop", timeSec: 9.5, description: "Stiker die-cut goyang mengikuti beat" },
      { id: "b4", code: "04", label: "Digicam Finale", timeSec: 15, description: "Tutup dengan frame kamera retro" }
    ],
    renderPresets: [
      { id: "1080x1350", label: "4:5 Feed HD", resolution: "1080 \xD7 1350", fpsLabel: "60 FPS", badge: "REKOMENDASI" },
      { id: "1440x1800", label: "4:5 2K Master", resolution: "1440 \xD7 1800", fpsLabel: "60 FPS", badge: "PRO" },
      { id: "draft540", label: "Fast Draft 540p", resolution: "540 \xD7 675", fpsLabel: "30 FPS \xB7 Kilat", badge: "KILAT" }
    ],
    defaults: {
      media: {
        sticker1: "/samples/teh-hijau/teh-hijau-1.jpg",
        sticker2: "/samples/teh-hijau/teh-hijau-2.jpg",
        sticker3: "/samples/teh-hijau/teh-hijau-3.jpg"
      },
      crops: { sticker1: "top", sticker2: "top", sticker3: "center" },
      stickerMasks: {},
      texts: {
        monthLabel: "DESEMBER",
        hookText: "DATANG!",
        stampText: "LAGI",
        cameraTag: "DSC_0026"
      },
      colors: {
        sunburstColor: "#FFD426"
      },
      audioUrl: "/samples/audio/teh-hijau-20s.mp3",
      audioFileName: "beat-drop-pantun.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "1080x1350",
      selectedAspect: "4:5",
      stickerMode: "diecut",
      stickerFraming: "upper",
      calendarDay: 12
    }
  },
  "rekap-tahun-dual": {
    slug: "rekap-tahun-dual",
    tabs: BASE_TABS,
    mediaSlots: [
      { key: "recap1", label: "Momen 01 \u2014 Awal Tahun", hint: "Slide pembuka rekap", supportsCrop: true, defaultCrop: "center" },
      { key: "recap2", label: "Momen 02 \u2014 Liburan", hint: "Polaroid loop 1", supportsCrop: true, defaultCrop: "center" },
      { key: "recap3", label: "Momen 03 \u2014 Favorit", hint: "Polaroid loop 2", supportsCrop: true, defaultCrop: "top" },
      { key: "recap4", label: "Momen 04 \u2014 Tongkrongan", hint: "Kolase horizontal/vertikal", supportsCrop: true, defaultCrop: "center" },
      { key: "recap5", label: "Momen 05 \u2014 Pencapaian", hint: "Spotlight teks 3D", supportsCrop: true, defaultCrop: "top" },
      { key: "recap6", label: "Momen 06 \u2014 Akhir Tahun", hint: "Penutup Rekap 2026", supportsCrop: true, defaultCrop: "top" }
    ],
    textFields: [
      { key: "recapTitle", label: "Judul Rekap Utama", placeholder: "Contoh: REKAP 2026", type: "text", maxLength: 24, group: "Header Rekap" },
      { key: "recapSub", label: "Subjudul / Nama Kamu", placeholder: "Contoh: DIRANGKUM OLEH RAKA", type: "text", maxLength: 36, group: "Header Rekap" },
      { key: "closingMessage", label: "Pesan Tahun Baru", placeholder: "Terima kasih 2026...", type: "textarea", maxLength: 180, group: "Penutup" }
    ],
    colorFields: [
      { key: "accentColor", label: "Warna Aksen Teks", swatches: ["#FF4D00", "#2E6BE6", "#00A859", "#D99B16"] }
    ],
    scenes: [
      { id: "r1", code: "01", label: "Title Card", timeSec: 0, description: "Tipografi tahun raksasa + countdown" },
      { id: "r2", code: "02", label: "Auto Loop", timeSec: 6.5, description: "Polaroid meluncur sinkron beat" },
      { id: "r3", code: "03", label: "Highlight Reel", timeSec: 14, description: "Montase 6 momen terbaik" },
      { id: "r4", code: "04", label: "Outro 2027", timeSec: 21.5, description: "Pesan penutup dual rasio" }
    ],
    renderPresets: [
      { id: "9:16-1080", label: "TikTok / Reels 9:16", resolution: "1080 \xD7 1920", fpsLabel: "60 FPS", badge: "VERTIKAL" },
      { id: "16:9-1080", label: "YouTube / TV 16:9", resolution: "1920 \xD7 1080", fpsLabel: "60 FPS", badge: "LANDSCAPE" }
    ],
    defaults: {
      media: {
        recap1: "/samples/teh-hijau/teh-hijau-1.jpg",
        recap2: "/samples/teh-hijau/teh-hijau-2.jpg",
        recap3: "/samples/teh-hijau/teh-hijau-3.jpg",
        recap4: "/samples/generic/blossom-sky.jpg",
        recap5: "/samples/teh-hijau/teh-hijau-1.jpg",
        recap6: "/samples/teh-hijau/teh-hijau-2.jpg"
      },
      crops: {},
      stickerMasks: {},
      texts: {
        recapTitle: "REKAP 2026",
        recapSub: "DIRANGKUM OLEH STUDIO KAMU",
        closingMessage: "Semua tawa, perjalanan, dan pelajaran terbaik tahun ini tersimpan rapi di sini."
      },
      colors: {
        accentColor: "#FF4D00"
      },
      audioUrl: "/samples/audio/dawn-piano-65s.mp3",
      audioFileName: "year-recap-anthem.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "9:16-1080",
      selectedAspect: "9:16",
      stickerMode: "rounded",
      stickerFraming: "upper",
      calendarDay: 31
    }
  },
  "retro-cassette-1x1": {
    slug: "retro-cassette-1x1",
    tabs: BASE_TABS,
    mediaSlots: [
      { key: "photo1", label: "Foto 01 \u2014 35mm Slide Pembuka", hint: "Muncul di kartu slide film 35mm dengan klip kertas", supportsCrop: true, defaultCrop: "center" },
      { key: "photo2", label: "Foto 02 \u2014 Kaset Flip & Rating 10/10", hint: "Momen terbaik dengan stempel 10/10 RATED", supportsCrop: true, defaultCrop: "center" },
      { key: "photo3", label: "Foto 03 \u2014 Burst Kolase A", hint: "Polaroid kiri saat burst cepat bertiga", supportsCrop: true, defaultCrop: "center" },
      { key: "photo4", label: "Foto 04 \u2014 Burst Kolase B", hint: "Polaroid kanan saat burst cepat bertiga", supportsCrop: true, defaultCrop: "center" },
      { key: "photo5", label: "Foto 05 \u2014 Burst Kolase C", hint: "Polaroid utama di akhir burst cepat", supportsCrop: true, defaultCrop: "center" },
      { key: "photo6", label: "Foto 06 \u2014 Duet Selotip (Kiri)", hint: 'Dipasangkan dengan kata "ber" sebelum disatukan selotip', supportsCrop: true, defaultCrop: "center" },
      { key: "photo7", label: "Foto 07 \u2014 Duet Selotip (Kanan)", hint: 'Dipasangkan dengan kata "temu" & disambung selotip kertas', supportsCrop: true, defaultCrop: "center" },
      { key: "photo8", label: "Foto 08 \u2014 Penutup Vinyl & Kalender", hint: "Polaroid penutup di samping kalender FULL WEEK", supportsCrop: true, defaultCrop: "center" }
    ],
    textFields: [
      { key: "watermarkTag", label: "Tag Kreator / Watermark", placeholder: "@nishiro.studio", type: "text", maxLength: 32, group: "Identitas Kaset" }
    ],
    colorFields: [
      {
        key: "accentColor",
        label: "Warna Burgundy Kaset & Aksen",
        swatches: ["#8E1A2A", "#1E3A5F", "#2E5C3E", "#B45309", "#18191B"]
      },
      {
        key: "paperBg",
        label: "Warna Kertas Grid Vintage",
        swatches: ["#EFE7D6", "#F7F1E5", "#E8E2D5", "#FFFDF8"]
      }
    ],
    scenes: [
      { id: "rc1", code: "CH-01", label: "Vinyl Sleeve", timeSec: 0, description: "Piringan hitam keluar dari sleeve burgundy + VU meter & Walkman" },
      { id: "rc2", code: "CH-02", label: "35mm Slide", timeSec: 3.3, description: 'Lirik "Kok masih..." & kartu slide film 35mm dengan klip kertas' },
      { id: "rc3", code: "CH-03", label: "Grid & 10/10", timeSec: 9.3, description: "Kaset C-60 3D flip + stempel 10/10 RATED di atas kertas sobek" },
      { id: "rc4", code: "CH-04", label: "Red Thread", timeSec: 16, description: "Benang merah menyusuri kata kunci & garis bawah ganda" },
      { id: "rc5", code: "CH-05", label: "Polaroid Burst", timeSec: 19.2, description: "Tiga polaroid muncul beruntun mengikuti ketukan beat" },
      { id: "rc6", code: "CH-06", label: 'Tape "ber-temu"', timeSec: 23.5, description: 'Selotip kertas menyatukan dua foto menjadi "bertemu"' },
      { id: "rc7", code: "CH-07", label: "Full Week Cal", timeSec: 26, description: "Kalender 7 hari & stempel FULL WEEK dengan coretan hati" },
      { id: "rc8", code: "CH-08", label: "Outro Vinyl", timeSec: 27.3, description: "Penutup piringan hitam & kartu arsip @watermark" }
    ],
    renderPresets: [
      { id: "1080x1080", label: "1:1 Square HD", resolution: "1080 \xD7 1080", fpsLabel: "60 FPS \xB7 High Bitrate", badge: "REKOMENDASI" },
      { id: "1620x1620", label: "1:1 Master 1.5K", resolution: "1620 \xD7 1620", fpsLabel: "60 FPS \xB7 Ultra Crisp", badge: "PRO" },
      { id: "draft540", label: "Fast Draft 540\xD7540", resolution: "540 \xD7 540", fpsLabel: "60 FPS \xB7 Render Kilat", badge: "HEMAT WAKTU" }
    ],
    defaults: {
      media: {
        photo1: "/samples/retro-cassette/tpl_01.jpg",
        photo2: "/samples/retro-cassette/tpl_02.jpg",
        photo3: "/samples/retro-cassette/tpl_03.jpg",
        photo4: "/samples/retro-cassette/tpl_04.jpg",
        photo5: "/samples/retro-cassette/tpl_05.jpg",
        photo6: "/samples/retro-cassette/tpl_06.jpg",
        photo7: "/samples/retro-cassette/tpl_07.jpg",
        photo8: "/samples/retro-cassette/tpl_08.jpg"
      },
      crops: {},
      stickerMasks: {},
      texts: {
        watermarkTag: "@nishiro.studio"
      },
      colors: {
        accentColor: "#8E1A2A",
        paperBg: "#EFE7D6"
      },
      audioUrl: "/samples/audio/kok-masih-rindu-30s.mp3",
      audioFileName: "kok-masih-rindu-30s.mp3 (Bawaan)",
      audioStartSec: 0,
      renderPresetId: "1080x1080",
      selectedAspect: "1:1",
      stickerMode: "rounded",
      stickerFraming: "upper",
      calendarDay: 7
    }
  }
};
function getSchemaBySlug(slug) {
  return TEMPLATE_SCHEMAS[slug];
}
function getSchemaOrFallback(offer) {
  if (TEMPLATE_SCHEMAS[offer.slug]) {
    return TEMPLATE_SCHEMAS[offer.slug];
  }
  return {
    slug: offer.slug,
    tabs: BASE_TABS,
    mediaSlots: [
      { key: "photo1", label: "Foto Utama 01", hint: "Foto pembuka di awal video", supportsCrop: true, defaultCrop: "center" },
      { key: "photo2", label: "Foto Kedua 02", hint: "Foto transisi tengah video", supportsCrop: true, defaultCrop: "center" },
      { key: "photo3", label: "Foto Penutup 03", hint: "Foto frame terakhir", supportsCrop: true, defaultCrop: "center" }
    ],
    textFields: [
      { key: "songTitle", label: "Judul Lagu / Subjudul", placeholder: offer.defaultAudioTitle, type: "text", maxLength: 42, group: "Teks Utama" },
      { key: "watermarkTag", label: "Tag Kreator / Watermark", placeholder: "@username", type: "text", maxLength: 32, group: "Teks Utama" }
    ],
    colorFields: [
      { key: "accentColor", label: "Warna Aksen", swatches: ["#FF4D00", "#6A9E5B", "#2E6BE6", "#18191B"] }
    ],
    scenes: [
      { id: "s1", code: "CH-01", label: "Opening Scene", timeSec: 0, description: "Visual pembuka preset" },
      { id: "s2", code: "CH-02", label: "Mid Transition", timeSec: Math.round(offer.durationSec * 0.45), description: "Transisi tengah video" },
      { id: "s3", code: "CH-03", label: "Ending Scene", timeSec: Math.round(offer.durationSec * 0.8), description: "Frame penutup" }
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo1: offer.posterImage || "/samples/teh-hijau/teh-hijau-1.jpg",
        photo2: "/samples/teh-hijau/teh-hijau-2.jpg",
        photo3: "/samples/teh-hijau/teh-hijau-3.jpg"
      },
      crops: {},
      stickerMasks: {},
      texts: {
        songTitle: offer.name,
        watermarkTag: "@nishiro.studio"
      },
      colors: {
        accentColor: "#FF4D00"
      },
      audioUrl: offer.defaultAudio || "/samples/audio/teh-hijau-20s.mp3",
      audioFileName: offer.defaultAudioTitle || "Default Studio Track",
      audioStartSec: 0,
      renderPresetId: "1080p60",
      selectedAspect: offer.aspectRatio || "9:16",
      stickerMode: "rounded",
      stickerFraming: "upper",
      calendarDay: 1
    }
  };
}

// server/db.ts
ensureServerDirectories();
var db = new DatabaseSync(path2.join(SERVER_DATA_DIR, "nishiro.db"));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    avatar_initials TEXT NOT NULL,
    avatar_url TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS owned_orders (
    order_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    slug TEXT NOT NULL,
    remaining_quota INTEGER NOT NULL,
    total_quota INTEGER NOT NULL,
    purchased_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    config_json TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    target_order_id TEXT,
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL,
    unique_code INTEGER NOT NULL,
    total_paid INTEGER NOT NULL,
    status TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'sandbox',
    provider_ref TEXT,
    qr_string TEXT,
    rrn_claim TEXT,
    created_at TEXT NOT NULL,
    paid_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS render_jobs (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    slug TEXT NOT NULL,
    preset_name TEXT NOT NULL,
    engine TEXT NOT NULL,
    resolution TEXT NOT NULL,
    fps_label TEXT NOT NULL,
    render_preset_id TEXT NOT NULL,
    test_clip INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    stage TEXT NOT NULL DEFAULT 'Dalam antrean',
    current_frame INTEGER NOT NULL DEFAULT 0,
    total_frames INTEGER NOT NULL DEFAULT 0,
    eta_sec INTEGER NOT NULL DEFAULT 0,
    output_file TEXT,
    error_message TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT,
    FOREIGN KEY (order_id) REFERENCES owned_orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS catalog_presets (
    slug TEXT PRIMARY KEY,
    data_json TEXT NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
`);
try {
  db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT");
} catch {
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [salt, originalHash] = stored.split(":");
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, "hex");
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}
function makeInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "FD";
}
function cloneDefaultConfig(slug) {
  const schema = getSchemaBySlug(slug);
  if (!schema) {
    return {
      media: {},
      crops: {},
      stickerMasks: {},
      texts: {},
      colors: {},
      audioUrl: "",
      audioFileName: "Default Audio",
      audioStartSec: 0,
      renderPresetId: "1080p60",
      selectedAspect: "9:16",
      stickerMode: "diecut",
      stickerFraming: "upper",
      calendarDay: 12
    };
  }
  return JSON.parse(JSON.stringify(schema.defaults));
}
function seedInitialData() {
  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM users").get();
  if (Number(countRow?.cnt ?? 0) > 0) return;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "usr_admin_01",
    "Admin NISHIRO STUDIO",
    "admin@nishiro.studio",
    hashPassword("admin123"),
    "admin",
    "NS",
    now
  );
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "usr_demo_01",
    "Kreator Demo",
    "kreator@nishiro.studio",
    hashPassword("demo123"),
    "user",
    "KD",
    now
  );
  const tehConfig = cloneDefaultConfig("teh-hijau-edit");
  db.prepare(
    `INSERT INTO owned_orders (order_id, user_id, slug, remaining_quota, total_quota, purchased_at, updated_at, config_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "ORD-DEMO-01",
    "usr_demo_01",
    "teh-hijau-edit",
    3,
    3,
    now,
    now,
    JSON.stringify(tehConfig)
  );
  db.prepare(
    `INSERT INTO transactions (id, code, user_id, type, target_order_id, items_json, subtotal, discount, unique_code, total_paid, status, provider, provider_ref, created_at, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "tx_demo_01",
    "NS-202612-001",
    "usr_demo_01",
    "preset",
    null,
    JSON.stringify([{ slug: "teh-hijau-edit", name: "Teh Hijau Lyric Edit", price: 15e3 }]),
    15e3,
    0,
    142,
    15142,
    "LUNAS",
    "sandbox",
    "SBX-SEED-001",
    now,
    now
  );
}
if (ALLOW_DEMO_LOGIN) {
  seedInitialData();
}
function mapUserRow(row) {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role === "admin" ? "admin" : "user",
    avatarInitials: String(row.avatar_initials),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : void 0
  };
}
function mapRenderJobRow(row) {
  const id = String(row.id);
  const slug = String(row.slug);
  const status = String(row.status);
  const outputFile = row.output_file ? String(row.output_file) : "";
  const isExternalUrl = /^https?:\/\//i.test(outputFile);
  const externalDownloadUrl = isExternalUrl && outputFile.includes("/storage/v1/object/") ? `${outputFile}${outputFile.includes("?") ? "&" : "?"}download=${encodeURIComponent(`${slug}-${id}.mp4`)}` : outputFile;
  return {
    id,
    orderId: String(row.order_id),
    slug,
    presetName: String(row.preset_name),
    engine: String(row.engine),
    resolution: String(row.resolution),
    fpsLabel: String(row.fps_label),
    createdAt: String(row.created_at),
    expiresAt: row.expires_at ? String(row.expires_at) : String(row.created_at),
    downloadUrl: outputFile ? isExternalUrl ? externalDownloadUrl : `/api/cloud/jobs/${id}/download` : "",
    streamUrl: outputFile ? isExternalUrl ? outputFile : `/storage/renders/${outputFile}` : "",
    status,
    progress: Number(row.progress ?? 0),
    stage: String(row.stage ?? ""),
    currentFrame: Number(row.current_frame ?? 0),
    totalFrames: Number(row.total_frames ?? 0),
    etaSec: Number(row.eta_sec ?? 0),
    errorMessage: row.error_message ? String(row.error_message) : void 0
  };
}

// server/services/sessionToken.ts
import crypto2 from "node:crypto";
function hmacSign(data) {
  return crypto2.createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
}
function signSessionCookie(user, ttlMs = 7 * 24 * 60 * 60 * 1e3) {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarInitials: user.avatarInitials,
    avatarUrl: user.avatarUrl,
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = hmacSign(encoded);
  return `${encoded}.${sig}`;
}
function verifySessionCookie(token) {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;
  const expected = hmacSign(encoded);
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto2.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed?.id || !parsed?.email || typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    const email = String(parsed.email).trim().toLowerCase();
    const isAdmin = ADMIN_EMAILS.has(email) || ALLOW_DEMO_LOGIN && parsed.role === "admin";
    return {
      id: String(parsed.id),
      name: String(parsed.name || email),
      email,
      role: isAdmin ? "admin" : "user",
      avatarInitials: String(parsed.avatarInitials || "NS"),
      avatarUrl: parsed.avatarUrl ? String(parsed.avatarUrl) : void 0
    };
  } catch {
    return null;
  }
}

// server/middleware/auth.ts
var SESSION_COOKIE_NAME = "fd_session";
function attachUser(req, _res, next) {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const token = typeof cookieToken === "string" && cookieToken ? cookieToken : bearerToken;
  if (!token) {
    return next();
  }
  const signedUser = verifySessionCookie(token);
  if (signedUser) {
    try {
      db.prepare(
        `INSERT OR IGNORE INTO users (id, name, email, password_hash, role, avatar_initials, avatar_url, created_at)
         VALUES (?, ?, ?, 'signed-session-placeholder', ?, ?, ?, ?)`
      ).run(
        signedUser.id,
        signedUser.name,
        signedUser.email,
        signedUser.role,
        signedUser.avatarInitials || makeInitials(signedUser.name),
        signedUser.avatarUrl ?? null,
        (/* @__PURE__ */ new Date()).toISOString()
      );
    } catch {
    }
    req.user = signedUser;
    req.sessionToken = token;
    return next();
  }
  const row = db.prepare(
    `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
  ).get(token, (/* @__PURE__ */ new Date()).toISOString());
  if (row) {
    req.user = mapUserRow(row);
    req.sessionToken = token;
  }
  next();
}
function requireAuth(req, res, next) {
  if (!req.user) {
    res.status(401).json({ error: "Silakan masuk ke akun terlebih dahulu." });
    return;
  }
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user) {
    res.status(401).json({ error: "Silakan masuk sebagai Admin." });
    return;
  }
  if (req.user.role !== "admin") {
    res.status(403).json({ error: "Akses khusus Admin NISHIRO STUDIO." });
    return;
  }
  next();
}

// server/routes/admin.ts
import crypto7 from "node:crypto";
import { Router } from "express";
import multer from "multer";

// server/services/catalogStore.ts
import crypto3 from "node:crypto";
import fs2 from "node:fs";
import path3 from "node:path";
function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}
function supabaseHeaders(extra) {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra ?? {}
  };
}
function parseOffer(raw) {
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!obj || typeof obj.slug !== "string" || typeof obj.name !== "string") return null;
    return obj;
  } catch {
    return null;
  }
}
async function fetchOverrideRows() {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/catalog_presets?select=slug,data_json,is_deleted,updated_at`,
        {
          headers: supabaseHeaders({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        return await resp.json();
      }
    } catch {
    }
  }
  return db.prepare("SELECT slug, data_json, is_deleted, updated_at FROM catalog_presets").all();
}
async function listCatalog() {
  const rows = await fetchOverrideRows();
  const bySlug = /* @__PURE__ */ new Map();
  for (const row of rows) {
    bySlug.set(String(row.slug), row);
  }
  const builtInSlugs = new Set(TEMPLATE_CATALOG.map((item) => item.slug));
  const merged = [];
  for (const base of TEMPLATE_CATALOG) {
    const override = bySlug.get(base.slug);
    if (override) {
      if (override.is_deleted === 1 || override.is_deleted === true) continue;
      const parsed = parseOffer(override.data_json);
      merged.push(parsed ? { ...base, ...parsed, slug: base.slug } : base);
    } else {
      merged.push(base);
    }
  }
  const customItems = [];
  for (const row of rows) {
    const slug = String(row.slug);
    if (slug.startsWith("__")) continue;
    if (builtInSlugs.has(slug)) continue;
    if (row.is_deleted === 1 || row.is_deleted === true) continue;
    const parsed = parseOffer(row.data_json);
    if (parsed) {
      customItems.push({ offer: parsed, updatedAt: String(row.updated_at || "") });
    }
  }
  customItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return [...customItems.map((c) => c.offer), ...merged];
}
async function getCatalogOfferBySlug(slug) {
  const all = await listCatalog();
  return all.find((item) => item.slug === slug);
}
function normalizePresetPayload(input) {
  const rawSlug = String(input.slug || input.name).toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  const slug = rawSlug || `preset-${Date.now()}`;
  const builtIn = TEMPLATE_CATALOG.find((item) => item.slug === slug);
  const durationSec = Math.max(
    5,
    Math.min(180, Number(input.durationSec ?? builtIn?.durationSec ?? 20))
  );
  const fps = Math.max(24, Math.min(60, Number(input.fps ?? builtIn?.fps ?? 60)));
  const aspectRatio = input.aspectRatio === "4:5" || input.aspectRatio === "16:9" || input.aspectRatio === "1:1" || input.aspectRatio === "9:16" ? input.aspectRatio : builtIn?.aspectRatio ?? "9:16";
  const aspectLabel = String(
    input.aspectLabel || builtIn?.aspectLabel || (aspectRatio === "4:5" ? "4:5 Feed" : aspectRatio === "16:9" ? "16:9 Landscape" : aspectRatio === "1:1" ? "1:1 Square" : "9:16 TikTok")
  ).trim();
  const defaultW = aspectRatio === "16:9" ? 1920 : 1080;
  const defaultH = aspectRatio === "4:5" ? 1350 : aspectRatio === "16:9" || aspectRatio === "1:1" ? 1080 : 1920;
  const width = Number(input.width ?? builtIn?.width ?? defaultW);
  const height = Number(input.height ?? builtIn?.height ?? defaultH);
  const price = Math.max(1e3, Math.round(Number(input.price)));
  const originalPrice = Math.max(price, Math.round(Number(input.originalPrice ?? builtIn?.originalPrice ?? price)));
  const discountPercent = originalPrice > price ? Math.round((originalPrice - price) / originalPrice * 100) : 0;
  const pills = Array.isArray(input.pills) ? input.pills.map((p) => String(p).trim()).filter(Boolean) : builtIn?.pills ?? ["60 FPS \xB7 HD", "Tanpa Watermark", "Edit Foto & Musik"];
  const category = input.category === "romantic" || input.category === "lyric" || input.category === "sticker" || input.category === "recap" ? input.category : builtIn?.category ?? "lyric";
  return {
    slug,
    code: String(input.code || builtIn?.code || "MOD-CUSTOM").trim(),
    remotionId: String(input.remotionId || builtIn?.remotionId || "TehHijauEdit").trim(),
    name: String(input.name).trim(),
    tagline: String(
      input.tagline || builtIn?.tagline || "Preset motion graphics 60 FPS siap edit & export."
    ).trim(),
    category,
    aspectLabel,
    aspectRatio,
    dualAspect: input.dualAspect !== void 0 ? Boolean(input.dualAspect) : builtIn?.dualAspect,
    width,
    height,
    fps,
    durationSec,
    totalFrames: Math.round(durationSec * fps),
    price,
    originalPrice,
    discountPercent,
    soldCount: input.soldCount !== void 0 && input.soldCount !== null && Number.isFinite(Number(input.soldCount)) ? Math.max(0, Math.round(Number(input.soldCount))) : builtIn?.soldCount ?? 0,
    defaultQuota: Math.max(1, Math.min(20, Math.round(Number(input.defaultQuota ?? builtIn?.defaultQuota ?? 3)))),
    previewVideo: String(
      input.previewVideo || builtIn?.previewVideo || "/previews/teh-hijau-edit.mp4"
    ).trim(),
    posterImage: String(
      input.posterImage || builtIn?.posterImage || "/previews/teh-hijau-edit.jpg"
    ).trim(),
    defaultAudio: String(
      input.defaultAudio || builtIn?.defaultAudio || "/samples/audio/teh-hijau-20s.mp3"
    ).trim(),
    defaultAudioTitle: String(
      input.defaultAudioTitle || builtIn?.defaultAudioTitle || "Default Studio Track"
    ).trim(),
    pills,
    hasStickerAI: input.hasStickerAI !== void 0 ? Boolean(input.hasStickerAI) : builtIn?.hasStickerAI,
    comingSoon: input.comingSoon !== void 0 ? Boolean(input.comingSoon) : false,
    promoEndIso: input.promoEndIso ?? builtIn?.promoEndIso,
    productType: input.productType === "digital_file" ? "digital_file" : input.productType === "cloud_editor" ? "cloud_editor" : builtIn?.productType ?? "cloud_editor",
    downloadUrl: typeof input.downloadUrl === "string" ? input.downloadUrl.trim() : builtIn?.downloadUrl ?? "",
    downloadInstructions: typeof input.downloadInstructions === "string" ? input.downloadInstructions.trim() : builtIn?.downloadInstructions ?? ""
  };
}
async function upsertCatalogPreset(offer) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db.prepare(
    `INSERT INTO catalog_presets (slug, data_json, is_deleted, updated_at)
     VALUES (?, ?, 0, ?)
     ON CONFLICT(slug) DO UPDATE SET data_json = excluded.data_json, is_deleted = 0, updated_at = excluded.updated_at`
  ).run(offer.slug, JSON.stringify(offer), now);
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/catalog_presets?on_conflict=slug`,
      {
        method: "POST",
        headers: supabaseHeaders({
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation"
        }),
        body: JSON.stringify({
          slug: offer.slug,
          data_json: offer,
          is_deleted: false,
          updated_at: now
        }),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal menyimpan preset ke Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }
  return offer;
}
async function deleteCatalogPreset(slug) {
  if (slug.startsWith("__")) return;
  const builtIn = TEMPLATE_CATALOG.find((item) => item.slug === slug);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (builtIn) {
    db.prepare(
      `INSERT INTO catalog_presets (slug, data_json, is_deleted, updated_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(slug) DO UPDATE SET data_json = excluded.data_json, is_deleted = 1, updated_at = excluded.updated_at`
    ).run(slug, JSON.stringify(builtIn), now);
    if (isSupabaseConfigured()) {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/catalog_presets?on_conflict=slug`,
        {
          method: "POST",
          headers: supabaseHeaders({
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=representation"
          }),
          body: JSON.stringify({
            slug,
            data_json: builtIn,
            is_deleted: true,
            updated_at: now
          }),
          signal: AbortSignal.timeout(8e3)
        }
      );
      if (!resp.ok) {
        const txt = await resp.text().catch(() => "");
        throw new Error(`Gagal menghapus preset di Supabase (${resp.status}): ${txt.slice(0, 140)}`);
      }
    }
    return;
  }
  db.prepare("DELETE FROM catalog_presets WHERE slug = ?").run(slug);
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/catalog_presets?slug=eq.${encodeURIComponent(slug)}`,
      {
        method: "DELETE",
        headers: supabaseHeaders(),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal menghapus preset kustom di Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }
}
async function restoreBuiltInPresets() {
  db.prepare(`DELETE FROM catalog_presets WHERE is_deleted = 1 AND slug NOT LIKE '__%'`).run();
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/catalog_presets?is_deleted=eq.true&slug=not.like.__*`,
      {
        method: "DELETE",
        headers: supabaseHeaders(),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal memulihkan preset di Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }
  return listCatalog();
}
function buildSafeObjectName(originalName) {
  const ext = path3.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, "") || ".bin";
  const base = path3.basename(originalName, path3.extname(originalName)).toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 32) || "preset-media";
  return `${Date.now()}-${crypto3.randomBytes(3).toString("hex")}-${base}${ext}`;
}
async function createSignedPresetUpload(originalName, _contentType) {
  if (!isSupabaseConfigured()) {
    return { mode: "proxy" };
  }
  const objectName = buildSafeObjectName(originalName);
  const resp = await fetch(
    `${SUPABASE_URL}/storage/v1/object/upload/sign/presets/${encodeURIComponent(objectName)}`,
    {
      method: "POST",
      headers: supabaseHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(8e3)
    }
  );
  if (!resp.ok) {
    return { mode: "proxy" };
  }
  const data = await resp.json();
  if (!data.url) {
    return { mode: "proxy" };
  }
  const signedUrl = data.url.startsWith("http") ? data.url : `${SUPABASE_URL}/storage/v1${data.url.startsWith("/") ? "" : "/"}${data.url}`;
  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/presets/${objectName}`;
  return { mode: "supabase_signed", signedUrl, publicUrl };
}
async function uploadPresetMedia(originalName, contentType, buffer) {
  const objectName = buildSafeObjectName(originalName);
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/storage/v1/object/presets/${encodeURIComponent(objectName)}`,
      {
        method: "POST",
        headers: supabaseHeaders({
          "Content-Type": contentType || "application/octet-stream",
          "x-upsert": "true"
        }),
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(12e4)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Upload ke Supabase Storage gagal (${resp.status}): ${txt.slice(0, 140)}`);
    }
    return {
      url: `${SUPABASE_URL}/storage/v1/object/public/presets/${objectName}`,
      storage: "supabase"
    };
  }
  fs2.mkdirSync(PRESETS_STORAGE_DIR, { recursive: true });
  fs2.writeFileSync(path3.join(PRESETS_STORAGE_DIR, objectName), buffer);
  return {
    url: `/storage/presets/${objectName}`,
    storage: "local"
  };
}
async function uploadOrderMedia(orderId, folder, originalName, contentType, buffer) {
  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, "") || "misc";
  const objectName = buildSafeObjectName(originalName);
  if (isSupabaseConfigured()) {
    const storagePath = `orders/${safeOrderId}/${folder}/${objectName}`;
    const resp = await fetch(
      `${SUPABASE_URL}/storage/v1/object/presets/${storagePath}`,
      {
        method: "POST",
        headers: supabaseHeaders({
          "Content-Type": contentType || "application/octet-stream",
          "x-upsert": "true"
        }),
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(12e4)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Upload media ke Supabase Storage gagal (${resp.status}): ${txt.slice(0, 140)}`);
    }
    return {
      url: `${SUPABASE_URL}/storage/v1/object/public/presets/${storagePath}`,
      storage: "supabase"
    };
  }
  const dir = path3.join(ORDERS_STORAGE_DIR, safeOrderId, folder);
  fs2.mkdirSync(dir, { recursive: true });
  fs2.writeFileSync(path3.join(dir, objectName), buffer);
  return {
    url: `/storage/orders/${safeOrderId}/${folder}/${objectName}`,
    storage: "local"
  };
}

// server/services/cloudRenderStore.ts
function supabaseHeaders2(extra) {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra ?? {}
  };
}
function mapSupabaseJobRow(row) {
  const mapped = mapRenderJobRow(row);
  return {
    ...mapped,
    userId: String(row.user_id ?? ""),
    renderPresetId: row.render_preset_id ? String(row.render_preset_id) : void 0,
    testClip: Boolean(row.test_clip),
    outputFile: row.output_file ? String(row.output_file) : void 0
  };
}
async function createCloudRenderJob(params) {
  try {
    db.prepare(
      `INSERT OR REPLACE INTO render_jobs (
        id, order_id, user_id, slug, preset_name, engine, resolution, fps_label,
        render_preset_id, test_clip, status, progress, stage, current_frame, total_frames, eta_sec, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0, ?, 0, ?, ?, ?)`
    ).run(
      params.id,
      params.orderId,
      params.userId,
      params.slug,
      params.presetName,
      params.engine,
      params.resolution,
      params.fpsLabel,
      params.renderPresetId,
      params.testClip ? 1 : 0,
      params.stage,
      params.totalFrames,
      params.etaSec,
      params.createdAt
    );
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/cloud_render_jobs`, {
      method: "POST",
      headers: supabaseHeaders2({
        "Content-Type": "application/json",
        Prefer: "return=representation"
      }),
      body: JSON.stringify({
        id: params.id,
        order_id: params.orderId,
        user_id: params.userId,
        slug: params.slug,
        preset_name: params.presetName,
        engine: params.engine,
        resolution: params.resolution,
        fps_label: params.fpsLabel,
        render_preset_id: params.renderPresetId,
        test_clip: params.testClip,
        status: "queued",
        progress: 0,
        stage: params.stage,
        current_frame: 0,
        total_frames: params.totalFrames,
        eta_sec: params.etaSec,
        created_at: params.createdAt
      }),
      signal: AbortSignal.timeout(8e3)
    });
    if (resp.ok) {
      const rows = await resp.json();
      if (rows[0]) return mapSupabaseJobRow(rows[0]);
    }
  }
  return {
    id: params.id,
    orderId: params.orderId,
    userId: params.userId,
    slug: params.slug,
    presetName: params.presetName,
    engine: params.engine,
    resolution: params.resolution,
    fpsLabel: params.fpsLabel,
    renderPresetId: params.renderPresetId,
    testClip: params.testClip,
    status: "queued",
    progress: 0,
    stage: params.stage,
    currentFrame: 0,
    totalFrames: params.totalFrames,
    etaSec: params.etaSec,
    createdAt: params.createdAt,
    expiresAt: params.createdAt,
    downloadUrl: "",
    streamUrl: ""
  };
}
async function updateCloudRenderJob(jobId, patch) {
  const localCols = [];
  const localVals = [];
  const supaBody = {};
  if (patch.status !== void 0) {
    localCols.push("status = ?");
    localVals.push(patch.status);
    supaBody.status = patch.status;
  }
  if (patch.progress !== void 0) {
    const p = Math.max(0, Math.min(100, Math.round(patch.progress)));
    localCols.push("progress = ?");
    localVals.push(p);
    supaBody.progress = p;
  }
  if (patch.stage !== void 0) {
    localCols.push("stage = ?");
    localVals.push(patch.stage);
    supaBody.stage = patch.stage;
  }
  if (patch.currentFrame !== void 0) {
    localCols.push("current_frame = ?");
    localVals.push(patch.currentFrame);
    supaBody.current_frame = patch.currentFrame;
  }
  if (patch.etaSec !== void 0) {
    const eta = Math.max(0, Math.round(patch.etaSec));
    localCols.push("eta_sec = ?");
    localVals.push(eta);
    supaBody.eta_sec = eta;
  }
  if (patch.outputFile !== void 0) {
    localCols.push("output_file = ?");
    localVals.push(patch.outputFile);
    supaBody.output_file = patch.outputFile;
  }
  if (patch.errorMessage !== void 0) {
    localCols.push("error_message = ?");
    localVals.push(patch.errorMessage);
    supaBody.error_message = patch.errorMessage;
  }
  if (patch.expiresAt !== void 0) {
    localCols.push("expires_at = ?");
    localVals.push(patch.expiresAt);
    supaBody.expires_at = patch.expiresAt;
  }
  if (localCols.length > 0) {
    try {
      localVals.push(jobId);
      db.prepare(`UPDATE render_jobs SET ${localCols.join(", ")} WHERE id = ?`).run(...localVals);
    } catch {
    }
  }
  if (isSupabaseConfigured() && Object.keys(supaBody).length > 0) {
    try {
      await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?id=eq.${encodeURIComponent(jobId)}`,
        {
          method: "PATCH",
          headers: supabaseHeaders2({ "Content-Type": "application/json" }),
          body: JSON.stringify(supaBody),
          signal: AbortSignal.timeout(8e3)
        }
      );
    } catch {
    }
  }
}
async function getCloudRenderJob(jobId) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?id=eq.${encodeURIComponent(jobId)}&limit=1`,
        {
          headers: supabaseHeaders2({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        if (rows[0]) return mapSupabaseJobRow(rows[0]);
      }
    } catch {
    }
  }
  const row = db.prepare("SELECT * FROM render_jobs WHERE id = ?").get(jobId);
  if (!row) return null;
  return mapSupabaseJobRow(row);
}
async function listCloudRenderJobsForOrder(orderId) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?order_id=eq.${encodeURIComponent(orderId)}&status=eq.completed&order=created_at.desc&limit=10`,
        {
          headers: supabaseHeaders2({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows2 = await resp.json();
        return rows2.map((r) => mapRenderJobRow(r)).filter((j) => Boolean(j.streamUrl));
      }
    } catch {
    }
  }
  const rows = db.prepare(
    `SELECT * FROM render_jobs WHERE order_id = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 10`
  ).all(orderId);
  return rows.map((r) => mapRenderJobRow(r)).filter((j) => Boolean(j.streamUrl));
}
async function listRecentCloudRenderJobs(limit = 30) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?order=created_at.desc&limit=${limit}`,
        {
          headers: supabaseHeaders2({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows2 = await resp.json();
        return rows2.map((r) => mapSupabaseJobRow(r));
      }
    } catch {
    }
  }
  const rows = db.prepare("SELECT * FROM render_jobs ORDER BY created_at DESC LIMIT ?").all(limit);
  return rows.map((r) => mapSupabaseJobRow(r));
}
async function countCompletedCloudRenderJobs() {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?select=id&status=eq.completed`,
        {
          headers: supabaseHeaders2({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        return rows.length;
      }
    } catch {
    }
  }
  const row = db.prepare(`SELECT COUNT(*) AS cnt FROM render_jobs WHERE status = 'completed'`).get();
  return Number(row?.cnt ?? 0);
}

// server/services/commerceStore.ts
import crypto4 from "node:crypto";
function supabaseHeaders3(extra) {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra ?? {}
  };
}
function parseJsonField(raw, fallback) {
  if (raw === null || raw === void 0) return fallback;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  return raw;
}
function mapStoredUser(row) {
  return {
    ...mapUserRow(row),
    passwordHash: String(row.password_hash ?? ""),
    createdAt: String(row.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
  };
}
function mapStoredTransaction(row) {
  return {
    id: String(row.id),
    code: String(row.code),
    userId: String(row.user_id),
    type: row.type === "quota" ? "quota" : "preset",
    targetOrderId: row.target_order_id ? String(row.target_order_id) : null,
    items: parseJsonField(row.items_json, []),
    subtotal: Number(row.subtotal ?? 0),
    discount: Number(row.discount ?? 0),
    uniqueCode: Number(row.unique_code ?? 0),
    totalPaid: Number(row.total_paid ?? 0),
    status: String(row.status) === "LUNAS" ? "LUNAS" : "PENDING",
    provider: String(row.provider ?? "qris_dynamic"),
    providerRef: row.provider_ref ? String(row.provider_ref) : null,
    qrString: row.qr_string ? String(row.qr_string) : void 0,
    rrnClaim: row.rrn_claim ? String(row.rrn_claim) : void 0,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    createdAt: String(row.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
  };
}
function mapStoredOrderBase(row) {
  const slug = String(row.slug);
  const fallbackOffer = getOfferBySlug(slug);
  const defaultCfg = fallbackOffer ? getSchemaOrFallback(fallbackOffer).defaults : {};
  return {
    orderId: String(row.order_id),
    userId: String(row.user_id),
    slug,
    remainingQuota: Number(row.remaining_quota ?? 0),
    totalQuota: Number(row.total_quota ?? 0),
    purchasedAt: String(row.purchased_at ?? (/* @__PURE__ */ new Date()).toISOString()),
    updatedAt: String(row.updated_at ?? (/* @__PURE__ */ new Date()).toISOString()),
    config: parseJsonField(row.config_json, defaultCfg),
    renderHistory: []
  };
}
function stripOrderUserId(order) {
  const { userId: _u, ...rest } = order;
  return rest;
}
function stripTxMeta(tx) {
  const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...rest } = tx;
  return rest;
}
function mirrorUserLocal(user) {
  try {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         role = excluded.role,
         avatar_initials = excluded.avatar_initials,
         avatar_url = excluded.avatar_url`
    ).run(
      user.id,
      user.name,
      user.email,
      user.passwordHash || "supabase-synced",
      user.role,
      user.avatarInitials,
      user.avatarUrl ?? null,
      user.createdAt
    );
  } catch {
  }
}
async function findUserByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/users?email=eq.${encodeURIComponent(normalized)}&limit=1`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        return rows[0] ? mapStoredUser(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(normalized);
  return row ? mapStoredUser(row) : null;
}
async function ensureUserPersisted(user) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const initials = user.avatarInitials || makeInitials(user.name);
  mirrorUserLocal({
    ...user,
    avatarInitials: initials,
    passwordHash: "signed-session-placeholder",
    createdAt: now
  });
  if (!isSupabaseConfigured()) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/users?on_conflict=id`, {
      method: "POST",
      headers: supabaseHeaders3({
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates"
      }),
      body: JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email.trim().toLowerCase(),
        password_hash: "signed-session-placeholder",
        role: user.role,
        avatar_initials: initials,
        avatar_url: user.avatarUrl ?? null,
        created_at: now
      }),
      signal: AbortSignal.timeout(6e3)
    });
  } catch {
  }
}
async function upsertGoogleUser(params) {
  const email = params.email.trim().toLowerCase();
  const initials = makeInitials(params.displayName);
  const existing = await findUserByEmail(email);
  if (existing) {
    const nextRole = params.isAdmin ? "admin" : existing.role;
    const updated = {
      ...existing,
      name: params.displayName,
      avatarUrl: params.avatarUrl ?? existing.avatarUrl,
      avatarInitials: initials,
      role: nextRole
    };
    mirrorUserLocal(updated);
    if (isSupabaseConfigured()) {
      try {
        await fetch(
          `${SUPABASE_URL}/rest/v1/users?id=eq.${encodeURIComponent(existing.id)}`,
          {
            method: "PATCH",
            headers: supabaseHeaders3({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              name: updated.name,
              avatar_url: updated.avatarUrl ?? null,
              role: updated.role,
              avatar_initials: updated.avatarInitials
            }),
            signal: AbortSignal.timeout(6e3)
          }
        );
      } catch {
      }
    }
    const { passwordHash: _p2, createdAt: _c2, ...demoUser2 } = updated;
    return demoUser2;
  }
  const userId = `usr_${crypto4.randomBytes(6).toString("hex")}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const pwHash = hashPassword(crypto4.randomBytes(32).toString("hex"));
  const created = {
    id: userId,
    name: params.displayName,
    email,
    role: params.isAdmin ? "admin" : "user",
    avatarInitials: initials,
    avatarUrl: params.avatarUrl ?? void 0,
    passwordHash: pwHash,
    createdAt: now
  };
  mirrorUserLocal(created);
  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
      method: "POST",
      headers: supabaseHeaders3({
        "Content-Type": "application/json",
        Prefer: "return=representation"
      }),
      body: JSON.stringify({
        id: created.id,
        name: created.name,
        email: created.email,
        password_hash: created.passwordHash,
        role: created.role,
        avatar_initials: created.avatarInitials,
        avatar_url: created.avatarUrl ?? null,
        created_at: created.createdAt
      }),
      signal: AbortSignal.timeout(8e3)
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      const retry = await findUserByEmail(email);
      if (retry) {
        const { passwordHash: _p2, createdAt: _c2, ...demoUser2 } = retry;
        return demoUser2;
      }
      throw new Error(`Gagal menyimpan akun Google ke Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
  const { passwordHash: _p, createdAt: _c, ...demoUser } = created;
  return demoUser;
}
async function registerPasswordUser(params) {
  const email = params.email.trim().toLowerCase();
  const id = `usr_${crypto4.randomBytes(6).toString("hex")}`;
  const initials = makeInitials(params.name);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const pwHash = hashPassword(params.password);
  const created = {
    id,
    name: params.name,
    email,
    role: "user",
    avatarInitials: initials,
    passwordHash: pwHash,
    createdAt: now
  };
  mirrorUserLocal(created);
  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
      method: "POST",
      headers: supabaseHeaders3({
        "Content-Type": "application/json",
        Prefer: "return=representation"
      }),
      body: JSON.stringify({
        id: created.id,
        name: created.name,
        email: created.email,
        password_hash: created.passwordHash,
        role: created.role,
        avatar_initials: created.avatarInitials,
        avatar_url: null,
        created_at: created.createdAt
      }),
      signal: AbortSignal.timeout(8e3)
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal mendaftarkan akun ke Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
  const { passwordHash: _p, createdAt: _c, ...demoUser } = created;
  return demoUser;
}
async function listAllUsers() {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/users?select=id,name,email,role,avatar_initials,avatar_url,created_at&order=created_at.desc&limit=500`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows2 = await resp.json();
        return rows2.map((r) => mapUserRow(r));
      }
    } catch {
    }
  }
  const rows = db.prepare("SELECT * FROM users ORDER BY created_at DESC").all();
  return rows.map((r) => mapUserRow(r));
}
async function getOwnedOrderById(orderId) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        return rows[0] ? mapStoredOrderBase(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }
  const row = db.prepare("SELECT * FROM owned_orders WHERE order_id = ?").get(orderId);
  return row ? mapStoredOrderBase(row) : null;
}
async function getAuthorizedOwnedOrder(orderId, userId, isAdmin) {
  const order = await getOwnedOrderById(orderId);
  if (!order) return null;
  if (!isAdmin && order.userId !== userId) return null;
  return order;
}
async function getOwnedOrderByUserAndSlug(userId, slug) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?user_id=eq.${encodeURIComponent(userId)}&slug=eq.${encodeURIComponent(slug)}&limit=1`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        return rows[0] ? mapStoredOrderBase(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }
  const row = db.prepare("SELECT * FROM owned_orders WHERE user_id = ? AND slug = ?").get(userId, slug);
  return row ? mapStoredOrderBase(row) : null;
}
async function createOwnedOrder(params) {
  const now = params.purchasedAt || (/* @__PURE__ */ new Date()).toISOString();
  try {
    db.prepare(
      `INSERT OR REPLACE INTO owned_orders (
        order_id, user_id, slug, remaining_quota, total_quota, purchased_at, updated_at, config_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      params.orderId,
      params.userId,
      params.slug,
      params.remainingQuota,
      params.totalQuota,
      now,
      now,
      JSON.stringify(params.config)
    );
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/owned_orders?on_conflict=order_id`, {
      method: "POST",
      headers: supabaseHeaders3({
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation"
      }),
      body: JSON.stringify({
        order_id: params.orderId,
        user_id: params.userId,
        slug: params.slug,
        remaining_quota: params.remainingQuota,
        total_quota: params.totalQuota,
        config_json: params.config,
        purchased_at: now,
        updated_at: now
      }),
      signal: AbortSignal.timeout(8e3)
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal menyimpan order ke Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
  return {
    orderId: params.orderId,
    slug: params.slug,
    remainingQuota: params.remainingQuota,
    totalQuota: params.totalQuota,
    purchasedAt: now,
    updatedAt: now,
    config: params.config,
    renderHistory: []
  };
}
async function updateOwnedOrderConfig(orderId, config) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  try {
    db.prepare(`UPDATE owned_orders SET config_json = ?, updated_at = ? WHERE order_id = ?`).run(
      JSON.stringify(config),
      now,
      orderId
    );
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}`,
      {
        method: "PATCH",
        headers: supabaseHeaders3({
          "Content-Type": "application/json",
          Prefer: "return=representation"
        }),
        body: JSON.stringify({
          config_json: config,
          updated_at: now
        }),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (resp.ok) {
      const rows = await resp.json();
      if (rows[0]) {
        const order2 = stripOrderUserId(mapStoredOrderBase(rows[0]));
        order2.renderHistory = await listCloudRenderJobsForOrder(orderId);
        return order2;
      }
    }
  }
  const existing = await getOwnedOrderById(orderId);
  if (!existing) return null;
  const order = stripOrderUserId(existing);
  order.renderHistory = await listCloudRenderJobsForOrder(orderId);
  return order;
}
async function adjustOwnedOrderQuota(orderId, deltaRemaining, deltaTotal = 0) {
  const existing = await getOwnedOrderById(orderId);
  if (!existing) return null;
  const nextRemaining = Math.max(0, existing.remainingQuota + deltaRemaining);
  const nextTotal = Math.max(nextRemaining, existing.totalQuota + deltaTotal);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  try {
    db.prepare(
      `UPDATE owned_orders SET remaining_quota = ?, total_quota = ?, updated_at = ? WHERE order_id = ?`
    ).run(nextRemaining, nextTotal, now, orderId);
  } catch {
  }
  if (isSupabaseConfigured()) {
    await fetch(
      `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}`,
      {
        method: "PATCH",
        headers: supabaseHeaders3({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          remaining_quota: nextRemaining,
          total_quota: nextTotal,
          updated_at: now
        }),
        signal: AbortSignal.timeout(8e3)
      }
    );
  }
  const order = {
    ...stripOrderUserId(existing),
    remainingQuota: nextRemaining,
    totalQuota: nextTotal,
    updatedAt: now
  };
  order.renderHistory = await listCloudRenderJobsForOrder(orderId);
  return order;
}
async function listOwnedOrdersForUser(userId) {
  let baseOrders = [];
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc&limit=50`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        baseOrders = rows.map(mapStoredOrderBase);
      }
    } catch {
    }
  } else {
    const rows = db.prepare(`SELECT * FROM owned_orders WHERE user_id = ? ORDER BY updated_at DESC`).all(userId);
    baseOrders = rows.map((r) => mapStoredOrderBase(r));
  }
  return Promise.all(
    baseOrders.map(async (ord) => {
      const clean = stripOrderUserId(ord);
      clean.renderHistory = await listCloudRenderJobsForOrder(clean.orderId);
      return clean;
    })
  );
}
async function listRecentOwnedOrders(limit = 50) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?order=updated_at.desc&limit=${limit}`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows2 = await resp.json();
        return rows2.map(mapStoredOrderBase);
      }
    } catch {
    }
  }
  const rows = db.prepare(`SELECT * FROM owned_orders ORDER BY updated_at DESC LIMIT ?`).all(limit);
  return rows.map((r) => mapStoredOrderBase(r));
}
async function deleteOwnedOrderById(orderId) {
  try {
    db.prepare("DELETE FROM owned_orders WHERE order_id = ?").run(orderId);
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}`,
      {
        method: "DELETE",
        headers: supabaseHeaders3(),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal menghapus order di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
}
async function deleteTransactionById(txId) {
  try {
    db.prepare("DELETE FROM transactions WHERE id = ?").run(txId);
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}`,
      {
        method: "DELETE",
        headers: supabaseHeaders3(),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal menghapus transaksi di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
}
async function createTransactionRecord(params) {
  try {
    db.prepare(
      `INSERT OR REPLACE INTO transactions (
        id, code, user_id, type, target_order_id, items_json,
        subtotal, discount, unique_code, total_paid, status,
        provider, provider_ref, qr_string, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`
    ).run(
      params.id,
      params.code,
      params.userId,
      params.type,
      params.targetOrderId,
      JSON.stringify(params.items),
      params.subtotal,
      params.discount,
      params.uniqueCode,
      params.totalPaid,
      params.provider,
      params.providerRef,
      params.qrString,
      params.createdAt
    );
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/transactions`, {
      method: "POST",
      headers: supabaseHeaders3({
        "Content-Type": "application/json",
        Prefer: "return=representation"
      }),
      body: JSON.stringify({
        id: params.id,
        code: params.code,
        user_id: params.userId,
        type: params.type,
        target_order_id: params.targetOrderId,
        items_json: params.items,
        subtotal: params.subtotal,
        discount: params.discount,
        unique_code: params.uniqueCode,
        total_paid: params.totalPaid,
        status: "PENDING",
        provider: params.provider,
        provider_ref: params.providerRef,
        qr_string: params.qrString,
        created_at: params.createdAt
      }),
      signal: AbortSignal.timeout(8e3)
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal membuat transaksi di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
  return {
    id: params.id,
    code: params.code,
    type: params.type,
    items: params.items,
    subtotal: params.subtotal,
    discount: params.discount,
    uniqueCode: params.uniqueCode,
    totalPaid: params.totalPaid,
    status: "PENDING",
    provider: params.provider,
    qrString: params.qrString,
    createdAt: params.createdAt
  };
}
async function getTransactionById(txId) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}&limit=1`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        return rows[0] ? mapStoredTransaction(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }
  const row = db.prepare("SELECT * FROM transactions WHERE id = ?").get(txId);
  return row ? mapStoredTransaction(row) : null;
}
async function getTransactionByCode(code) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?code=eq.${encodeURIComponent(code)}&limit=1`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        return rows[0] ? mapStoredTransaction(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }
  const row = db.prepare("SELECT * FROM transactions WHERE code = ?").get(code);
  return row ? mapStoredTransaction(row) : null;
}
async function listTransactionsForUser(userId) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=50`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows2 = await resp.json();
        return rows2.map((r) => stripTxMeta(mapStoredTransaction(r)));
      }
    } catch {
    }
  }
  const rows = db.prepare(`SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC`).all(userId);
  return rows.map((r) => stripTxMeta(mapStoredTransaction(r)));
}
async function claimTransactionRrn(txId, userId, rrn) {
  const existing = await getTransactionById(txId);
  if (!existing || existing.userId !== userId) return null;
  try {
    db.prepare("UPDATE transactions SET rrn_claim = ? WHERE id = ?").run(rrn, txId);
  } catch {
  }
  if (isSupabaseConfigured()) {
    await fetch(
      `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}`,
      {
        method: "PATCH",
        headers: supabaseHeaders3({ "Content-Type": "application/json" }),
        body: JSON.stringify({ rrn_claim: rrn }),
        signal: AbortSignal.timeout(8e3)
      }
    );
  }
  return { ...existing, rrnClaim: rrn };
}
async function listRecentTransactions(limit = 50) {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?order=created_at.desc&limit=${limit}`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows2 = await resp.json();
        return rows2.map(mapStoredTransaction);
      }
    } catch {
    }
  }
  const rows = db.prepare(`SELECT * FROM transactions ORDER BY created_at DESC LIMIT ?`).all(limit);
  return rows.map((r) => mapStoredTransaction(r));
}
async function getRevenueAndPaidStats() {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?select=total_paid&status=eq.LUNAS`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        let totalRevenue = 0;
        for (const r of rows) {
          totalRevenue += Number(r.total_paid ?? 0);
        }
        return { totalRevenue, paidTransactions: rows.length };
      }
    } catch {
    }
  }
  const row = db.prepare(
    `SELECT
        COALESCE(SUM(CASE WHEN status = 'LUNAS' THEN total_paid ELSE 0 END), 0) AS total_revenue,
        COUNT(CASE WHEN status = 'LUNAS' THEN 1 END) AS paid_count
       FROM transactions`
  ).get();
  return {
    totalRevenue: Number(row?.total_revenue ?? 0),
    paidTransactions: Number(row?.paid_count ?? 0)
  };
}
async function settleTransactionAndUnlockAsync(txId) {
  const tx = await getTransactionById(txId);
  if (!tx) return null;
  if (tx.status === "LUNAS") return stripTxMeta(tx);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}&status=eq.PENDING`,
      {
        method: "PATCH",
        headers: supabaseHeaders3({
          "Content-Type": "application/json",
          Prefer: "return=representation"
        }),
        body: JSON.stringify({ status: "LUNAS", paid_at: now }),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal konfirmasi transaksi di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
    const updatedRows = await resp.json();
    if (updatedRows.length === 0) {
      const latest = await getTransactionById(txId);
      return latest ? stripTxMeta(latest) : stripTxMeta({ ...tx, status: "LUNAS" });
    }
  }
  try {
    db.prepare(`UPDATE transactions SET status = 'LUNAS', paid_at = ? WHERE id = ?`).run(now, txId);
  } catch {
  }
  if (tx.type === "quota" && tx.targetOrderId) {
    await adjustOwnedOrderQuota(
      tx.targetOrderId,
      BRAND_CONFIG.topUpQuotaAmount,
      BRAND_CONFIG.topUpQuotaAmount
    );
  } else {
    for (let idx = 0; idx < tx.items.length; idx += 1) {
      const item = tx.items[idx];
      const offer = await getCatalogOfferBySlug(item.slug) ?? getOfferBySlug(item.slug);
      if (!offer) continue;
      const existing = await getOwnedOrderByUserAndSlug(tx.userId, offer.slug);
      if (existing) {
        await adjustOwnedOrderQuota(existing.orderId, offer.defaultQuota, offer.defaultQuota);
      } else {
        const randSuffix = crypto4.randomBytes(2).toString("hex").toUpperCase();
        const newOrderId = `ORD-${Date.now().toString().slice(-4)}-${randSuffix}${idx}`;
        const schema = getSchemaOrFallback(offer);
        await createOwnedOrder({
          orderId: newOrderId,
          userId: tx.userId,
          slug: offer.slug,
          remainingQuota: offer.defaultQuota,
          totalQuota: offer.defaultQuota,
          config: JSON.parse(JSON.stringify(schema.defaults)),
          purchasedAt: now
        });
      }
    }
  }
  return stripTxMeta({ ...tx, status: "LUNAS", paidAt: now });
}
async function computeRealtimeSoldStats() {
  const catalog = await listCatalog();
  const baseBySlug = {};
  const realBySlug = {};
  for (const item of catalog) {
    baseBySlug[item.slug] = Math.max(0, Math.round(Number(item.soldCount ?? 0)));
    realBySlug[item.slug] = 0;
  }
  let paidItemsList = [];
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?select=items_json&status=eq.LUNAS&type=eq.preset`,
        {
          headers: supabaseHeaders3({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        paidItemsList = rows.map(
          (r) => parseJsonField(r.items_json, [])
        );
      }
    } catch {
    }
  } else {
    const rows = db.prepare(`SELECT items_json FROM transactions WHERE status = 'LUNAS' AND type = 'preset'`).all();
    paidItemsList = rows.map(
      (r) => parseJsonField(r.items_json, [])
    );
  }
  for (const items of paidItemsList) {
    for (const item of items) {
      if (!item?.slug) continue;
      realBySlug[item.slug] = (realBySlug[item.slug] ?? 0) + 1;
    }
  }
  const soldCounts = {};
  const breakdown = {};
  const allSlugs = /* @__PURE__ */ new Set([...Object.keys(baseBySlug), ...Object.keys(realBySlug)]);
  for (const slug of allSlugs) {
    const base = baseBySlug[slug] ?? 0;
    const real = realBySlug[slug] ?? 0;
    const total = base + real;
    soldCounts[slug] = total;
    breakdown[slug] = { base, real, total };
  }
  return { soldCounts, breakdown };
}

// server/services/paymentGateway.ts
import crypto5 from "node:crypto";

// server/services/qrisDynamic.ts
import QRCode from "qrcode";
function crc16CcittFalse(input) {
  let crc = 65535;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 32768) !== 0) {
        crc = (crc << 1 ^ 4129) & 65535;
      } else {
        crc = crc << 1 & 65535;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
function parseEmvTlv(payload) {
  const tags = [];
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
function serializeEmvTlv(tags) {
  return tags.map(({ tag, value }) => {
    const len = String(value.length).padStart(2, "0");
    return `${tag}${len}${value}`;
  }).join("");
}
function validateQrisPayload(payload) {
  const trimmed = payload.trim();
  const crcIdx = trimmed.lastIndexOf("6304");
  if (crcIdx === -1 || crcIdx + 8 !== trimmed.length) {
    throw new Error("QRIS payload tidak memiliki tag CRC-16 (6304) yang valid.");
  }
  const bodyForCrc = trimmed.slice(0, crcIdx + 4);
  const expectedCrc = trimmed.slice(crcIdx + 4).toUpperCase();
  const actualCrc = crc16CcittFalse(bodyForCrc);
  if (actualCrc !== expectedCrc) {
    throw new Error(`Checksum QRIS tidak cocok (expected ${expectedCrc}, got ${actualCrc}).`);
  }
}
function extractQrisMerchantMeta(payload) {
  const trimmed = payload.trim();
  const tags = parseEmvTlv(trimmed);
  const byTag = new Map(tags.map((t) => [t.tag, t.value]));
  let nmid = null;
  const tag51 = byTag.get("51");
  if (tag51) {
    try {
      const sub51 = parseEmvTlv(tag51);
      nmid = sub51.find((s) => s.tag === "02")?.value ?? null;
    } catch {
      nmid = null;
    }
  }
  if (!nmid) {
    for (const t of tags) {
      if (t.tag >= "26" && t.tag <= "51") {
        try {
          const sub = parseEmvTlv(t.value);
          const candidate = sub.find((s) => /^ID\d{10,}$/i.test(s.value));
          if (candidate) {
            nmid = candidate.value;
            break;
          }
        } catch {
        }
      }
    }
  }
  return {
    merchantName: byTag.get("59") || "MERCHANT QRIS",
    merchantCity: byTag.get("60") || "INDONESIA",
    nmid,
    poiMethod: byTag.get("01") || "11"
  };
}
function convertStaticToDynamicQris(staticPayload, amountIdr) {
  const trimmed = staticPayload.trim();
  validateQrisPayload(trimmed);
  const amount = Math.round(amountIdr);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Nominal QRIS tidak valid: ${amountIdr}`);
  }
  const tags = parseEmvTlv(trimmed).filter((t) => t.tag !== "63");
  const nextTags = [];
  let hasInserted54 = false;
  for (const tag of tags) {
    if (tag.tag === "01") {
      nextTags.push({ tag: "01", value: "12" });
      continue;
    }
    if (tag.tag === "54") {
      nextTags.push({ tag: "54", value: String(amount) });
      hasInserted54 = true;
      continue;
    }
    if (tag.tag === "58" && !hasInserted54) {
      nextTags.push({ tag: "54", value: String(amount) });
      hasInserted54 = true;
    }
    nextTags.push(tag);
  }
  if (!hasInserted54) {
    nextTags.push({ tag: "54", value: String(amount) });
  }
  const bodyWithCrcPrefix = `${serializeEmvTlv(nextTags)}6304`;
  const crc = crc16CcittFalse(bodyWithCrcPrefix);
  return `${bodyWithCrcPrefix}${crc}`;
}
async function renderQrisDataUrl(payload) {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: {
      dark: "#111111",
      light: "#FFFFFF"
    }
  });
}

// server/services/paymentGateway.ts
function getConfiguredQrisMeta() {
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
async function createQrisCharge(params) {
  if (PAYMENT_PROVIDER === "midtrans" && MIDTRANS_SERVER_KEY) {
    const baseUrl = MIDTRANS_IS_PRODUCTION ? "https://api.midtrans.com/v2/charge" : "https://api.sandbox.midtrans.com/v2/charge";
    const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
    const resp = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${auth}`
      },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: {
          order_id: params.txCode,
          gross_amount: Math.round(params.grossAmount)
        },
        customer_details: {
          first_name: params.customerName,
          email: params.customerEmail
        }
      })
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Midtrans charge failed (${resp.status}): ${txt}`);
    }
    const data = await resp.json();
    const qrAction = data.actions?.find((a) => a.name === "generate-qr-code");
    return {
      provider: "midtrans",
      providerRef: data.transaction_id || params.txCode,
      qrString: data.qr_string || qrAction?.url || `MIDTRANS:${params.txCode}`,
      qrImageUrl: qrAction?.url,
      merchantName: "NISHIRO STUDIO",
      nmid: null
    };
  }
  if (PAYMENT_PROVIDER === "qris_dynamic" && STATIC_QRIS_PAYLOAD) {
    const meta = extractQrisMerchantMeta(STATIC_QRIS_PAYLOAD);
    const dynamicQr = convertStaticToDynamicQris(STATIC_QRIS_PAYLOAD, params.grossAmount);
    const qrImageUrl2 = await renderQrisDataUrl(dynamicQr);
    return {
      provider: "qris_dynamic",
      providerRef: `QRIS-${params.txCode}`,
      qrString: dynamicQr,
      qrImageUrl: qrImageUrl2,
      merchantName: meta.merchantName,
      nmid: meta.nmid
    };
  }
  const syntheticQr = `00020101021226580014ID.CO.NISHIRO0215${params.txCode}520457345303360540${params.grossAmount}5802ID5913NISHIRO_STORE6007JAKARTA6304`;
  const qrImageUrl = await renderQrisDataUrl(syntheticQr);
  return {
    provider: "sandbox",
    providerRef: `SBX-${params.txCode}`,
    qrString: syntheticQr,
    qrImageUrl,
    merchantName: "NISHIRO_STORE (Sandbox)",
    nmid: null
  };
}
function verifyMidtransSignature(orderId, statusCode, grossAmount, signatureKey) {
  if (!MIDTRANS_SERVER_KEY || !signatureKey) return false;
  const raw = `${orderId}${statusCode}${grossAmount}${MIDTRANS_SERVER_KEY}`;
  const expected = crypto5.createHash("sha512").update(raw).digest("hex");
  return expected === signatureKey;
}

// server/services/storeSettings.ts
var STORE_SETTINGS_SLUG = "__store_settings__";
function supabaseHeaders4(extra) {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra ?? {}
  };
}
function getDefaultStoreSettings() {
  return { ...DEFAULT_STORE_SETTINGS };
}
function normalizeStoreSettings(input) {
  const def = getDefaultStoreSettings();
  const cleanWa = String(input.whatsappNumber ?? def.whatsappNumber).replace(/[^0-9]/g, "").replace(/^0/, "62");
  const rawMode = input.announcementMode;
  const announcementMode = rawMode === "banner" || rawMode === "popup" || rawMode === "both" ? rawMode : def.announcementMode;
  const rawTone = input.announcementTone;
  const announcementTone = rawTone === "orange" || rawTone === "blue" || rawTone === "green" || rawTone === "red" ? rawTone : def.announcementTone;
  return {
    storeName: String(input.storeName ?? def.storeName).trim() || def.storeName,
    tagline: String(input.tagline ?? def.tagline).trim() || def.tagline,
    whatsappNumber: cleanWa.length >= 9 ? cleanWa : def.whatsappNumber,
    whatsappDefaultMessage: String(input.whatsappDefaultMessage ?? def.whatsappDefaultMessage).trim() || def.whatsappDefaultMessage,
    promoCode: String(input.promoCode ?? def.promoCode).trim().toUpperCase().replace(/\s+/g, ""),
    promoDiscount: Math.max(0, Math.round(Number(input.promoDiscount ?? def.promoDiscount) || 0)),
    promoMinSpend: Math.max(0, Math.round(Number(input.promoMinSpend ?? def.promoMinSpend) || 0)),
    topUpQuotaAmount: Math.max(
      1,
      Math.min(50, Math.round(Number(input.topUpQuotaAmount ?? def.topUpQuotaAmount) || def.topUpQuotaAmount))
    ),
    topUpQuotaPrice: Math.max(
      1e3,
      Math.round(Number(input.topUpQuotaPrice ?? def.topUpQuotaPrice) || def.topUpQuotaPrice)
    ),
    announcementEnabled: input.announcementEnabled !== void 0 ? Boolean(input.announcementEnabled) : def.announcementEnabled,
    announcementMode,
    announcementTone,
    announcementBannerText: typeof input.announcementBannerText === "string" ? input.announcementBannerText.trim() : def.announcementBannerText,
    announcementPopupTitle: typeof input.announcementPopupTitle === "string" ? input.announcementPopupTitle.trim() : def.announcementPopupTitle,
    announcementPopupBody: typeof input.announcementPopupBody === "string" ? input.announcementPopupBody.trim() : def.announcementPopupBody,
    announcementCtaLabel: typeof input.announcementCtaLabel === "string" ? input.announcementCtaLabel.trim() : def.announcementCtaLabel,
    announcementCtaHref: typeof input.announcementCtaHref === "string" ? input.announcementCtaHref.trim() : def.announcementCtaHref
  };
}
async function getStoreSettings() {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/catalog_presets?slug=eq.${encodeURIComponent(STORE_SETTINGS_SLUG)}&select=data_json&limit=1`,
        {
          headers: supabaseHeaders4({ Accept: "application/json" }),
          signal: AbortSignal.timeout(6e3)
        }
      );
      if (resp.ok) {
        const rows = await resp.json();
        if (rows[0]?.data_json) {
          const parsed = typeof rows[0].data_json === "string" ? JSON.parse(rows[0].data_json) : rows[0].data_json;
          return normalizeStoreSettings(parsed);
        }
      }
    } catch {
    }
  }
  try {
    const row = db.prepare("SELECT data_json FROM catalog_presets WHERE slug = ?").get(STORE_SETTINGS_SLUG);
    if (row?.data_json) {
      return normalizeStoreSettings(JSON.parse(String(row.data_json)));
    }
  } catch {
  }
  return getDefaultStoreSettings();
}
async function saveStoreSettings(input) {
  const normalized = normalizeStoreSettings(input);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  try {
    db.prepare(
      `INSERT INTO catalog_presets (slug, data_json, is_deleted, updated_at)
       VALUES (?, ?, 0, ?)
       ON CONFLICT(slug) DO UPDATE SET data_json = excluded.data_json, is_deleted = 0, updated_at = excluded.updated_at`
    ).run(STORE_SETTINGS_SLUG, JSON.stringify(normalized), now);
  } catch {
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/catalog_presets?on_conflict=slug`, {
      method: "POST",
      headers: supabaseHeaders4({
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation"
      }),
      body: JSON.stringify({
        slug: STORE_SETTINGS_SLUG,
        data_json: normalized,
        is_deleted: false,
        updated_at: now
      }),
      signal: AbortSignal.timeout(8e3)
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Gagal menyimpan pengaturan toko ke Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }
  return normalized;
}

// server/services/renderWorker.ts
import { execFile, spawn } from "node:child_process";
import crypto6 from "node:crypto";
import fs3 from "node:fs";
import path4 from "node:path";
var REMOTION_SLUGS = /* @__PURE__ */ new Set([
  "teh-hijau-edit",
  "her-paper-editorial",
  "her-minimalist-sky",
  "her-wrapped-birthday",
  "retro-cassette-1x1"
]);
var bundlePromise = null;
var stillLock = Promise.resolve();
var renderQueue = [];
var workerActive = false;
var activeRenderJobId = null;
var activeProcesses = /* @__PURE__ */ new Map();
var cancelledJobs = /* @__PURE__ */ new Set();
function isRemotionAvailable() {
  return fs3.existsSync(REMOTION_CLI_JS) && fs3.existsSync(path4.join(REMOTION_PROJECT_DIR, "src", "index.ts"));
}
function isBundleReady() {
  return fs3.existsSync(path4.join(REMOTION_BUNDLE_DIR, "index.html"));
}
function getActiveRenderJobId() {
  return activeRenderJobId;
}
function checkFfmpegAvailable() {
  return new Promise((resolve) => {
    execFile(FFMPEG_BIN, ["-version"], { windowsHide: true }, (err) => {
      resolve(!err);
    });
  });
}
function runProcess(cmd, args, cwd, onOutput, jobId) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    if (jobId) {
      activeProcesses.set(jobId, child);
    }
    let stderrBuf = "";
    child.stdout?.on("data", (d) => {
      const txt = d.toString();
      onOutput?.(txt);
    });
    child.stderr?.on("data", (d) => {
      const txt = d.toString();
      stderrBuf = (stderrBuf + txt).slice(-4e3);
      onOutput?.(txt);
    });
    child.on("error", (err) => {
      if (jobId) activeProcesses.delete(jobId);
      reject(err);
    });
    child.on("close", (code) => {
      if (jobId) activeProcesses.delete(jobId);
      if (jobId && cancelledJobs.has(jobId)) {
        reject(new Error("CANCELLED"));
        return;
      }
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Process exited with code ${code}: ${stderrBuf.trim().slice(-400)}`));
      }
    });
  });
}
async function ensureRemotionBundle(force = false) {
  if (!isRemotionAvailable()) {
    throw new Error(`Remotion CLI tidak ditemukan di ${REMOTION_PROJECT_DIR}`);
  }
  if (!force && isBundleReady()) {
    return;
  }
  if (bundlePromise) {
    return bundlePromise;
  }
  bundlePromise = (async () => {
    fs3.mkdirSync(REMOTION_BUNDLE_DIR, { recursive: true });
    await runProcess(
      process.execPath,
      [REMOTION_CLI_JS, "bundle", "src/index.ts", "--out-dir", REMOTION_BUNDLE_DIR],
      REMOTION_PROJECT_DIR
    );
  })().finally(() => {
    bundlePromise = null;
  });
  return bundlePromise;
}
function resolveMediaUrlForRemotion(val, originOverride = API_LOCAL_ORIGIN) {
  if (!val) return "";
  if (val.startsWith("/storage/") || val.startsWith("/samples/") || val.startsWith("/previews/")) {
    return `${originOverride}${val}`;
  }
  return val;
}
function resolveLocalDiskPath(val) {
  if (!val) return null;
  if (val.startsWith("/storage/")) {
    const p = path4.join(STORAGE_DIR, val.replace("/storage/", ""));
    return fs3.existsSync(p) ? p : null;
  }
  if (val.startsWith("/samples/")) {
    const p = path4.join(SAMPLES_DIR, val.replace("/samples/", ""));
    return fs3.existsSync(p) ? p : null;
  }
  if (val.startsWith("/previews/")) {
    const p = path4.join(PREVIEWS_DIR, val.replace("/previews/", ""));
    return fs3.existsSync(p) ? p : null;
  }
  const pubFallback = path4.join(ROOT_DIR, "public", val.replace(/^\/+/, ""));
  return fs3.existsSync(pubFallback) ? pubFallback : null;
}
function buildRemotionProps(slug, config, originOverride = API_LOCAL_ORIGIN) {
  const schema = getSchemaBySlug(slug);
  const defMedia = schema?.defaults.media ?? {};
  const defTexts = schema?.defaults.texts ?? {};
  const defColors = schema?.defaults.colors ?? {};
  const pickMedia = (key) => resolveMediaUrlForRemotion(
    config.stickerMasks[key] || config.media[key] || defMedia[key],
    originOverride
  );
  if (slug === "teh-hijau-edit") {
    const customAudio = config.audioUrl && /^https?:\/\//i.test(config.audioUrl) ? config.audioUrl : config.audioUrl && config.audioUrl.startsWith("/storage/") ? resolveMediaUrlForRemotion(config.audioUrl, originOverride) : void 0;
    return {
      photo1: pickMedia("photo1"),
      photo2: pickMedia("photo2"),
      photo3: pickMedia("photo3"),
      songTitle: config.texts.songTitle ?? defTexts.songTitle ?? "TEH HIJAU \u2014 TULUS",
      watermarkTag: config.texts.watermarkTag ?? defTexts.watermarkTag ?? "@nishiro.studio",
      matchaColor: config.colors.matchaColor ?? defColors.matchaColor ?? "#6A9E5B",
      creamBg: config.colors.creamBg ?? defColors.creamBg ?? "#FAF6EE",
      stampColor: config.colors.stampColor ?? defColors.stampColor ?? "#E04F3E",
      ...customAudio ? { audioUrl: customAudio } : {}
    };
  }
  if (slug === "her-paper-editorial") {
    const customAudio = config.audioUrl && /^https?:\/\//i.test(config.audioUrl) ? config.audioUrl : config.audioUrl && config.audioUrl.startsWith("/storage/") ? resolveMediaUrlForRemotion(config.audioUrl, originOverride) : void 0;
    return {
      accentColor: config.colors.accentColor ?? defColors.accentColor ?? "#D63329",
      headline: config.texts.headline ?? defTexts.headline ?? "Happy Birthday,",
      recipientName: config.texts.recipientName ?? defTexts.recipientName ?? "Someone Special",
      dateStamp: config.texts.dateStamp ?? defTexts.dateStamp ?? "12 \xB7 17 \xB7 26",
      closingMessage: config.texts.closingMessage ?? defTexts.closingMessage ?? "I never really knew what I was looking for\u2014until I found you. Thank you for being my favorite chapter, my calm, and my home.",
      photo01: pickMedia("photo01"),
      photo02: pickMedia("photo02"),
      photo03: pickMedia("photo03"),
      photo04: pickMedia("photo04"),
      photo05: pickMedia("photo05"),
      photo06: pickMedia("photo06"),
      photo07: pickMedia("photo07"),
      photo08: pickMedia("photo08"),
      photo09: pickMedia("photo09"),
      ...customAudio ? { audioUrl: customAudio } : {}
    };
  }
  if (slug === "retro-cassette-1x1") {
    const customAudio = config.audioUrl && /^https?:\/\//i.test(config.audioUrl) ? config.audioUrl : config.audioUrl && config.audioUrl.startsWith("/storage/") ? resolveMediaUrlForRemotion(config.audioUrl, originOverride) : void 0;
    return {
      photo1: pickMedia("photo1"),
      photo2: pickMedia("photo2"),
      photo3: pickMedia("photo3"),
      photo4: pickMedia("photo4"),
      photo5: pickMedia("photo5"),
      photo6: pickMedia("photo6"),
      photo7: pickMedia("photo7"),
      photo8: pickMedia("photo8"),
      accentColor: config.colors.accentColor ?? defColors.accentColor ?? "#8E1A2A",
      paperBg: config.colors.paperBg ?? defColors.paperBg ?? "#EFE7D6",
      watermarkTag: config.texts.watermarkTag ?? defTexts.watermarkTag ?? "@nishiro.studio",
      ...customAudio ? { audioUrl: customAudio } : {}
    };
  }
  if (slug === "her-minimalist-sky") {
    return {
      recipientName: config.texts.recipientName ?? defTexts.recipientName ?? "Nama Pasangan",
      birthdayDate: config.texts.birthdayDate ?? defTexts.birthdayDate ?? "01 JANUARI 2027",
      closingMessage: config.texts.closingMessage ?? defTexts.closingMessage ?? "",
      blossomCover: pickMedia("blossomCover"),
      p01: pickMedia("p01"),
      p02: pickMedia("p02"),
      p03: pickMedia("p03"),
      p04: pickMedia("p04"),
      p05: pickMedia("p05"),
      p06: pickMedia("p06"),
      p07: pickMedia("p07"),
      p08: pickMedia("p08"),
      p09: pickMedia("p09")
    };
  }
  if (slug === "her-wrapped-birthday") {
    return {
      recipientName: config.texts.recipientName ?? defTexts.recipientName ?? "Nama Pasangan",
      birthdayDate: config.texts.birthdayDate ?? defTexts.birthdayDate ?? "01 JANUARI 2027",
      closingMessage: config.texts.closingMessage ?? defTexts.closingMessage ?? "",
      photo01: pickMedia("photo01"),
      photo02: pickMedia("photo02"),
      photo03: pickMedia("photo03"),
      photo04: pickMedia("photo04"),
      photo05: pickMedia("photo05"),
      photo06: pickMedia("photo06"),
      photo07: pickMedia("photo07"),
      photo08: pickMedia("photo08"),
      photo09: pickMedia("photo09"),
      photo10: pickMedia("photo10"),
      photo11: pickMedia("photo11"),
      photo12: pickMedia("photo12")
    };
  }
  return {};
}
async function renderRemotionStill(params) {
  const offer = getOfferBySlug(params.slug);
  if (!offer || !REMOTION_SLUGS.has(params.slug) || !isRemotionAvailable()) {
    return { url: "", frame: 0, engine: "client-live" };
  }
  const runStill = async () => {
    await ensureRemotionBundle();
    const frame = Math.max(
      0,
      Math.min(offer.totalFrames - 1, Math.round(params.timeSec * offer.fps))
    );
    const propsObj = buildRemotionProps(params.slug, params.config);
    const hash = crypto6.createHash("sha1").update(JSON.stringify({ orderId: params.orderId, slug: params.slug, frame, propsObj })).digest("hex").slice(0, 14);
    const outName = `still_${params.slug}_${frame}_${hash}.png`;
    const outPath = path4.join(STILLS_STORAGE_DIR, outName);
    if (!fs3.existsSync(outPath)) {
      const propsFile = path4.join(TMP_STORAGE_DIR, `props_${hash}.json`);
      fs3.writeFileSync(propsFile, JSON.stringify(propsObj), "utf8");
      try {
        await runProcess(
          process.execPath,
          [
            REMOTION_CLI_JS,
            "still",
            REMOTION_BUNDLE_DIR,
            offer.remotionId,
            outPath,
            "--frame",
            String(frame),
            "--props",
            propsFile,
            "--gl",
            "angle",
            "--scale",
            "0.5",
            "--log",
            "error"
          ],
          REMOTION_PROJECT_DIR
        );
      } finally {
        fs3.rmSync(propsFile, { force: true });
      }
    }
    return {
      url: `/storage/stills/${outName}`,
      frame,
      engine: "remotion"
    };
  };
  const task = stillLock.then(runStill, runStill);
  stillLock = task.catch(() => {
  });
  return task;
}
function updateJobProgress(jobId, fields) {
  const parts = [];
  const vals = [];
  if (fields.status !== void 0) {
    parts.push("status = ?");
    vals.push(fields.status);
  }
  if (fields.progress !== void 0) {
    parts.push("progress = ?");
    vals.push(Math.max(0, Math.min(100, Math.round(fields.progress))));
  }
  if (fields.stage !== void 0) {
    parts.push("stage = ?");
    vals.push(fields.stage);
  }
  if (fields.currentFrame !== void 0) {
    parts.push("current_frame = ?");
    vals.push(fields.currentFrame);
  }
  if (fields.totalFrames !== void 0) {
    parts.push("total_frames = ?");
    vals.push(fields.totalFrames);
  }
  if (fields.etaSec !== void 0) {
    parts.push("eta_sec = ?");
    vals.push(Math.max(0, Math.round(fields.etaSec)));
  }
  if (fields.outputFile !== void 0) {
    parts.push("output_file = ?");
    vals.push(fields.outputFile);
  }
  if (fields.errorMessage !== void 0) {
    parts.push("error_message = ?");
    vals.push(fields.errorMessage);
  }
  if (fields.expiresAt !== void 0) {
    parts.push("expires_at = ?");
    vals.push(fields.expiresAt);
  }
  if (parts.length === 0) return;
  vals.push(jobId);
  db.prepare(`UPDATE render_jobs SET ${parts.join(", ")} WHERE id = ?`).run(...vals);
}
async function applyCustomAudioIfNeeded(videoPath, config, durationSec, jobId) {
  const audioDisk = resolveLocalDiskPath(config.audioUrl);
  const needsAudioSwap = (config.audioUrl.startsWith("/storage/") || config.audioStartSec > 0.2) && Boolean(audioDisk);
  if (!needsAudioSwap || !audioDisk) return videoPath;
  const muxedPath = videoPath.replace(/\.mp4$/, "_audio.mp4");
  await runProcess(
    FFMPEG_BIN,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      videoPath,
      "-ss",
      String(Math.max(0, config.audioStartSec || 0)),
      "-i",
      audioDisk,
      "-t",
      String(durationSec),
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-shortest",
      "-movflags",
      "+faststart",
      "-y",
      muxedPath
    ],
    ROOT_DIR,
    void 0,
    jobId
  );
  fs3.rmSync(videoPath, { force: true });
  fs3.renameSync(muxedPath, videoPath);
  return videoPath;
}
async function executeRemotionJob(jobRow) {
  const jobId = String(jobRow.id);
  const orderId = String(jobRow.order_id);
  const slug = String(jobRow.slug);
  const renderPresetId = String(jobRow.render_preset_id);
  const testClip = Number(jobRow.test_clip) === 1;
  const offer = getOfferBySlug(slug);
  const orderRow = db.prepare("SELECT config_json FROM owned_orders WHERE order_id = ?").get(orderId);
  const config = JSON.parse(String(orderRow?.config_json ?? "{}"));
  updateJobProgress(jobId, { progress: 6, stage: "Menyiapkan bundle & proyek Remotion", etaSec: 25 });
  await ensureRemotionBundle();
  if (cancelledJobs.has(jobId)) throw new Error("CANCELLED");
  const propsObj = buildRemotionProps(slug, config);
  const propsFile = path4.join(TMP_STORAGE_DIR, `render_props_${jobId}.json`);
  fs3.writeFileSync(propsFile, JSON.stringify(propsObj), "utf8");
  const scale = testClip || renderPresetId === "draft540" ? "0.5" : renderPresetId === "1620x1620" ? "1.5" : renderPresetId === "2k60" ? "1.3333" : "1";
  const crf = renderPresetId === "draft540" || testClip ? "23" : "18";
  const maxFrame = testClip ? Math.min(offer.totalFrames - 1, 299) : offer.totalFrames - 1;
  const targetTotalFrames = maxFrame + 1;
  const outName = `${jobId}.mp4`;
  const finalOutPath = path4.join(RENDERS_STORAGE_DIR, outName);
  const startedAt = Date.now();
  const CHUNK_SIZE = 650;
  const chunkFiles = [];
  try {
    const totalChunks = testClip || targetTotalFrames <= 900 ? 1 : Math.ceil(targetTotalFrames / CHUNK_SIZE);
    for (let c = 0; c < totalChunks; c++) {
      if (cancelledJobs.has(jobId)) throw new Error("CANCELLED");
      const startF = c * CHUNK_SIZE;
      const endF = totalChunks === 1 ? maxFrame : Math.min(maxFrame, startF + CHUNK_SIZE - 1);
      const chunkOut = totalChunks === 1 ? finalOutPath : path4.join(TMP_STORAGE_DIR, `${jobId}_chunk_${c}.mp4`);
      chunkFiles.push(chunkOut);
      const args = [
        REMOTION_CLI_JS,
        "render",
        REMOTION_BUNDLE_DIR,
        offer.remotionId,
        chunkOut,
        `--frames=${startF}-${endF}`,
        "--props",
        propsFile,
        "--gl",
        "angle",
        "--concurrency=2",
        "--scale",
        scale,
        "--crf",
        crf,
        "--muted"
      ];
      if (totalChunks === 1) {
        args.pop();
      } else {
        args.pop();
      }
      await runProcess(
        process.execPath,
        args,
        REMOTION_PROJECT_DIR,
        (chunkTxt) => {
          const match = chunkTxt.match(/Rendered\s+(\d+)\s*\/\s*(\d+)/i);
          if (match) {
            const doneInChunk = Number(match[1]);
            const globalDone = startF + doneInChunk;
            const pct = 10 + Math.round(globalDone / targetTotalFrames * 82);
            const elapsedSec = Math.max(1, (Date.now() - startedAt) / 1e3);
            const fpsRate = globalDone / elapsedSec;
            const eta = fpsRate > 0 ? Math.round((targetTotalFrames - globalDone) / fpsRate) : 15;
            updateJobProgress(jobId, {
              progress: Math.min(92, pct),
              currentFrame: globalDone,
              totalFrames: targetTotalFrames,
              stage: totalChunks > 1 ? `Render segmen ${c + 1}/${totalChunks} (${globalDone}/${targetTotalFrames} frame)` : `Render ${globalDone} / ${targetTotalFrames} frame (${offer.fps}fps)`,
              etaSec: eta
            });
          }
        },
        jobId
      );
    }
    if (totalChunks > 1) {
      updateJobProgress(jobId, {
        progress: 94,
        stage: "Menggabungkan segmen video lossless (FFmpeg)",
        etaSec: 4
      });
      const listPath = path4.join(TMP_STORAGE_DIR, `${jobId}_concat.txt`);
      fs3.writeFileSync(
        listPath,
        chunkFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"),
        "utf8"
      );
      await runProcess(
        FFMPEG_BIN,
        [
          "-hide_banner",
          "-loglevel",
          "error",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          listPath,
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          "-y",
          finalOutPath
        ],
        ROOT_DIR,
        void 0,
        jobId
      );
      fs3.rmSync(listPath, { force: true });
      chunkFiles.forEach((f) => fs3.rmSync(f, { force: true }));
    }
    updateJobProgress(jobId, {
      progress: 97,
      stage: "Finalisasi audio & simpan MP4",
      etaSec: 2
    });
    const dur = testClip ? Math.min(offer.durationSec, 5) : offer.durationSec;
    await applyCustomAudioIfNeeded(finalOutPath, config, dur, jobId);
    return outName;
  } finally {
    fs3.rmSync(propsFile, { force: true });
    if (chunkFiles.length > 1) {
      chunkFiles.forEach((f) => fs3.rmSync(f, { force: true }));
    }
  }
}
async function executeFfmpegSlideshowJob(jobRow) {
  const jobId = String(jobRow.id);
  const orderId = String(jobRow.order_id);
  const slug = String(jobRow.slug);
  const renderPresetId = String(jobRow.render_preset_id);
  const testClip = Number(jobRow.test_clip) === 1;
  const offer = getOfferBySlug(slug);
  const orderRow = db.prepare("SELECT config_json FROM owned_orders WHERE order_id = ?").get(orderId);
  const config = JSON.parse(String(orderRow?.config_json ?? "{}"));
  const mediaKeys = Object.keys(config.media);
  const diskImages = mediaKeys.map((k) => resolveLocalDiskPath(config.stickerMasks[k] || config.media[k])).filter((p) => Boolean(p));
  if (diskImages.length === 0) {
    throw new Error("Tidak ada file gambar valid ditemukan untuk dirender.");
  }
  let outW = 1080;
  let outH = offer.aspectRatio === "1:1" ? 1080 : 1350;
  if (slug === "rekap-tahun-dual") {
    const isLand = config.selectedAspect === "16:9" || renderPresetId.startsWith("16:9");
    outW = isLand ? 1280 : 720;
    outH = isLand ? 720 : 1280;
  } else if (renderPresetId === "1440x1800") {
    outW = 1080;
    outH = 1350;
  } else if (renderPresetId === "draft540") {
    outW = 540;
    outH = offer.aspectRatio === "1:1" ? 540 : 675;
  }
  const totalSec = testClip ? 5 : Math.min(20, offer.durationSec);
  const perSlide = Math.max(1.2, Number((totalSec / diskImages.length).toFixed(2)));
  const outName = `${jobId}.mp4`;
  const finalOutPath = path4.join(RENDERS_STORAGE_DIR, outName);
  updateJobProgress(jobId, {
    progress: 25,
    stage: "Menyusun komposisi foto & filter FFmpeg",
    etaSec: 5
  });
  const inputs = [];
  const filters = [];
  diskImages.forEach((imgPath, i) => {
    inputs.push("-loop", "1", "-t", String(perSlide), "-i", imgPath);
    filters.push(
      `[${i}:v]scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH},setsar=1,fps=30[v${i}]`
    );
  });
  const audioDisk = resolveLocalDiskPath(config.audioUrl);
  const concatInputs = diskImages.map((_, i) => `[v${i}]`).join("");
  const filterComplex = `${filters.join(";")};${concatInputs}concat=n=${diskImages.length}:v=1:a=0[vout]`;
  const ffArgs = ["-hide_banner", "-loglevel", "error", ...inputs];
  if (audioDisk) {
    ffArgs.push("-ss", String(Math.max(0, config.audioStartSec || 0)), "-i", audioDisk);
  }
  ffArgs.push("-filter_complex", filterComplex, "-map", "[vout]");
  if (audioDisk) {
    ffArgs.push("-map", `${diskImages.length}:a:0`, "-c:a", "aac", "-b:a", "128k", "-shortest");
  }
  ffArgs.push(
    "-t",
    String(totalSec),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "22",
    "-movflags",
    "+faststart",
    "-y",
    finalOutPath
  );
  updateJobProgress(jobId, {
    progress: 58,
    stage: "Encoding H.264 MP4 di server...",
    etaSec: 4
  });
  await runProcess(FFMPEG_BIN, ffArgs, ROOT_DIR, void 0, jobId);
  return outName;
}
async function processQueue() {
  if (workerActive) return;
  workerActive = true;
  while (renderQueue.length > 0) {
    const jobId = renderQueue.shift();
    if (cancelledJobs.has(jobId)) {
      cancelledJobs.delete(jobId);
      continue;
    }
    const jobRow = db.prepare("SELECT * FROM render_jobs WHERE id = ?").get(jobId);
    if (!jobRow || String(jobRow.status) === "cancelled") continue;
    activeRenderJobId = jobId;
    updateJobProgress(jobId, {
      status: "running",
      progress: 4,
      stage: "Memulai worker render...",
      etaSec: 20
    });
    try {
      const engine = String(jobRow.engine);
      const outputFile = engine === "remotion" ? await executeRemotionJob(jobRow) : await executeFfmpegSlideshowJob(jobRow);
      if (cancelledJobs.has(jobId)) {
        fs3.rmSync(path4.join(RENDERS_STORAGE_DIR, outputFile), { force: true });
        cancelledJobs.delete(jobId);
        continue;
      }
      const expires = new Date(Date.now() + BRAND_CONFIG.retentionHours * 60 * 60 * 1e3).toISOString();
      db.exec("BEGIN IMMEDIATE");
      try {
        updateJobProgress(jobId, {
          status: "completed",
          progress: 100,
          stage: "Selesai \u2014 siap diunduh",
          currentFrame: Number(jobRow.total_frames),
          etaSec: 0,
          outputFile,
          expiresAt: expires
        });
        db.prepare(
          `UPDATE owned_orders
           SET remaining_quota = MAX(0, remaining_quota - 1), updated_at = ?
           WHERE order_id = ?`
        ).run((/* @__PURE__ */ new Date()).toISOString(), String(jobRow.order_id));
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } catch (err) {
      if (cancelledJobs.has(jobId) || err instanceof Error && err.message === "CANCELLED") {
        updateJobProgress(jobId, {
          status: "cancelled",
          stage: "Dibatalkan \u2014 kuota tidak terpotong",
          etaSec: 0
        });
        cancelledJobs.delete(jobId);
      } else {
        updateJobProgress(jobId, {
          status: "failed",
          stage: "Render gagal \u2014 kuota tidak terpotong",
          errorMessage: err instanceof Error ? err.message : "Unknown render error",
          etaSec: 0
        });
      }
    } finally {
      activeRenderJobId = null;
    }
  }
  workerActive = false;
}
function enqueueRenderJob(jobId) {
  renderQueue.push(jobId);
  void processQueue();
}
function cancelRenderJob(jobId) {
  cancelledJobs.add(jobId);
  updateJobProgress(jobId, {
    status: "cancelled",
    stage: "Dibatalkan \u2014 kuota tidak terpotong",
    etaSec: 0
  });
  const proc = activeProcesses.get(jobId);
  if (proc?.pid) {
    if (process.platform === "win32") {
      execFile("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { windowsHide: true }, () => {
      });
    } else {
      proc.kill("SIGKILL");
    }
  }
}

// server/routes/admin.ts
var adminRouter = Router();
adminRouter.use(requireAdmin);
adminRouter.get("/overview", async (_req, res) => {
  try {
    const [
      users,
      recentTxs,
      recentOrders,
      recentJobs,
      revenueStats,
      completedRenders,
      ffmpegAvailable
    ] = await Promise.all([
      listAllUsers(),
      listRecentTransactions(50),
      listRecentOwnedOrders(50),
      listRecentCloudRenderJobs(30),
      getRevenueAndPaidStats(),
      countCompletedCloudRenderJobs(),
      checkFfmpegAvailable()
    ]);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const qrisMeta = getConfiguredQrisMeta();
    res.json({
      kpis: {
        totalRevenue: revenueStats.totalRevenue,
        paidTransactions: revenueStats.paidTransactions,
        totalUsers: users.length,
        totalOwnedOrders: recentOrders.length,
        completedRenders
      },
      health: {
        ok: true,
        db: isSupabaseConfigured() ? "supabase_postgres" : "sqlite",
        remotionAvailable: isRemotionAvailable(),
        remotionProjectDir: REMOTION_PROJECT_DIR,
        bundleReady: isBundleReady(),
        ffmpegAvailable,
        paymentProvider: PAYMENT_PROVIDER,
        qrisMerchantName: qrisMeta.merchantName,
        qrisNmid: qrisMeta.nmid,
        renderEngine: RENDER_ENGINE,
        telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID),
        googleAuthConfigured: Boolean(GOOGLE_CLIENT_ID),
        supabaseConfigured: isSupabaseConfigured(),
        activeRenderJobId: getActiveRenderJobId()
      },
      transactions: recentTxs.map((tx) => {
        const u = userMap.get(tx.userId);
        const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...clean } = tx;
        return {
          ...clean,
          userName: u?.name || "Pengguna",
          userEmail: u?.email || tx.userId
        };
      }),
      ownedOrders: recentOrders.map((ord) => {
        const u = userMap.get(ord.userId);
        const { userId: _u, ...clean } = ord;
        return {
          ...clean,
          userName: u?.name || "Pengguna",
          userEmail: u?.email || ord.userId
        };
      }),
      renderJobs: recentJobs.map((job) => {
        const u = userMap.get(job.userId);
        return {
          ...job,
          userEmail: u?.email || job.userId
        };
      })
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat ringkasan Admin."
    });
  }
});
adminRouter.post("/transactions/:txId/approve", async (req, res) => {
  try {
    const settled = await settleTransactionAndUnlockAsync(String(req.params.txId));
    if (!settled) {
      res.status(404).json({ error: "Transaksi tidak ditemukan." });
      return;
    }
    res.json({ transaction: settled });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menyetujui transaksi."
    });
  }
});
adminRouter.delete("/transactions/:txId", async (req, res) => {
  try {
    await deleteTransactionById(String(req.params.txId));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menghapus transaksi."
    });
  }
});
adminRouter.post("/orders/:orderId/grant-quota", async (req, res) => {
  try {
    const amount = Math.max(1, Math.min(50, Number(req.body?.amount ?? 5)));
    const updated = await adjustOwnedOrderQuota(String(req.params.orderId), amount, amount);
    if (!updated) {
      res.status(404).json({ error: "Order tidak ditemukan." });
      return;
    }
    res.json({ order: updated });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menambah kuota order."
    });
  }
});
adminRouter.delete("/orders/:orderId", async (req, res) => {
  try {
    await deleteOwnedOrderById(String(req.params.orderId));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menghapus order."
    });
  }
});
adminRouter.get("/settings", async (_req, res) => {
  try {
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat pengaturan toko."
    });
  }
});
adminRouter.post("/settings", async (req, res) => {
  try {
    const settings = await saveStoreSettings(req.body ?? {});
    res.json({ settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menyimpan pengaturan toko."
    });
  }
});
adminRouter.post("/remotion/prebuild-bundle", async (req, res) => {
  try {
    const force = Boolean(req.body?.force);
    await ensureRemotionBundle(force);
    res.json({ ok: true, bundleReady: isBundleReady() });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal build Remotion bundle."
    });
  }
});
var uploadPresetMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});
adminRouter.get("/presets", async (_req, res) => {
  try {
    const [presets, soldStats] = await Promise.all([listCatalog(), computeRealtimeSoldStats()]);
    res.json({
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown,
      storageMode: isSupabaseConfigured() ? "supabase" : "local"
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat daftar preset."
    });
  }
});
adminRouter.post("/presets", async (req, res) => {
  try {
    const name = String(req.body?.name ?? "").trim();
    const price = Number(req.body?.price ?? 0);
    if (!name || !Number.isFinite(price) || price < 1e3) {
      res.status(400).json({ error: "Nama preset dan harga minimal Rp 1.000 wajib diisi." });
      return;
    }
    const normalized = normalizePresetPayload({ ...req.body, name, price });
    const saved = await upsertCatalogPreset(normalized);
    const [presets, soldStats] = await Promise.all([listCatalog(), computeRealtimeSoldStats()]);
    res.json({
      preset: saved,
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menyimpan preset."
    });
  }
});
adminRouter.delete("/presets/:slug", async (req, res) => {
  try {
    await deleteCatalogPreset(String(req.params.slug));
    const [presets, soldStats] = await Promise.all([listCatalog(), computeRealtimeSoldStats()]);
    res.json({
      ok: true,
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menghapus preset."
    });
  }
});
adminRouter.post("/presets/restore-defaults", async (_req, res) => {
  try {
    const presets = await restoreBuiltInPresets();
    const soldStats = await computeRealtimeSoldStats();
    res.json({
      ok: true,
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memulihkan preset bawaan."
    });
  }
});
adminRouter.post("/presets/signed-upload", async (req, res) => {
  try {
    const fileName = String(req.body?.fileName ?? "preset.mp4");
    const contentType = String(req.body?.contentType ?? "application/octet-stream");
    const result = await createSignedPresetUpload(fileName, contentType);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal membuat signed upload URL."
    });
  }
});
adminRouter.post("/test-unlock", async (req, res) => {
  try {
    const slug = String(req.body?.slug ?? "").trim();
    if (!slug) {
      res.status(400).json({ error: "Slug preset wajib dikirim." });
      return;
    }
    const offer = await getCatalogOfferBySlug(slug) ?? getOfferBySlug(slug);
    if (!offer) {
      res.status(404).json({ error: "Preset tidak ditemukan." });
      return;
    }
    const user = req.user;
    await ensureUserPersisted(user);
    const existing = await getOwnedOrderByUserAndSlug(user.id, offer.slug);
    if (existing) {
      if (existing.remainingQuota <= 0) {
        const refilled = await adjustOwnedOrderQuota(existing.orderId, 10, 10);
        res.json({ order: refilled ?? existing });
        return;
      }
      const { userId: _u, ...clean } = existing;
      res.json({ order: clean });
      return;
    }
    const schema = getSchemaOrFallback(offer);
    const orderId = `ORD-ADM-${crypto7.randomBytes(3).toString("hex").toUpperCase()}`;
    const created = await createOwnedOrder({
      orderId,
      userId: user.id,
      slug: offer.slug,
      remainingQuota: 10,
      totalQuota: 10,
      config: JSON.parse(JSON.stringify(schema.defaults))
    });
    res.json({ order: created });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal membuka akses tes Admin."
    });
  }
});
adminRouter.post("/presets/upload", uploadPresetMemory.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "File media wajib diunggah." });
      return;
    }
    const uploaded = await uploadPresetMedia(
      req.file.originalname,
      req.file.mimetype,
      req.file.buffer
    );
    res.json(uploaded);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal mengunggah media preset."
    });
  }
});

// server/routes/auth.ts
import { Router as Router2 } from "express";
var authRouter = Router2();
var COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production" || process.env.RENDER === "true" || Boolean(process.env.VERCEL),
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1e3
};
authRouter.get("/me", (req, res) => {
  res.json({ user: req.user ?? null });
});
authRouter.get("/providers", (_req, res) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID || null,
    googleEnabled: Boolean(GOOGLE_CLIENT_ID),
    allowDemoLogin: ALLOW_DEMO_LOGIN
  });
});
authRouter.post("/google", async (req, res) => {
  if (!GOOGLE_CLIENT_ID) {
    res.status(503).json({ error: "Google Login belum dikonfigurasi (GOOGLE_CLIENT_ID kosong)." });
    return;
  }
  const credential = String(req.body?.credential ?? "").trim();
  if (!credential) {
    res.status(400).json({ error: "Credential token Google wajib dikirim." });
    return;
  }
  let payload;
  try {
    const resp = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { signal: AbortSignal.timeout(8e3) }
    );
    if (!resp.ok) {
      res.status(401).json({ error: "Token Google tidak valid atau kedaluwarsa." });
      return;
    }
    payload = await resp.json();
  } catch {
    res.status(502).json({ error: "Gagal memverifikasi token ke Google OAuth." });
    return;
  }
  const emailVerified = payload.email_verified === true || payload.email_verified === "true";
  const validIssuer = payload.iss === "https://accounts.google.com" || payload.iss === "accounts.google.com";
  const expiresAtMs = Number(payload.exp ?? 0) * 1e3;
  const email = String(payload.email ?? "").trim().toLowerCase();
  if (!email || !email.includes("@") || payload.aud !== GOOGLE_CLIENT_ID || !validIssuer || !emailVerified || !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
    res.status(401).json({ error: "Token Google tidak valid atau kedaluwarsa." });
    return;
  }
  const displayName = String(payload.name || email.split("@")[0] || "Pengguna Google").trim();
  const avatarUrl = payload.picture ? String(payload.picture) : null;
  const isAdmin = ADMIN_EMAILS.has(email);
  try {
    const user = await upsertGoogleUser({ email, displayName, avatarUrl, isAdmin });
    const token = signSessionCookie(user);
    res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
    res.json({ user });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memproses login Google."
    });
  }
});
authRouter.post("/register", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!name || !email || !email.includes("@")) {
    res.status(400).json({ error: "Nama dan email yang valid wajib diisi." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password minimal 6 karakter." });
    return;
  }
  if (ADMIN_EMAILS.has(email)) {
    res.status(403).json({ error: "Email admin hanya dapat masuk melalui Google Login resmi." });
    return;
  }
  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: "Email sudah terdaftar. Silakan masuk." });
      return;
    }
    const user = await registerPasswordUser({ name, email, password });
    const token = signSessionCookie(user);
    res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
    res.json({ user });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal mendaftarkan akun."
    });
  }
});
authRouter.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!email || !password) {
    res.status(400).json({ error: "Email dan password wajib diisi." });
    return;
  }
  if (!ALLOW_DEMO_LOGIN && (email === "admin@nishiro.studio" || email === "kreator@nishiro.studio")) {
    res.status(403).json({ error: "Akun demo dinonaktifkan di mode produksi." });
    return;
  }
  try {
    const found = await findUserByEmail(email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: "Email atau password salah." });
      return;
    }
    const { passwordHash: _p, createdAt: _c, ...user } = found;
    if (!ALLOW_DEMO_LOGIN) {
      user.role = ADMIN_EMAILS.has(email) ? "admin" : "user";
    } else if (ADMIN_EMAILS.has(email)) {
      user.role = "admin";
    }
    const token = signSessionCookie(user);
    res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
    res.json({ user });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal masuk ke akun."
    });
  }
});
authRouter.post("/demo", (req, res) => {
  if (!ALLOW_DEMO_LOGIN) {
    res.status(403).json({ error: "Login demo dinonaktifkan." });
    return;
  }
  const account = req.body?.account === "admin" ? "admin" : "user";
  const targetEmail = account === "admin" ? "admin@nishiro.studio" : "kreator@nishiro.studio";
  const userRow = db.prepare("SELECT * FROM users WHERE email = ?").get(targetEmail);
  if (!userRow) {
    res.status(404).json({ error: "Akun demo tidak ditemukan." });
    return;
  }
  const user = mapUserRow(userRow);
  const token = signSessionCookie(user);
  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user });
});
authRouter.post("/logout", (req, res) => {
  if (req.sessionToken) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(req.sessionToken);
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

// server/routes/cloud.ts
import crypto8 from "node:crypto";
import fs4 from "node:fs";
import path5 from "node:path";
import { Router as Router3 } from "express";
import multer2 from "multer";

// server/services/githubActionsWorker.ts
async function dispatchGithubActionsRender(params) {
  const { jobId, slug, remotionId, config, totalFrames, fps, testClip, buildPropsFn } = params;
  const markFailed = async (reason) => {
    await updateCloudRenderJob(jobId, {
      status: "failed",
      stage: "Gagal memicu GitHub Actions",
      errorMessage: reason,
      etaSec: 0
    });
  };
  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    await markFailed("GITHUB_TOKEN atau GITHUB_REPO belum diisi di environment server.");
    return;
  }
  const isHerPaper = slug === "her-paper-editorial" || remotionId === "HerPaperPreset";
  const isRetroCassette = slug === "retro-cassette-1x1" || remotionId === "RetroCassetteEdit";
  const compositionId = isHerPaper ? "HerPaperPreset" : isRetroCassette ? "RetroCassetteEdit" : "TehHijauEdit";
  const targetSlug = isHerPaper ? "her-paper-editorial" : isRetroCassette ? "retro-cassette-1x1" : "teh-hijau-edit";
  const props = buildPropsFn(targetSlug, config, PUBLIC_API_ORIGIN);
  const webhookUrl = `${PUBLIC_API_ORIGIN.replace(/\/+$/, "")}/api/cloud/webhook/render-complete`;
  const estTotalSec = testClip ? 80 : isHerPaper ? 420 : isRetroCassette ? 240 : 150;
  await updateCloudRenderJob(jobId, {
    status: "rendering",
    progress: 12,
    stage: "Mengirim job ke GitHub Actions cloud worker...",
    etaSec: estTotalSec
  });
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${encodeURIComponent(GITHUB_WORKFLOW_ID)}/dispatches`,
      {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ref: GITHUB_REF,
          inputs: {
            job_id: jobId,
            composition_id: compositionId,
            props_json: JSON.stringify(props),
            total_frames: String(totalFrames),
            fps: String(fps),
            scale: testClip ? "0.5" : "1",
            webhook_url: webhookUrl,
            webhook_secret: RENDER_WEBHOOK_SECRET || "dev-webhook-secret"
          }
        }),
        signal: AbortSignal.timeout(1e4)
      }
    );
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      await markFailed(`GitHub Actions HTTP ${res.status}: ${text.slice(0, 160)}`);
      return;
    }
    await updateCloudRenderJob(jobId, {
      status: "rendering",
      progress: 28,
      stage: "GitHub Actions Ubuntu worker sedang menyiapkan Chromium & merender MP4...",
      etaSec: testClip ? 65 : isHerPaper ? 390 : 135
    });
  } catch (err) {
    await markFailed(err instanceof Error ? err.message : "Gagal menghubungi GitHub Actions API.");
  }
}

// server/routes/cloud.ts
var cloudRouter = Router3();
var uploadMediaMemory = multer2({
  storage: multer2.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});
async function resolveAuthorizedOrder(orderId, user, slugHint) {
  const existing = await getAuthorizedOwnedOrder(orderId, user.id, user.role === "admin");
  if (existing) return existing;
  if (user.role === "admin" && orderId.startsWith("ORD-ADM-")) {
    const slug = slugHint || "teh-hijau-edit";
    const offer = await getCatalogOfferBySlug(slug) ?? getOfferBySlug(slug);
    if (!offer) return null;
    await ensureUserPersisted(user);
    const schema = getSchemaOrFallback(offer);
    const created = await createOwnedOrder({
      orderId,
      userId: user.id,
      slug: offer.slug,
      remainingQuota: 10,
      totalQuota: 10,
      config: JSON.parse(JSON.stringify(schema.defaults))
    });
    return { ...created, userId: user.id };
  }
  return null;
}
cloudRouter.get("/order/:orderId", requireAuth, async (req, res) => {
  try {
    const row = await resolveAuthorizedOrder(String(req.params.orderId), req.user);
    if (!row) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    const { userId: _u, ...order } = row;
    order.renderHistory = await listCloudRenderJobsForOrder(order.orderId);
    res.json({ order });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat data order."
    });
  }
});
cloudRouter.post("/save-config", requireAuth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? "");
    const config = req.body?.config;
    if (!orderId || !config) {
      res.status(400).json({ error: "orderId dan config wajib dikirim." });
      return;
    }
    const row = await resolveAuthorizedOrder(orderId, req.user);
    if (!row) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    const updated = await updateOwnedOrderConfig(orderId, config);
    if (!updated) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    res.json({ order: updated });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menyimpan pengaturan editor."
    });
  }
});
cloudRouter.post("/upload-photo", requireAuth, uploadMediaMemory.single("file"), async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? "");
    const slotKey = String(req.body?.slotKey ?? "");
    if (!orderId || !slotKey || !req.file) {
      res.status(400).json({ error: "orderId, slotKey, dan file foto wajib diisi." });
      return;
    }
    const row = await resolveAuthorizedOrder(orderId, req.user);
    if (!row) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    const uploaded = await uploadOrderMedia(
      orderId,
      "media",
      `${slotKey}_${req.file.originalname}`,
      req.file.mimetype || "image/jpeg",
      req.file.buffer
    );
    res.json({ url: uploaded.url, slotKey, storage: uploaded.storage });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal mengunggah foto."
    });
  }
});
cloudRouter.post("/save-sticker-mask", requireAuth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? "");
    const slotKey = String(req.body?.slotKey ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
    const dataUrl = String(req.body?.dataUrl ?? "");
    if (!orderId || !slotKey || !dataUrl.startsWith("data:image/png;base64,")) {
      res.status(400).json({ error: "Format PNG sticker tidak valid." });
      return;
    }
    const row = await resolveAuthorizedOrder(orderId, req.user);
    if (!row) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    const b64 = dataUrl.replace(/^data:image\/png;base64,/, "");
    const uploaded = await uploadOrderMedia(
      orderId,
      "stickers",
      `${slotKey}.png`,
      "image/png",
      Buffer.from(b64, "base64")
    );
    res.json({ url: uploaded.url, slotKey, storage: uploaded.storage });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal menyimpan stiker."
    });
  }
});
cloudRouter.post("/upload-audio", requireAuth, uploadMediaMemory.single("file"), async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? "");
    if (!orderId || !req.file) {
      res.status(400).json({ error: "orderId dan file audio wajib diisi." });
      return;
    }
    const row = await resolveAuthorizedOrder(orderId, req.user);
    if (!row) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    const uploaded = await uploadOrderMedia(
      orderId,
      "media",
      req.file.originalname,
      req.file.mimetype || "audio/mpeg",
      req.file.buffer
    );
    res.json({
      url: uploaded.url,
      fileName: req.file.originalname,
      storage: uploaded.storage
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal mengunggah audio."
    });
  }
});
cloudRouter.post("/preview-still", requireAuth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? "");
    const slug = String(req.body?.slug ?? "");
    const timeSec = Number(req.body?.timeSec ?? 0);
    const config = req.body?.config;
    const row = await resolveAuthorizedOrder(orderId, req.user, slug);
    if (!row || !config) {
      res.status(404).json({ error: "Order atau config tidak ditemukan." });
      return;
    }
    const result = await renderRemotionStill({ orderId, slug, timeSec, config });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal merender preview frame Remotion."
    });
  }
});
cloudRouter.post("/render", requireAuth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? "");
    const slug = String(req.body?.slug ?? "");
    const testClip = Boolean(req.body?.testClip);
    const config = req.body?.config;
    const row = await resolveAuthorizedOrder(orderId, req.user, slug);
    if (!row) {
      res.status(404).json({ error: "Order preset tidak ditemukan." });
      return;
    }
    if (row.remainingQuota <= 0) {
      res.status(402).json({ error: "Kuota render habis. Silakan top-up +5 kuota." });
      return;
    }
    const offer = await getCatalogOfferBySlug(slug) ?? getOfferBySlug(slug);
    const schema = getSchemaBySlug(slug);
    if (!offer) {
      res.status(400).json({ error: "Preset tidak valid." });
      return;
    }
    const activeConfig = config ?? row.config;
    await updateOwnedOrderConfig(orderId, activeConfig);
    const chosenPreset = schema?.renderPresets.find((p) => p.id === activeConfig.renderPresetId) ?? schema?.renderPresets[0];
    const isCloudWorker = RENDER_ENGINE === "github_actions";
    const engine = isCloudWorker ? "remotion" : REMOTION_SLUGS.has(slug) && isRemotionAvailable() ? "remotion" : "ffmpeg";
    const totalFrames = testClip ? Math.min(offer.totalFrames, 300) : offer.totalFrames;
    const resolutionLabel = testClip ? "Tes Cepat 5 Detik (540p)" : chosenPreset?.resolution ?? `${offer.width} \xD7 ${offer.height}`;
    const fpsLabel = chosenPreset?.fpsLabel ?? `${offer.fps} FPS`;
    const jobId = `job_${Date.now()}_${crypto8.randomBytes(3).toString("hex")}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const isLongComposition = totalFrames > 2e3;
    const createdJob = await createCloudRenderJob({
      id: jobId,
      orderId,
      userId: row.userId,
      slug,
      presetName: offer.name,
      engine,
      resolution: resolutionLabel,
      fpsLabel,
      renderPresetId: activeConfig.renderPresetId || "1080p60",
      testClip,
      totalFrames,
      etaSec: isCloudWorker ? testClip ? 85 : isLongComposition ? 420 : 165 : testClip ? 20 : 60,
      stage: isCloudWorker ? "Menghubungkan ke server render cloud GitHub Actions..." : "Menunggu antrean worker...",
      createdAt: now
    });
    if (isCloudWorker) {
      await dispatchGithubActionsRender({
        jobId,
        slug,
        remotionId: offer.remotionId,
        config: activeConfig,
        totalFrames,
        fps: offer.fps,
        testClip,
        buildPropsFn: buildRemotionProps
      });
      const updatedJob2 = await getCloudRenderJob(jobId) ?? createdJob;
      res.json({ job: updatedJob2 });
      return;
    }
    enqueueRenderJob(jobId);
    const updatedJob = await getCloudRenderJob(jobId) ?? createdJob;
    res.json({ job: updatedJob });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memulai render video."
    });
  }
});
cloudRouter.get("/jobs/:jobId", requireAuth, async (req, res) => {
  const job = await getCloudRenderJob(String(req.params.jobId));
  if (!job) {
    res.status(404).json({ error: "Job render tidak ditemukan." });
    return;
  }
  if (job.userId !== req.user.id && req.user.role !== "admin") {
    res.status(403).json({ error: "Tidak memiliki akses ke job ini." });
    return;
  }
  res.json({ job });
});
cloudRouter.post("/jobs/:jobId/cancel", requireAuth, async (req, res) => {
  const jobId = String(req.params.jobId);
  const job = await getCloudRenderJob(jobId);
  if (!job) {
    res.status(404).json({ error: "Job render tidak ditemukan." });
    return;
  }
  if (job.userId !== req.user.id && req.user.role !== "admin") {
    res.status(403).json({ error: "Tidak memiliki akses ke job ini." });
    return;
  }
  cancelRenderJob(jobId);
  await updateCloudRenderJob(jobId, {
    status: "cancelled",
    stage: "Dibatalkan \u2014 kuota tidak terpotong",
    etaSec: 0
  });
  const updated = await getCloudRenderJob(jobId) ?? { ...job, status: "cancelled" };
  res.json({ job: updated });
});
cloudRouter.get("/jobs/:jobId/download", requireAuth, async (req, res) => {
  const job = await getCloudRenderJob(String(req.params.jobId));
  if (!job || !job.outputFile) {
    res.status(404).json({ error: "File render belum tersedia." });
    return;
  }
  if (job.userId !== req.user.id && req.user.role !== "admin") {
    res.status(403).json({ error: "Tidak memiliki akses ke file ini." });
    return;
  }
  if (/^https?:\/\//i.test(job.outputFile)) {
    const fileName = `${job.slug}-${job.id}.mp4`;
    const targetUrl = job.outputFile.includes("/storage/v1/object/") ? `${job.outputFile}${job.outputFile.includes("?") ? "&" : "?"}download=${encodeURIComponent(fileName)}` : job.outputFile;
    res.redirect(targetUrl);
    return;
  }
  const filePath = path5.join(RENDERS_STORAGE_DIR, job.outputFile);
  if (!fs4.existsSync(filePath)) {
    res.status(404).json({ error: "File MP4 tidak ditemukan di server." });
    return;
  }
  const downloadName = `${job.slug}-${job.id}.mp4`;
  res.download(filePath, downloadName);
});
cloudRouter.post("/webhook/render-complete", async (req, res) => {
  const expectedSecret = RENDER_WEBHOOK_SECRET || "dev-webhook-secret";
  const providedSecret = String(req.headers["x-webhook-secret"] || "");
  if (providedSecret !== expectedSecret) {
    res.status(401).json({ error: "Webhook secret tidak valid." });
    return;
  }
  const jobId = String(req.body?.jobId || "");
  const status = String(req.body?.status || "completed");
  const videoUrl = String(req.body?.videoUrl || "");
  const errorMessage = req.body?.errorMessage ? String(req.body.errorMessage) : null;
  const job = await getCloudRenderJob(jobId);
  if (!job) {
    res.status(404).json({ error: "Render job tidak ditemukan." });
    return;
  }
  if (status === "failed") {
    await updateCloudRenderJob(jobId, {
      status: "failed",
      stage: "Cloud worker gagal \u2014 kuota aman",
      errorMessage: errorMessage || "Cloud render gagal",
      etaSec: 0
    });
    res.json({ ok: true, status: "failed" });
    return;
  }
  if (!videoUrl) {
    res.status(400).json({ error: "videoUrl wajib diisi saat completed." });
    return;
  }
  const wasCompleted = job.status === "completed";
  const expiresAt = new Date(Date.now() + BRAND_CONFIG.retentionHours * 60 * 60 * 1e3).toISOString();
  await updateCloudRenderJob(jobId, {
    status: "completed",
    progress: 100,
    stage: "Selesai di Cloud Worker \u2014 siap diunduh",
    currentFrame: job.totalFrames,
    etaSec: 0,
    outputFile: videoUrl,
    expiresAt
  });
  if (!wasCompleted) {
    await adjustOwnedOrderQuota(job.orderId, -1, 0);
  }
  res.json({ ok: true, status: "completed" });
});

// server/routes/payments.ts
import crypto9 from "node:crypto";
import { Router as Router4 } from "express";

// server/services/notifier.ts
async function sendTelegramText(text) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return { sent: false, skipped: true };
  }
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(TELEGRAM_BOT_TOKEN)}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text
        }),
        signal: AbortSignal.timeout(5e3)
      }
    );
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { sent: false, error: `Telegram HTTP ${res.status}: ${body.slice(0, 120)}` };
    }
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[notifier] Telegram notification skipped: ${message}`);
    return { sent: false, error: message };
  }
}
async function notifyNewQrisOrder(params) {
  const amountFmt = `Rp ${Math.round(params.totalPaid).toLocaleString("id-ID")}`;
  const text = [
    `[NISHIRO STUDIO] Invoice QRIS Baru`,
    `Kode: ${params.txCode}`,
    `Merchant: ${params.merchantName}`,
    `Total: ${amountFmt}`,
    `Pembeli: ${params.customerName} (${params.customerEmail})`,
    `Item: ${params.itemsSummary}`,
    `Status: MENUNGGU TRANSFER QRIS`
  ].join("\n");
  return sendTelegramText(text);
}
async function notifyRrnClaim(params) {
  const amountFmt = `Rp ${Math.round(params.totalPaid).toLocaleString("id-ID")}`;
  const text = [
    `[NISHIRO STUDIO] Klaim Bukti Bayar / RRN`,
    `Kode: ${params.txCode}`,
    `RRN / Ref: ${params.rrn}`,
    `Nominal: ${amountFmt}`,
    `Pembeli: ${params.customerEmail}`,
    `Aksi: Cek mutasi QRIS di GoPay Merchant & setujui di Dashboard Admin.`
  ].join("\n");
  return sendTelegramText(text);
}

// server/routes/payments.ts
var paymentsRouter = Router4();
paymentsRouter.get("/stats", async (_req, res) => {
  try {
    const stats = await computeRealtimeSoldStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat statistik penjualan."
    });
  }
});
paymentsRouter.get("/orders", requireAuth, async (req, res) => {
  try {
    const user = req.user;
    await ensureUserPersisted(user);
    const [ownedOrders, transactions, catalog] = await Promise.all([
      listOwnedOrdersForUser(user.id),
      listTransactionsForUser(user.id),
      listCatalog()
    ]);
    const catalogBySlug = new Map(catalog.map((p) => [p.slug, p]));
    const enrichedOrders = ownedOrders.map((ord) => {
      const offer = catalogBySlug.get(ord.slug);
      if (offer?.productType === "digital_file") {
        return {
          ...ord,
          digitalDownloadUrl: offer.downloadUrl || void 0,
          digitalInstructions: offer.downloadInstructions || void 0
        };
      }
      return ord;
    });
    res.json({ ownedOrders: enrichedOrders, transactions });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat riwayat pesanan."
    });
  }
});
paymentsRouter.post("/qris", requireAuth, async (req, res) => {
  try {
    const user = req.user;
    await ensureUserPersisted(user);
    const storeSettings = await getStoreSettings();
    const type = req.body?.type === "quota" ? "quota" : "preset";
    const promoCode = String(req.body?.promoCode ?? "").trim().toUpperCase();
    const targetOrderId = req.body?.orderId ? String(req.body.orderId) : null;
    let items = [];
    let subtotal = 0;
    let discount = 0;
    if (type === "quota") {
      if (!targetOrderId) {
        res.status(400).json({ error: "orderId wajib diisi untuk top-up kuota." });
        return;
      }
      const orderRow = await getAuthorizedOwnedOrder(targetOrderId, user.id, user.role === "admin");
      if (!orderRow) {
        res.status(404).json({ error: "Order preset tidak ditemukan." });
        return;
      }
      const offer = await getCatalogOfferBySlug(orderRow.slug) ?? getOfferBySlug(orderRow.slug);
      subtotal = storeSettings.topUpQuotaPrice;
      items = [
        {
          slug: orderRow.slug,
          name: `+${storeSettings.topUpQuotaAmount} Kuota Render (${offer?.name ?? orderRow.orderId})`,
          price: subtotal
        }
      ];
    } else {
      const slugs = Array.isArray(req.body?.slugs) ? req.body.slugs : [];
      const uniqueSlugs = Array.from(new Set(slugs)).filter(Boolean);
      for (const slug of uniqueSlugs) {
        const offer = await getCatalogOfferBySlug(slug) ?? getOfferBySlug(slug);
        if (offer && !offer.comingSoon) {
          items.push({ slug: offer.slug, name: offer.name, price: offer.price });
          subtotal += offer.price;
        }
      }
      if (items.length === 0) {
        res.status(400).json({ error: "Tidak ada preset valid yang dipilih." });
        return;
      }
      if (storeSettings.promoCode && promoCode === storeSettings.promoCode && subtotal >= storeSettings.promoMinSpend) {
        discount = Math.min(subtotal, storeSettings.promoDiscount);
      }
    }
    const uniqueCode = 100 + Math.floor(Math.random() * 800);
    const totalPaid = Math.max(0, subtotal - discount) + uniqueCode;
    const txId = `tx_${crypto9.randomBytes(6).toString("hex")}`;
    const txCode = `NS-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const charge = await createQrisCharge({
      txCode,
      grossAmount: totalPaid,
      customerEmail: user.email,
      customerName: user.name,
      items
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
      createdAt: now
    });
    await notifyNewQrisOrder({
      txCode,
      customerEmail: user.email,
      customerName: user.name,
      totalPaid,
      itemsSummary: items.map((i) => i.name).join(", "),
      merchantName: charge.merchantName || "NISHIRO_STORE"
    }).catch(() => {
    });
    res.json({
      transaction: mapped,
      qrImageUrl: charge.qrImageUrl ?? null,
      merchantName: charge.merchantName ?? null,
      nmid: charge.nmid ?? null,
      allowSandboxConfirm: ALLOW_SANDBOX_CONFIRM
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal membuat tagihan QRIS."
    });
  }
});
paymentsRouter.get("/qris/:txId", requireAuth, async (req, res) => {
  try {
    const tx = await getTransactionById(String(req.params.txId));
    if (!tx || tx.userId !== req.user.id && req.user.role !== "admin") {
      res.status(404).json({ error: "Transaksi tidak ditemukan." });
      return;
    }
    const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...cleanTx } = tx;
    const meta = getConfiguredQrisMeta();
    res.json({
      transaction: cleanTx,
      merchantName: meta.merchantName,
      nmid: meta.nmid,
      allowSandboxConfirm: ALLOW_SANDBOX_CONFIRM
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memeriksa status QRIS."
    });
  }
});
paymentsRouter.post("/qris/:txId/claim-rrn", requireAuth, async (req, res) => {
  try {
    const rrn = String(req.body?.rrn ?? "").trim();
    if (rrn.length < 6) {
      res.status(400).json({ error: "Masukkan minimal 6 digit nomor referensi (RRN)." });
      return;
    }
    const updated = await claimTransactionRrn(String(req.params.txId), req.user.id, rrn);
    if (!updated) {
      res.status(404).json({ error: "Transaksi tidak ditemukan." });
      return;
    }
    await notifyRrnClaim({
      txCode: updated.code,
      rrn,
      customerEmail: req.user.email,
      totalPaid: updated.totalPaid
    }).catch(() => {
    });
    const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...cleanTx } = updated;
    res.json({ transaction: cleanTx });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal mengirim klaim RRN."
    });
  }
});
paymentsRouter.post("/qris/:txId/confirm-sandbox", requireAuth, async (req, res) => {
  if (!ALLOW_SANDBOX_CONFIRM) {
    res.status(403).json({
      error: "Konfirmasi sandbox dinonaktifkan. Gunakan verifikasi RRN atau persetujuan Admin."
    });
    return;
  }
  try {
    const tx = await getTransactionById(String(req.params.txId));
    if (!tx || tx.userId !== req.user.id) {
      res.status(404).json({ error: "Transaksi tidak ditemukan." });
      return;
    }
    const settled = await settleTransactionAndUnlockAsync(tx.id);
    res.json({ transaction: settled });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal konfirmasi transaksi sandbox."
    });
  }
});
paymentsRouter.post("/webhook/midtrans", async (req, res) => {
  const {
    order_id: orderId,
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: signatureKey,
    transaction_status: txStatus
  } = req.body ?? {};
  if (!verifyMidtransSignature(String(orderId), String(statusCode), String(grossAmount), String(signatureKey))) {
    res.status(403).json({ error: "Invalid signature" });
    return;
  }
  try {
    if (txStatus === "settlement" || txStatus === "capture") {
      const tx = await getTransactionByCode(String(orderId));
      if (tx) {
        await settleTransactionAndUnlockAsync(tx.id);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memproses webhook Midtrans."
    });
  }
});

// server/routes/system.ts
import { Router as Router5 } from "express";
var systemRouter = Router5();
systemRouter.get("/health", async (_req, res) => {
  const ffmpegAvailable = await checkFfmpegAvailable();
  const qrisMeta = getConfiguredQrisMeta();
  res.json({
    ok: true,
    db: isSupabaseConfigured() ? "supabase_postgres" : "sqlite",
    remotionAvailable: isRemotionAvailable(),
    remotionProjectDir: REMOTION_PROJECT_DIR,
    bundleReady: isBundleReady(),
    ffmpegAvailable,
    paymentProvider: PAYMENT_PROVIDER,
    qrisMerchantName: qrisMeta.merchantName,
    qrisNmid: qrisMeta.nmid,
    renderEngine: RENDER_ENGINE,
    telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID),
    googleAuthConfigured: Boolean(GOOGLE_CLIENT_ID),
    supabaseConfigured: isSupabaseConfigured(),
    activeRenderJobId: getActiveRenderJobId()
  });
});
systemRouter.get("/catalog", async (_req, res) => {
  try {
    const rawPresets = await listCatalog();
    const presets = rawPresets.map(({ downloadUrl, ...rest }) => ({
      ...rest,
      hasDownloadFile: Boolean(downloadUrl)
    }));
    res.json({
      presets,
      storageMode: isSupabaseConfigured() ? "supabase" : "local"
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat katalog preset."
    });
  }
});
systemRouter.get("/settings", async (_req, res) => {
  try {
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memuat pengaturan toko."
    });
  }
});

// server/app.ts
ensureServerDirectories();
var app = express();
app.set("trust proxy", 1);
app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "25mb" }));
app.use(attachUser);
app.use("/storage", express.static(STORAGE_DIR));
app.use("/samples", express.static(SAMPLES_DIR));
app.use("/previews", express.static(PREVIEWS_DIR));
app.use("/api", systemRouter);
app.use("/api/auth", authRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/cloud", cloudRouter);
app.use("/api/admin", adminRouter);
if (!IS_SERVERLESS && fs5.existsSync(path6.join(DIST_DIR, "index.html"))) {
  app.use(express.static(DIST_DIR));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/storage/")) {
      return next();
    }
    res.sendFile(path6.join(DIST_DIR, "index.html"));
  });
}
var app_default = app;
export {
  app,
  app_default as default
};
