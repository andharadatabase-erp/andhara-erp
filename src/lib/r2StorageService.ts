/**
 * Service untuk mengunggah file media (foto bukti fisik, nota belanja, mockup SPK)
 * langsung ke Cloudflare R2 Object Storage (Kapasitas Tak Terbatas).
 */

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID || 'c8195de53a00ec7b6bd1b54e77151eb6';
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID || '';
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY || '';
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || 'armey-erp-assets';
const R2_PUBLIC_DOMAIN = process.env.R2_PUBLIC_DOMAIN || '';

export function isR2Configured(): boolean {
  return Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME);
}

let s3ClientInstance: any = null;

async function getR2Client(): Promise<any> {
  if (!s3ClientInstance) {
    try {
      // Dynamic import agar webpack tidak crash jika package belum terpasang di VPS
      const { S3Client } = await import('@aws-sdk/client-s3');
      s3ClientInstance = new S3Client({
        region: 'auto',
        endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
        },
      });
    } catch (e) {
      console.warn('[R2 Storage Service] SDK @aws-sdk/client-s3 belum terpasang di runtime.');
      return null;
    }
  }
  return s3ClientInstance;
}

export interface R2UploadResult {
  success: boolean;
  url: string;
  key: string;
  error?: string;
}

/**
 * Unggah berkas buffer ke Cloudflare R2
 * @param buffer Berkas binary gambar/dokumen
 * @param key Path lokasi di dalam bucket (misal: "proofs/sewing_1795...jpg")
 * @param contentType MIME type (misal: "image/jpeg", "image/png", "image/webp")
 */
export async function uploadBufferToR2(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<R2UploadResult> {
  if (!isR2Configured()) {
    return {
      success: false,
      url: '',
      key: '',
      error: 'Konfigurasi Cloudflare R2 belum lengkap di environment variable.',
    };
  }

  try {
    const client = await getR2Client();
    if (!client) {
      return {
        success: false,
        url: '',
        key: '',
        error: 'S3 Client tidak tersedia.',
      };
    }

    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const command = new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    });

    await client.send(command);

    // Bentuk URL publik permanen
    let publicUrl = '';
    if (R2_PUBLIC_DOMAIN) {
      const cleanDomain = R2_PUBLIC_DOMAIN.replace(/\/+$/, '');
      publicUrl = `${cleanDomain}/${key}`;
    } else {
      // Fallback endpoint jika custom domain belum dihubungkan
      publicUrl = `https://${R2_BUCKET_NAME}.${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;
    }

    return {
      success: true,
      url: publicUrl,
      key,
    };
  } catch (err: any) {
    console.error('[R2 Storage Service] Gagal mengunggah ke Cloudflare R2:', err);
    return {
      success: false,
      url: '',
      key: '',
      error: err?.message || 'Gagal mengunggah berkas ke Cloudflare R2.',
    };
  }
}
