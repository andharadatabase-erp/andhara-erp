import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { isR2Configured, uploadBufferToR2 } from '@/lib/r2StorageService';

// Pastikan batas request body Next.js mencakup gambar resolusi tinggi
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    { success: false, message: 'Metode GET tidak diizinkan pada endpoint upload.' },
    { status: 405 }
  );
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';

    // Folder tujuan di dalam folder public (fallback lokal jika R2 belum aktif)
    const publicDir = path.join(process.cwd(), 'public');
    const uploadsBaseDir = path.join(publicDir, 'uploads');

    if (!fs.existsSync(uploadsBaseDir)) {
      fs.mkdirSync(uploadsBaseDir, { recursive: true });
    }

    // 1. Handling Multipart FormData
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const folderParam = (formData.get('folder') as string) || 'proofs';
      const cleanFolder = folderParam.replace(/[^a-zA-Z0-9_-]/g, '') || 'proofs';

      if (!file) {
        return NextResponse.json({ success: false, message: 'File tidak ditemukan' }, { status: 400 });
      }

      // Tentukan ekstensi file asli & batasi hanya ke format media/dokumen yang aman
      const origName = file.name || 'image.png';
      const extMatch = origName.match(/\.([a-zA-Z0-9]+)$/);
      let ext = extMatch ? extMatch[1].toLowerCase() : 'png';
      if (file.type === 'image/png') ext = 'png';
      else if (file.type === 'image/jpeg' || file.type === 'image/jpg') ext = 'jpg';
      else if (file.type === 'image/webp') ext = 'webp';
      else if (file.type === 'application/pdf') ext = 'pdf';

      // Whitelist ekstensi aman: Cegah upload script berbahaya (.php, .js, .sh, .exe, dll)
      const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'svg', 'heic', 'mp4'];
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        return NextResponse.json({
          success: false,
          message: 'Tipe file tidak diizinkan. Hanya gambar (PNG, JPG, WEBP), video (MP4), dan dokumen (PDF) yang diperbolehkan.'
        }, { status: 400 });
      }

      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const cleanBaseName = path.basename(origName, path.extname(origName)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 90);
      const fileName = `${cleanFolder}_${timestamp}_${cleanBaseName}_${randomStr}.${ext}`;
      const r2Key = `${cleanFolder}/${fileName}`;
      const mimeType = file.type || `image/${ext}`;

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // JIKA CLOUDFLARE R2 TERHUBUNG: Simpan langsung ke Object Storage Tak Terbatas
      if (isR2Configured()) {
        const r2Res = await uploadBufferToR2(buffer, r2Key, mimeType);
        if (r2Res.success && r2Res.url) {
          return NextResponse.json({
            success: true,
            message: 'File berhasil diunggah ke Cloudflare R2 Storage (Cloud)',
            url: r2Res.url,
            fileName: origName,
            mimeType,
            size: buffer.length,
            storage: 'cloudflare-r2',
          });
        }
        console.warn('[Upload API] Fallback ke penyimpanan lokal karena R2 gagal:', r2Res.error);
      }

      // FALLBACK PENYIMPANAN LOKAL VPS
      const targetDir = path.join(uploadsBaseDir, cleanFolder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const filePath = path.join(targetDir, fileName);
      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/${cleanFolder}/${fileName}`;

      return NextResponse.json({
        success: true,
        message: 'File berhasil diunggah secara permanen ke server storage lokal',
        url: publicUrl,
        fileName: origName,
        mimeType,
        size: buffer.length,
        storage: 'local-vps',
      });
    }

    // 2. Handling JSON Base64 Payload
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const dataUrl = body.dataUrl || body.image;
      const folderParam = body.folder || 'proofs';
      const cleanFolder = String(folderParam).replace(/[^a-zA-Z0-9_-]/g, '') || 'proofs';
      const originalFileName = body.fileName || 'upload.png';

      if (!dataUrl || typeof dataUrl !== 'string') {
        return NextResponse.json({ success: false, message: 'Data URL tidak valid' }, { status: 400 });
      }

      // Deteksi MIME type dan ekstensi dari data URL
      let ext = 'jpg';
      let mimeType = 'image/jpeg';
      let base64Data = dataUrl;

      const matches = dataUrl.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        mimeType = matches[1];
        base64Data = matches[2];
        if (mimeType.includes('png')) ext = 'png';
        else if (mimeType.includes('webp')) ext = 'webp';
        else if (mimeType.includes('jpeg') || mimeType.includes('jpg')) ext = 'jpg';
        else if (mimeType.includes('pdf')) ext = 'pdf';
      }

      const buffer = Buffer.from(base64Data, 'base64');
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const cleanBaseName = path.basename(originalFileName, path.extname(originalFileName)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 90);
      const fileName = `${cleanFolder}_${timestamp}_${cleanBaseName}_${randomStr}.${ext}`;
      const r2Key = `${cleanFolder}/${fileName}`;

      // JIKA CLOUDFLARE R2 TERHUBUNG: Simpan langsung ke Object Storage Tak Terbatas
      if (isR2Configured()) {
        const r2Res = await uploadBufferToR2(buffer, r2Key, mimeType);
        if (r2Res.success && r2Res.url) {
          return NextResponse.json({
            success: true,
            message: 'File berhasil disimpan di Cloudflare R2 Media Storage (Cloud)',
            url: r2Res.url,
            fileName: originalFileName,
            mimeType,
            size: buffer.length,
            storage: 'cloudflare-r2',
          });
        }
        console.warn('[Upload API] Fallback ke penyimpanan lokal karena R2 gagal:', r2Res.error);
      }

      // FALLBACK PENYIMPANAN LOKAL VPS
      const targetDir = path.join(uploadsBaseDir, cleanFolder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const filePath = path.join(targetDir, fileName);
      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/${cleanFolder}/${fileName}`;

      return NextResponse.json({
        success: true,
        message: 'File berhasil disimpan secara permanen di media server lokal',
        url: publicUrl,
        fileName: originalFileName,
        mimeType,
        size: buffer.length,
        storage: 'local-vps',
      });
    }

    return NextResponse.json({ success: false, message: 'Content-Type tidak didukung' }, { status: 400 });
  } catch (error: any) {
    console.error('[API /api/upload] Gagal upload file:', error);
    return NextResponse.json({ success: false, message: error.message || 'Gagal menyimpan file' }, { status: 500 });
  }
}
