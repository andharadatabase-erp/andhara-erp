const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SOURCE_IMAGE = 'C:/Users/INTEL INSIDE/.gemini/antigravity/brain/1376238e-3e0f-40cd-946e-3c69b74a233d/.user_uploaded/media_1793679321902_7ac19dd4.jpg';
const ERP_PUBLIC = 'C:/Users/INTEL INSIDE/.gemini/antigravity/scratch/andhara-konveksi-erp/public';
const WEBSITE_DIR = 'C:/Users/INTEL INSIDE/.gemini/antigravity/scratch/andhara-website';
const WEBSITE_IMAGES = path.join(WEBSITE_DIR, 'images');

async function processLogos() {
  console.log('[Logo Processor] Membaca logo resmi CV. Andhara...');
  if (!fs.existsSync(SOURCE_IMAGE)) {
    throw new Error('Source image not found: ' + SOURCE_IMAGE);
  }

  // 1. Simpan versi resolusi tinggi PNG & JPG
  await sharp(SOURCE_IMAGE)
    .png()
    .toFile(path.join(ERP_PUBLIC, 'andhara-logo.png'));

  await sharp(SOURCE_IMAGE)
    .jpeg({ quality: 95 })
    .toFile(path.join(ERP_PUBLIC, 'andhara-logo.jpg'));

  console.log('✅ andhara-logo.png & andhara-logo.jpg berhasil dibuat');

  // 2. Timpa semua varian logo lama di public ERP agar seluruh komponen otomatis berubah
  const targets = [
    'armey-logo-purple-squircle.png',
    'armey-official-emblem-transparent.png',
    'armey-official-emblem.png',
    'armey-logo.png',
    'armey-logo-black.png',
    'armey-logo-blue.png',
    'armey-logo-purple.png',
    'armey-logo-white.png',
    'armey-logo-theme.png',
    'armey-app-icon.png',
    'favicon.png',
  ];

  for (const t of targets) {
    const dest = path.join(ERP_PUBLIC, t);
    await sharp(SOURCE_IMAGE)
      .png()
      .toFile(dest);
    console.log(`✅ Updated ERP public: ${t}`);
  }

  // Khusus PWA icons (192, 512, apple-touch)
  await sharp(SOURCE_IMAGE).resize(192, 192).png().toFile(path.join(ERP_PUBLIC, 'icon-192.png'));
  await sharp(SOURCE_IMAGE).resize(192, 192).png().toFile(path.join(ERP_PUBLIC, 'icon-192-maskable.png'));
  await sharp(SOURCE_IMAGE).resize(192, 192).png().toFile(path.join(ERP_PUBLIC, 'icon-192-transparent.png'));
  await sharp(SOURCE_IMAGE).resize(512, 512).png().toFile(path.join(ERP_PUBLIC, 'icon-512.png'));
  await sharp(SOURCE_IMAGE).resize(512, 512).png().toFile(path.join(ERP_PUBLIC, 'icon-512-maskable.png'));
  await sharp(SOURCE_IMAGE).resize(180, 180).png().toFile(path.join(ERP_PUBLIC, 'apple-touch-icon.png'));

  console.log('✅ PWA Icons updated');

  // 3. Update Website Logo
  if (fs.existsSync(WEBSITE_IMAGES)) {
    await sharp(SOURCE_IMAGE).png().toFile(path.join(WEBSITE_IMAGES, 'armey-favicon-192.png'));
    await sharp(SOURCE_IMAGE).resize(64, 64).png().toFile(path.join(WEBSITE_IMAGES, 'armey-favicon-64.png'));
    await sharp(SOURCE_IMAGE).resize(32, 32).png().toFile(path.join(WEBSITE_IMAGES, 'armey-favicon-32.png'));
    await sharp(SOURCE_IMAGE).png().toFile(path.join(WEBSITE_IMAGES, 'andhara-logo.png'));
    await sharp(SOURCE_IMAGE).resize(64, 64).png().toFile(path.join(WEBSITE_DIR, 'favicon.png'));
    console.log('✅ Website logo & favicons updated');
  }

  console.log('🎉 SEMUA LOGO BERHASIL DIGANTI KE LOGO CV. ANDHARA!');
}

processLogos().catch(console.error);
