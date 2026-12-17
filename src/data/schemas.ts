import type { EditorTabMeta, RenderPresetOption, TemplateOffer, TemplateSchema } from '../types/preset';

const BASE_TABS: EditorTabMeta[] = [
  { id: 'media', code: '01', label: 'FOTO & STIKER', color: 'blue' },
  { id: 'text', code: '02', label: 'TEKS & WARNA', color: 'ochre' },
  { id: 'audio', code: '03', label: 'AUDIO & EXPORT', color: 'mint' },
];

const STANDARD_EXPORT_PRESETS: RenderPresetOption[] = [
  {
    id: '1080p60',
    label: 'Full HD TikTok',
    resolution: '1080 × 1920',
    fpsLabel: '60 FPS · High Bitrate',
    badge: 'REKOMENDASI',
  },
  {
    id: '2k60',
    label: '2K Master Studio',
    resolution: '1440 × 2560',
    fpsLabel: '60 FPS · Ultra Crisp',
    badge: 'PRO',
  },
  {
    id: 'draft540',
    label: 'Fast Draft 540p',
    resolution: '540 × 960',
    fpsLabel: '60 FPS · Render Kilat',
    badge: 'HEMAT WAKTU',
  },
];

export const TEMPLATE_SCHEMAS: Record<string, TemplateSchema> = {
  'her-paper-editorial': {
    slug: 'her-paper-editorial',
    tabs: BASE_TABS,
    mediaSlots: [
      { key: 'photo01', label: 'Foto 01 — Amplop & Polaroid Pembuka', hint: 'Muncul dari amplop kertas di babak 1 & kolase finale', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo02', label: 'Foto 02 — Torn Paper Sanctuary', hint: 'Babak 2 sobekan kertas vertikal & kolase finale', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo03', label: 'Foto 03 — X-Tape Gallery 01', hint: 'Babak 3 foto pertama dengan selotip kertas', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo04', label: 'Foto 04 — X-Tape Gallery 02', hint: 'Babak 3 foto kedua dengan selotip kertas', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo05', label: 'Foto 05 — X-Tape Lock 03', hint: 'Babak 3 penutup galeri X-Tape', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo06', label: 'Foto 06 — Paper Heart Alive', hint: 'Babak 4 kertas arang & hati kertas hidup kembali', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo07', label: 'Foto 07 — Scorched Puzzle', hint: 'Babak 5 efek tepi kertas terbakar & puzzle magnet', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo08', label: 'Foto 08 — Pop-Up Spread Kiri', hint: 'Babak 6 halaman pop-up editorial finale', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo09', label: 'Foto 09 — Pop-Up Spread Utama', hint: 'Babak 6 foto puncak kartu ucapan finale', supportsCrop: true, defaultCrop: 'top' },
    ],
    textFields: [
      { key: 'headline', label: 'Judul Pembuka Finale', placeholder: 'Happy Birthday,', type: 'text', maxLength: 32, group: 'Kartu Editorial Finale' },
      { key: 'recipientName', label: 'Nama Penerima / Judul Utama', placeholder: 'Someone Special', type: 'text', maxLength: 36, group: 'Kartu Editorial Finale' },
      { key: 'dateStamp', label: 'Stempel Tanggal Arsip', placeholder: '12 · 17 · 26', type: 'text', maxLength: 24, group: 'Kartu Editorial Finale' },
      { key: 'closingMessage', label: 'Pesan Penutup Surat Kertas', placeholder: 'Tulis pesan hangat di halaman pop-up terakhir...', type: 'textarea', maxLength: 260, group: 'Kartu Editorial Finale' },
    ],
    colorFields: [
      {
        key: 'accentColor',
        label: 'Warna Tinta Stempel & Aksen',
        swatches: ['#D63329', '#1E3A5F', '#6A9E5B', '#B45309', '#18191B'],
      },
    ],
    scenes: [
      { id: 'hp1', code: 'CH-01', label: 'Origami Map', timeSec: 0.0, description: 'Peta kertas katun, pesawat origami, & amplop polaroid' },
      { id: 'hp2', code: 'CH-02', label: 'Paper Sanctuary', timeSec: 7.0, description: 'Kertas kusut membuka polaroid sobekan vertikal' },
      { id: 'hp3', code: 'CH-03', label: 'X-Tape Gallery', timeSec: 13.2, description: 'Sobekan kertas kelopak & galeri 3 foto selotip X-Tape' },
      { id: 'hp4', code: 'CH-04', label: 'Paper Heart', timeSec: 26.8, description: 'Kertas arang gelap & hati paper-cut yang kembali hidup' },
      { id: 'hp5', code: 'CH-05', label: 'Burn & Puzzle', timeSec: 39.8, description: 'Efek tepi kertas hangus & kepingan puzzle menyatu' },
      { id: 'hp6', code: 'CH-06', label: 'Pop-Up Finale', timeSec: 51.0, description: 'Bunga kering, burung origami, & kartu ucapan editorial' },
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo01: '/samples/paper-preset/tpl_01.jpg',
        photo02: '/samples/paper-preset/tpl_02.jpg',
        photo03: '/samples/paper-preset/tpl_03.jpg',
        photo04: '/samples/paper-preset/tpl_04.jpg',
        photo05: '/samples/paper-preset/tpl_05.jpg',
        photo06: '/samples/paper-preset/tpl_06.jpg',
        photo07: '/samples/paper-preset/tpl_07.jpg',
        photo08: '/samples/paper-preset/tpl_08.jpg',
        photo09: '/samples/paper-preset/tpl_09.jpg',
      },
      crops: {},
      stickerMasks: {},
      texts: {
        headline: 'Happy Birthday,',
        recipientName: 'Someone Special',
        dateStamp: '12 · 17 · 26',
        closingMessage:
          'I never really knew what I was looking for—until I found you. Thank you for being my favorite chapter, my calm, and my home.',
      },
      colors: {
        accentColor: '#D63329',
      },
      audioUrl: '/samples/audio/her-paper-65s.mp3',
      audioFileName: 'her-paper-65s.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '1080p60',
      selectedAspect: '9:16',
      stickerMode: 'rounded',
      stickerFraming: 'upper',
      calendarDay: 17,
    },
  },

  'her-minimalist-sky': {
    slug: 'her-minimalist-sky',
    tabs: BASE_TABS,
    mediaSlots: [
      { key: 'blossomCover', label: 'Cover Lukisan / Pembuka', hint: 'Muncul di babak 1 sebelum foto utama', supportsCrop: true, defaultCrop: 'center' },
      { key: 'p01', label: 'Foto 01 — Langit Bintang', hint: 'Babak 5 pencarian malam', supportsCrop: true, defaultCrop: 'center' },
      { key: 'p02', label: 'Foto 02 — Galeri Kiri', hint: 'Babak 3 kolase minimalis', supportsCrop: true, defaultCrop: 'top' },
      { key: 'p03', label: 'Foto 03 — Galeri Tengah', hint: 'Babak 3 fokus utama', supportsCrop: true, defaultCrop: 'top' },
      { key: 'p04', label: 'Foto 04 — Galeri Kanan', hint: 'Babak 3 bingkai akhir', supportsCrop: true, defaultCrop: 'center' },
      { key: 'p05', label: 'Foto 05 — Detak Malam A', hint: 'Babak 4 midnight heartbeat', supportsCrop: true, defaultCrop: 'top' },
      { key: 'p06', label: 'Foto 06 — Detak Malam B', hint: 'Babak 4 pasangan bingkai', supportsCrop: true, defaultCrop: 'top' },
      { key: 'p07', label: 'Foto 07 — Potret Iris Pembuka', hint: 'Muncul pas transisi bunga babak 1', supportsCrop: true, defaultCrop: 'top' },
      { key: 'p08', label: 'Foto 08 — Misty Calm', hint: 'Babak 2 kartu 3D kabut fajar', supportsCrop: true, defaultCrop: 'top' },
      { key: 'p09', label: 'Foto 09 — Grand Finale', hint: 'Klimaks bunga mekar babak 6', supportsCrop: true, defaultCrop: 'top' },
    ],
    textFields: [
      { key: 'recipientName', label: 'Nama Penerima / Judul Utama', placeholder: 'Contoh: Nama Pasangan', type: 'text', maxLength: 36, group: 'Identitas Video' },
      { key: 'birthdayDate', label: 'Tanggal Spesial / Label', placeholder: 'Contoh: 01 JANUARI 2027', type: 'text', maxLength: 32, group: 'Identitas Video' },
      { key: 'closingMessage', label: 'Pesan Kartu Ucapan Finale', placeholder: 'Tulis pesan penutup untuk babak terakhir...', type: 'textarea', maxLength: 280, group: 'Kartu Ucapan Akhir' },
    ],
    scenes: [
      { id: 's1', code: '01', label: 'Opening Dawn', timeSec: 0.0, description: 'Kartu musik melayang + ranting bunga mekar' },
      { id: 's2', code: '02', label: 'Misty Calm', timeSec: 7.0, description: 'Kartu 3D kabut fajar & tipografi roman' },
      { id: 's3', code: '03', label: 'Blink Gallery', timeSec: 13.2, description: 'Transisi kedip mata + galeri 3 bingkai' },
      { id: 's4', code: '04', label: 'Midnight ECG', timeSec: 26.8, description: 'Langit malam berbintang + garis detak jantung' },
      { id: 's5', code: '05', label: 'Starlit Dawn', timeSec: 39.8, description: 'Cahaya fajar terbit menuju puncak' },
      { id: 's6', code: '06', label: 'Grand Finale', timeSec: 51.0, description: 'Judul italic, bunga mekar penuh & kartu ucapan' },
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        blossomCover: '/samples/generic/blossom-sky.jpg',
        p01: '/samples/teh-hijau/teh-hijau-1.jpg',
        p02: '/samples/teh-hijau/teh-hijau-2.jpg',
        p03: '/samples/teh-hijau/teh-hijau-3.jpg',
        p04: '/samples/generic/blossom-sky.jpg',
        p05: '/samples/teh-hijau/teh-hijau-1.jpg',
        p06: '/samples/teh-hijau/teh-hijau-2.jpg',
        p07: '/samples/teh-hijau/teh-hijau-3.jpg',
        p08: '/samples/generic/blossom-sky.jpg',
        p09: '/samples/teh-hijau/teh-hijau-1.jpg',
      },
      crops: {},
      stickerMasks: {},
      texts: {
        recipientName: 'Nama Pasangan',
        birthdayDate: '01 JANUARI 2027',
        closingMessage:
          'Terima kasih sudah menjadi bagian paling hangat dalam cerita tahun ini. Semoga semua langkah baik selalu menyertai ke depan.',
      },
      colors: {},
      audioUrl: '/samples/audio/dawn-piano-65s.mp3',
      audioFileName: 'dawn-piano-65s.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '1080p60',
      selectedAspect: '9:16',
      stickerMode: 'diecut',
      stickerFraming: 'upper',
      calendarDay: 1,
    },
  },

  'her-wrapped-birthday': {
    slug: 'her-wrapped-birthday',
    tabs: BASE_TABS,
    mediaSlots: [
      { key: 'photo01', label: 'Foto 01 — Cover Utama', hint: 'Muncul di pembuka & finale', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo02', label: 'Foto 02 — Kartu Statistik', hint: 'Babak Wrapped Now Playing', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo03', label: 'Foto 03 — Montase 1', hint: 'Montase cepat beat awal', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo04', label: 'Foto 04 — Montase 2', hint: 'Montase cepat beat awal', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo05', label: 'Foto 05 — Kolase Grid A', hint: 'Grid cerita bagian tengah', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo06', label: 'Foto 06 — Kolase Grid B', hint: 'Muncul di Part 1 & Part 2', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo07', label: 'Foto 07 — Polaroid A', hint: 'Frame polaroid miring', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo08', label: 'Foto 08 — Polaroid B', hint: 'Frame polaroid & finale', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo09', label: 'Foto 09 — Flash Cut A', hint: 'Transisi beat cepat', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo10', label: 'Foto 10 — Spotlight', hint: 'Babak Now Playing', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo11', label: 'Foto 11 — Memory Lane', hint: 'Babak menuju penutup', supportsCrop: true, defaultCrop: 'top' },
      { key: 'photo12', label: 'Foto 12 — Penutup Film', hint: 'Muncul saat fade akhir', supportsCrop: true, defaultCrop: 'top' },
    ],
    textFields: [
      { key: 'recipientName', label: 'Nama Utama / Top Artist', placeholder: 'Contoh: Nama Pasangan', type: 'text', maxLength: 36, group: 'Profil Wrapped' },
      { key: 'birthdayDate', label: 'Tanggal / Edisi Tahun', placeholder: 'Contoh: 01 JANUARI 2027', type: 'text', maxLength: 32, group: 'Profil Wrapped' },
      { key: 'closingMessage', label: 'Catatan Penutup Film', placeholder: 'Tulis surat pendek untuk akhir video...', type: 'textarea', maxLength: 280, group: 'Penutup' },
    ],
    scenes: [
      { id: 'w1', code: '01', label: 'Wrapped Intro', timeSec: 0.0, description: 'Story bar + statistik pembuka ala Wrapped' },
      { id: 'w2', code: '02', label: 'Fast Montage', timeSec: 13.5, description: 'Potongan foto cepat mengikuti tempo lagu' },
      { id: 'w3', code: '03', label: 'Now Playing', timeSec: 26.8, description: 'Pemutar musik interaktif + lirik berjalan' },
      { id: 'w4', code: '04', label: 'Floral Memory', timeSec: 41.0, description: 'Bingkai bunga dan kilas balik foto' },
      { id: 'w5', code: '05', label: 'Movie Ending', timeSec: 54.0, description: 'Kartu ucapan panjang + fade-to-black sinematik' },
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo01: '/samples/teh-hijau/teh-hijau-1.jpg',
        photo02: '/samples/teh-hijau/teh-hijau-2.jpg',
        photo03: '/samples/teh-hijau/teh-hijau-3.jpg',
        photo04: '/samples/generic/blossom-sky.jpg',
        photo05: '/samples/teh-hijau/teh-hijau-1.jpg',
        photo06: '/samples/teh-hijau/teh-hijau-2.jpg',
        photo07: '/samples/teh-hijau/teh-hijau-3.jpg',
        photo08: '/samples/generic/blossom-sky.jpg',
        photo09: '/samples/teh-hijau/teh-hijau-1.jpg',
        photo10: '/samples/teh-hijau/teh-hijau-2.jpg',
        photo11: '/samples/teh-hijau/teh-hijau-3.jpg',
        photo12: '/samples/generic/blossom-sky.jpg',
      },
      crops: {},
      stickerMasks: {},
      texts: {
        recipientName: 'Nama Pasangan',
        birthdayDate: '01 JANUARI 2027',
        closingMessage:
          'Terima kasih sudah jadi tokoh utama paling hangat sepanjang tahun ini. Selamat merayakan babak berikutnya.',
      },
      colors: {},
      audioUrl: '/samples/audio/dawn-piano-65s.mp3',
      audioFileName: 'dawn-piano-65s.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '1080p60',
      selectedAspect: '9:16',
      stickerMode: 'diecut',
      stickerFraming: 'upper',
      calendarDay: 1,
    },
  },

  'teh-hijau-edit': {
    slug: 'teh-hijau-edit',
    tabs: BASE_TABS,
    supportsStickerMode: true,
    mediaSlots: [
      { key: 'photo1', label: 'Slot 01 — Polaroid Kiri', hint: 'Muncul di scene Dual Polaroid & Kolase', supportsStickerAI: true, supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo2', label: 'Slot 02 — Printer Slot & Polaroid Kanan', hint: 'Keluar dari slot printer + kolase utama', supportsStickerAI: true, supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo3', label: 'Slot 03 — Layar Digicam Penutup', hint: 'Tampil di viewfinder kamera silver outro', supportsStickerAI: true, supportsCrop: true, defaultCrop: 'center' },
    ],
    textFields: [
      { key: 'songTitle', label: 'Judul Lagu / Stiker Header', placeholder: 'Contoh: TEH HIJAU — TULUS', type: 'text', maxLength: 40, group: 'Teks Lirik & Stiker' },
      { key: 'watermarkTag', label: 'Tag Akun / Watermark Kamera', placeholder: 'Contoh: @studio.kamu', type: 'text', maxLength: 28, group: 'Teks Lirik & Stiker' },
      { key: 'lyricHook', label: 'Lirik Drop Utama', placeholder: 'Contoh: MUNGKIN!', type: 'text', maxLength: 24, group: 'Teks Lirik & Stiker' },
    ],
    colorFields: [
      { key: 'matchaColor', label: 'Warna Aksen Utama', swatches: ['#6A9E5B', '#FF4D00', '#2E6BE6', '#D99B16', '#18191B'] },
      { key: 'creamBg', label: 'Warna Kertas Grid', swatches: ['#FAF6EE', '#F4F4F0', '#FFF3D6', '#EBF3EA'] },
      { key: 'stampColor', label: 'Warna Stempel & Badge', swatches: ['#E04F3E', '#FF4D00', '#1D39C4', '#0F766E'] },
    ],
    scenes: [
      { id: 't1', code: '01', label: 'Kaca Pembesar', timeSec: 0.0, description: 'Ilustrasi gelas matcha + kaca pembesar' },
      { id: 't2', code: '02', label: 'Roda Siklus', timeSec: 4.3, description: 'Roda siklus berputar + stiker daun teh' },
      { id: 't3', code: '03', label: 'Drop Mungkin!', timeSec: 9.0, description: 'Sunburst drop + teks outline tebal' },
      { id: 't4', code: '04', label: 'Dual Polaroid', timeSec: 10.6, description: 'Dua polaroid berstempel goyang' },
      { id: 't5', code: '05', label: 'Printer Slot', timeSec: 13.0, description: 'Foto keluar dari mesin printer instan' },
      { id: 't6', code: '06', label: 'Kolase 3 Foto', timeSec: 15.4, description: 'Kolase 3 foto + stiker hati gembok' },
      { id: 't7', code: '07', label: 'Digicam Outro', timeSec: 18.4, description: 'Frame kamera digital perak 2000-an' },
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo1: '/samples/teh-hijau/teh-hijau-1.jpg',
        photo2: '/samples/teh-hijau/teh-hijau-2.jpg',
        photo3: '/samples/teh-hijau/teh-hijau-3.jpg',
      },
      crops: { photo1: 'center', photo2: 'center', photo3: 'center' },
      stickerMasks: {},
      texts: {
        songTitle: 'TEH HIJAU — TULUS',
        watermarkTag: '@nishiro.studio',
        lyricHook: 'MUNGKIN!',
      },
      colors: {
        matchaColor: '#6A9E5B',
        creamBg: '#FAF6EE',
        stampColor: '#E04F3E',
      },
      audioUrl: '/samples/audio/teh-hijau-20s.mp3',
      audioFileName: 'teh-hijau-20s.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '1080p60',
      selectedAspect: '9:16',
      stickerMode: 'diecut',
      stickerFraming: 'upper',
      calendarDay: 12,
    },
  },

  'sticker-beat-drop': {
    slug: 'sticker-beat-drop',
    tabs: BASE_TABS,
    supportsStickerMode: true,
    supportsCalendarDate: true,
    mediaSlots: [
      { key: 'sticker1', label: 'Stiker 01 — Foto Pantun Awal', hint: 'Otomatis dipotong outline putih', supportsStickerAI: true, supportsCrop: true, defaultCrop: 'top' },
      { key: 'sticker2', label: 'Stiker 02 — Foto Printer Drop', hint: 'Keluar dari slot saat beat masuk', supportsStickerAI: true, supportsCrop: true, defaultCrop: 'top' },
      { key: 'sticker3', label: 'Stiker 03 — Foto Digicam', hint: 'Kolase akhir di layar kamera', supportsStickerAI: true, supportsCrop: true, defaultCrop: 'center' },
    ],
    textFields: [
      { key: 'monthLabel', label: 'Bulan Kalender', placeholder: 'Contoh: DESEMBER', type: 'text', maxLength: 18, group: 'Scene Kalender' },
      { key: 'hookText', label: 'Kata Klimaks Beat Drop', placeholder: 'Contoh: DATANG!', type: 'text', maxLength: 20, group: 'Beat Drop' },
      { key: 'stampText', label: 'Teks Stempel', placeholder: 'Contoh: LAGI', type: 'text', maxLength: 12, group: 'Beat Drop' },
      { key: 'cameraTag', label: 'Label Kamera', placeholder: 'Contoh: DSC_0001', type: 'text', maxLength: 18, group: 'Outro Digicam' },
    ],
    colorFields: [
      { key: 'sunburstColor', label: 'Warna Sunburst Beat', swatches: ['#FFD426', '#FF4D00', '#A3E635', '#60A5FA'] },
    ],
    scenes: [
      { id: 'b1', code: '01', label: 'Sumur & Bebek', timeSec: 0.0, description: 'Ilustrasi vektor pembuka' },
      { id: 'b2', code: '02', label: 'Kalender', timeSec: 6.0, description: 'Lingkari tanggal pilihanmu' },
      { id: 'b3', code: '03', label: 'Beat Drop', timeSec: 9.5, description: 'Stiker die-cut goyang mengikuti beat' },
      { id: 'b4', code: '04', label: 'Digicam Finale', timeSec: 15.0, description: 'Tutup dengan frame kamera retro' },
    ],
    renderPresets: [
      { id: '1080x1350', label: '4:5 Feed HD', resolution: '1080 × 1350', fpsLabel: '60 FPS', badge: 'REKOMENDASI' },
      { id: '1440x1800', label: '4:5 2K Master', resolution: '1440 × 1800', fpsLabel: '60 FPS', badge: 'PRO' },
      { id: 'draft540', label: 'Fast Draft 540p', resolution: '540 × 675', fpsLabel: '30 FPS · Kilat', badge: 'KILAT' },
    ],
    defaults: {
      media: {
        sticker1: '/samples/teh-hijau/teh-hijau-1.jpg',
        sticker2: '/samples/teh-hijau/teh-hijau-2.jpg',
        sticker3: '/samples/teh-hijau/teh-hijau-3.jpg',
      },
      crops: { sticker1: 'top', sticker2: 'top', sticker3: 'center' },
      stickerMasks: {},
      texts: {
        monthLabel: 'DESEMBER',
        hookText: 'DATANG!',
        stampText: 'LAGI',
        cameraTag: 'DSC_0026',
      },
      colors: {
        sunburstColor: '#FFD426',
      },
      audioUrl: '/samples/audio/teh-hijau-20s.mp3',
      audioFileName: 'beat-drop-pantun.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '1080x1350',
      selectedAspect: '4:5',
      stickerMode: 'diecut',
      stickerFraming: 'upper',
      calendarDay: 12,
    },
  },

  'rekap-tahun-dual': {
    slug: 'rekap-tahun-dual',
    tabs: BASE_TABS,
    mediaSlots: [
      { key: 'recap1', label: 'Momen 01 — Awal Tahun', hint: 'Slide pembuka rekap', supportsCrop: true, defaultCrop: 'center' },
      { key: 'recap2', label: 'Momen 02 — Liburan', hint: 'Polaroid loop 1', supportsCrop: true, defaultCrop: 'center' },
      { key: 'recap3', label: 'Momen 03 — Favorit', hint: 'Polaroid loop 2', supportsCrop: true, defaultCrop: 'top' },
      { key: 'recap4', label: 'Momen 04 — Tongkrongan', hint: 'Kolase horizontal/vertikal', supportsCrop: true, defaultCrop: 'center' },
      { key: 'recap5', label: 'Momen 05 — Pencapaian', hint: 'Spotlight teks 3D', supportsCrop: true, defaultCrop: 'top' },
      { key: 'recap6', label: 'Momen 06 — Akhir Tahun', hint: 'Penutup Rekap 2026', supportsCrop: true, defaultCrop: 'top' },
    ],
    textFields: [
      { key: 'recapTitle', label: 'Judul Rekap Utama', placeholder: 'Contoh: REKAP 2026', type: 'text', maxLength: 24, group: 'Header Rekap' },
      { key: 'recapSub', label: 'Subjudul / Nama Kamu', placeholder: 'Contoh: DIRANGKUM OLEH RAKA', type: 'text', maxLength: 36, group: 'Header Rekap' },
      { key: 'closingMessage', label: 'Pesan Tahun Baru', placeholder: 'Terima kasih 2026...', type: 'textarea', maxLength: 180, group: 'Penutup' },
    ],
    colorFields: [
      { key: 'accentColor', label: 'Warna Aksen Teks', swatches: ['#FF4D00', '#2E6BE6', '#00A859', '#D99B16'] },
    ],
    scenes: [
      { id: 'r1', code: '01', label: 'Title Card', timeSec: 0.0, description: 'Tipografi tahun raksasa + countdown' },
      { id: 'r2', code: '02', label: 'Auto Loop', timeSec: 6.5, description: 'Polaroid meluncur sinkron beat' },
      { id: 'r3', code: '03', label: 'Highlight Reel', timeSec: 14.0, description: 'Montase 6 momen terbaik' },
      { id: 'r4', code: '04', label: 'Outro 2027', timeSec: 21.5, description: 'Pesan penutup dual rasio' },
    ],
    renderPresets: [
      { id: '9:16-1080', label: 'TikTok / Reels 9:16', resolution: '1080 × 1920', fpsLabel: '60 FPS', badge: 'VERTIKAL' },
      { id: '16:9-1080', label: 'YouTube / TV 16:9', resolution: '1920 × 1080', fpsLabel: '60 FPS', badge: 'LANDSCAPE' },
    ],
    defaults: {
      media: {
        recap1: '/samples/teh-hijau/teh-hijau-1.jpg',
        recap2: '/samples/teh-hijau/teh-hijau-2.jpg',
        recap3: '/samples/teh-hijau/teh-hijau-3.jpg',
        recap4: '/samples/generic/blossom-sky.jpg',
        recap5: '/samples/teh-hijau/teh-hijau-1.jpg',
        recap6: '/samples/teh-hijau/teh-hijau-2.jpg',
      },
      crops: {},
      stickerMasks: {},
      texts: {
        recapTitle: 'REKAP 2026',
        recapSub: 'DIRANGKUM OLEH STUDIO KAMU',
        closingMessage: 'Semua tawa, perjalanan, dan pelajaran terbaik tahun ini tersimpan rapi di sini.',
      },
      colors: {
        accentColor: '#FF4D00',
      },
      audioUrl: '/samples/audio/dawn-piano-65s.mp3',
      audioFileName: 'year-recap-anthem.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '9:16-1080',
      selectedAspect: '9:16',
      stickerMode: 'rounded',
      stickerFraming: 'upper',
      calendarDay: 31,
    },
  },

  'retro-cassette-1x1': {
    slug: 'retro-cassette-1x1',
    tabs: BASE_TABS,
    mediaSlots: [
      { key: 'photo1', label: 'Foto 01 — 35mm Slide Pembuka', hint: 'Muncul di kartu slide film 35mm dengan klip kertas', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo2', label: 'Foto 02 — Kaset Flip & Rating 10/10', hint: 'Momen terbaik dengan stempel 10/10 RATED', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo3', label: 'Foto 03 — Burst Kolase A', hint: 'Polaroid kiri saat burst cepat bertiga', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo4', label: 'Foto 04 — Burst Kolase B', hint: 'Polaroid kanan saat burst cepat bertiga', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo5', label: 'Foto 05 — Burst Kolase C', hint: 'Polaroid utama di akhir burst cepat', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo6', label: 'Foto 06 — Duet Selotip (Kiri)', hint: 'Dipasangkan dengan kata "ber" sebelum disatukan selotip', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo7', label: 'Foto 07 — Duet Selotip (Kanan)', hint: 'Dipasangkan dengan kata "temu" & disambung selotip kertas', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo8', label: 'Foto 08 — Penutup Vinyl & Kalender', hint: 'Polaroid penutup di samping kalender FULL WEEK', supportsCrop: true, defaultCrop: 'center' },
    ],
    textFields: [
      { key: 'watermarkTag', label: 'Tag Kreator / Watermark', placeholder: '@nishiro.studio', type: 'text', maxLength: 32, group: 'Identitas Kaset' },
    ],
    colorFields: [
      {
        key: 'accentColor',
        label: 'Warna Burgundy Kaset & Aksen',
        swatches: ['#8E1A2A', '#1E3A5F', '#2E5C3E', '#B45309', '#18191B'],
      },
      {
        key: 'paperBg',
        label: 'Warna Kertas Grid Vintage',
        swatches: ['#EFE7D6', '#F7F1E5', '#E8E2D5', '#FFFDF8'],
      },
    ],
    scenes: [
      { id: 'rc1', code: 'CH-01', label: 'Vinyl Sleeve', timeSec: 0.0, description: 'Piringan hitam keluar dari sleeve burgundy + VU meter & Walkman' },
      { id: 'rc2', code: 'CH-02', label: '35mm Slide', timeSec: 3.3, description: 'Lirik "Kok masih..." & kartu slide film 35mm dengan klip kertas' },
      { id: 'rc3', code: 'CH-03', label: 'Grid & 10/10', timeSec: 9.3, description: 'Kaset C-60 3D flip + stempel 10/10 RATED di atas kertas sobek' },
      { id: 'rc4', code: 'CH-04', label: 'Red Thread', timeSec: 16.0, description: 'Benang merah menyusuri kata kunci & garis bawah ganda' },
      { id: 'rc5', code: 'CH-05', label: 'Polaroid Burst', timeSec: 19.2, description: 'Tiga polaroid muncul beruntun mengikuti ketukan beat' },
      { id: 'rc6', code: 'CH-06', label: 'Tape "ber-temu"', timeSec: 23.5, description: 'Selotip kertas menyatukan dua foto menjadi "bertemu"' },
      { id: 'rc7', code: 'CH-07', label: 'Full Week Cal', timeSec: 26.0, description: 'Kalender 7 hari & stempel FULL WEEK dengan coretan hati' },
      { id: 'rc8', code: 'CH-08', label: 'Outro Vinyl', timeSec: 27.3, description: 'Penutup piringan hitam & kartu arsip @watermark' },
    ],
    renderPresets: [
      { id: '1080x1080', label: '1:1 Square HD', resolution: '1080 × 1080', fpsLabel: '60 FPS · High Bitrate', badge: 'REKOMENDASI' },
      { id: '1620x1620', label: '1:1 Master 1.5K', resolution: '1620 × 1620', fpsLabel: '60 FPS · Ultra Crisp', badge: 'PRO' },
      { id: 'draft540', label: 'Fast Draft 540×540', resolution: '540 × 540', fpsLabel: '60 FPS · Render Kilat', badge: 'HEMAT WAKTU' },
    ],
    defaults: {
      media: {
        photo1: '/samples/retro-cassette/tpl_01.jpg',
        photo2: '/samples/retro-cassette/tpl_02.jpg',
        photo3: '/samples/retro-cassette/tpl_03.jpg',
        photo4: '/samples/retro-cassette/tpl_04.jpg',
        photo5: '/samples/retro-cassette/tpl_05.jpg',
        photo6: '/samples/retro-cassette/tpl_06.jpg',
        photo7: '/samples/retro-cassette/tpl_07.jpg',
        photo8: '/samples/retro-cassette/tpl_08.jpg',
      },
      crops: {},
      stickerMasks: {},
      texts: {
        watermarkTag: '@nishiro.studio',
      },
      colors: {
        accentColor: '#8E1A2A',
        paperBg: '#EFE7D6',
      },
      audioUrl: '/samples/audio/kok-masih-rindu-30s.mp3',
      audioFileName: 'kok-masih-rindu-30s.mp3 (Bawaan)',
      audioStartSec: 0,
      renderPresetId: '1080x1080',
      selectedAspect: '1:1',
      stickerMode: 'rounded',
      stickerFraming: 'upper',
      calendarDay: 7,
    },
  },
};

export function getSchemaBySlug(slug: string): TemplateSchema | undefined {
  return TEMPLATE_SCHEMAS[slug];
}

export function getSchemaOrFallback(offer: TemplateOffer): TemplateSchema {
  if (TEMPLATE_SCHEMAS[offer.slug]) {
    return TEMPLATE_SCHEMAS[offer.slug];
  }
  return {
    slug: offer.slug,
    tabs: BASE_TABS,
    mediaSlots: [
      { key: 'photo1', label: 'Foto Utama 01', hint: 'Foto pembuka di awal video', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo2', label: 'Foto Kedua 02', hint: 'Foto transisi tengah video', supportsCrop: true, defaultCrop: 'center' },
      { key: 'photo3', label: 'Foto Penutup 03', hint: 'Foto frame terakhir', supportsCrop: true, defaultCrop: 'center' },
    ],
    textFields: [
      { key: 'songTitle', label: 'Judul Lagu / Subjudul', placeholder: offer.defaultAudioTitle, type: 'text', maxLength: 42, group: 'Teks Utama' },
      { key: 'watermarkTag', label: 'Tag Kreator / Watermark', placeholder: '@username', type: 'text', maxLength: 32, group: 'Teks Utama' },
    ],
    colorFields: [
      { key: 'accentColor', label: 'Warna Aksen', swatches: ['#FF4D00', '#6A9E5B', '#2E6BE6', '#18191B'] },
    ],
    scenes: [
      { id: 's1', code: 'CH-01', label: 'Opening Scene', timeSec: 0, description: 'Visual pembuka preset' },
      { id: 's2', code: 'CH-02', label: 'Mid Transition', timeSec: Math.round(offer.durationSec * 0.45), description: 'Transisi tengah video' },
      { id: 's3', code: 'CH-03', label: 'Ending Scene', timeSec: Math.round(offer.durationSec * 0.8), description: 'Frame penutup' },
    ],
    renderPresets: STANDARD_EXPORT_PRESETS,
    defaults: {
      media: {
        photo1: offer.posterImage || '/samples/teh-hijau/teh-hijau-1.jpg',
        photo2: '/samples/teh-hijau/teh-hijau-2.jpg',
        photo3: '/samples/teh-hijau/teh-hijau-3.jpg',
      },
      crops: {},
      stickerMasks: {},
      texts: {
        songTitle: offer.name,
        watermarkTag: '@nishiro.studio',
      },
      colors: {
        accentColor: '#FF4D00',
      },
      audioUrl: offer.defaultAudio || '/samples/audio/teh-hijau-20s.mp3',
      audioFileName: offer.defaultAudioTitle || 'Default Studio Track',
      audioStartSec: 0,
      renderPresetId: '1080p60',
      selectedAspect: offer.aspectRatio || '9:16',
      stickerMode: 'rounded',
      stickerFraming: 'upper',
      calendarDay: 1,
    },
  };
}
