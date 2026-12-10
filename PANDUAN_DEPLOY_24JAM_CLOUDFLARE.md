# PANDUAN DEPLOY ARMEY CUSTOM ERP (24 JAM NONSTOP + DOMAIN SENDIRI + CLOUDFLARE)

Panduan ini menjelaskan bagaimana cara memasang sistem **ARMEY CUSTOM ERP** agar:
1. **Bisa diakses 24 Jam Nonstop 365 Hari**, tanpa bergantung pada laptop Anda yang menyala, tanpa Google Antigravity, dan tanpa takut mati jika GitHub gangguan.
2. **Menggunakan Domain Perusahaan Sendiri** (misal: `https://app.armeycustom.com` atau `https://armeycustom.com`).
3. **Terlindungi Cloudflare Global Network** (SSL HTTPS Gratis, Kecepatan CDN Indonesia, dan Perlindungan DDoS Otomatis).

---

## 1. Memahami Cara Kerja Arsitektur 24 Jam

Saat ini, aplikasi berjalan di **laptop lokal** dan menggunakan *Quick Tunnel sementara*.
Jika laptop dimatikan, WiFi laptop putus, atau jendela Antigravity ditutup, aplikasi otomatis berhenti.

Untuk membuatnya **Mandiri 24 Jam**, alurnya adalah:

```
[ Tim / Karyawan di HP / Laptop ]
                 │
                 ▼ (Buka app.armeycustom.com)
     [ CLOUDFLARE NETWORK ] (DNS + SSL HTTPS Gratis + Anti-DDoS)
                 │ (Terowongan Cloudflare Tunnel Terenkripsi)
                 ▼
[ CLOUD SERVER MANDIRI 24 JAM ] (VPS / Server Hosting Datacenter)
   └── Node.js / Docker (ARMEY ERP + Database .data lokal aman)
```

Dengan sistem ini:
* Laptop Anda bebas dimatikan kapan saja.
* Antigravity dan GitHub bebas ditutup/tidak aktif.
* Data tetap tersimpan rapi dan aman di server cloud Anda.

---

## 2. Persiapan yang Dibutuhkan

1. **Domain Sendiri**:
   * Beli domain di penyedia mana saja (misal: Niagahoster, Domainesia, Namecheap, Rumahweb, atau langsung di Cloudflare Registrar).
   * Contoh nama domain: `armeycustom.com` (biaya sekitar Rp 130.000 - Rp 160.000 / tahun).
2. **Akun Cloudflare (Gratis)**:
   * Daftar akun di [cloudflare.com](https://dash.cloudflare.com/sign-up).
   * Arahkan Nameserver domain Anda ke Cloudflare (Cloudflare akan memberikan 2 alamat Nameserver gratis).
3. **Cloud Server 24 Jam (VPS)**:
   * Sewa VPS Linux Ubuntu murah di penyedia lokal Indonesia atau global:
     * **IDCloudHost** (Cloud VPS Rp 50.000/bln)
     * **Biznet Gio** (NEO Lite Rp 50.000 - 80.000/bln)
     * **Niagahoster / Hostinger VPS**
     * **DigitalOcean / Contabo** (Mulai $4 - $6/bln)
   * Spesifikasi minimum: **1 vCPU, RAM 1 GB atau 2 GB, Storage SSD 20 GB**.

---

## 3. Langkah Demi Langkah Deploy ke Cloud Server & Cloudflare

### Langkah A: Persiapan Cloudflare Zero Trust (Permanen & Gratis)
1. Buka dashboard Cloudflare: [dash.cloudflare.com](https://dash.cloudflare.com/).
2. Masuk ke menu **Zero Trust** (di bilah kiri) -> Pilih paket **Free**.
3. Klik **Networks** -> **Tunnels** -> **Create a Tunnel**.
4. Pilih **Cloudflared** -> Beri nama tunnel, misal: `armey-production`.
5. Cloudflare akan menampilkan pilihan sistem operasi. Pilih **Docker** atau **Linux (64-bit)**.
6. Anda akan melihat **KODE TOKEN TUNNEL** (berisi deretan huruf dan angka panjang). Simpan token ini.
7. Di tab **Public Hostname**:
   * Subdomain: ketik `app` (atau biarkan kosong jika ingin domain utama).
   * Domain: pilih domain Anda, misal: `armeycustom.com`.
   * Type: pilih **HTTP**.
   * URL: ketik `localhost:3000` (atau `armey-erp:3000` jika menggunakan Docker Compose).
8. Klik **Save Tunnel**.

---

### Langkah B: Masuk ke Cloud Server VPS Anda
Buka Terminal / PowerShell di komputer Anda, lalu remote VPS menggunakan SSH:
```bash
ssh root@IP_SERVER_ANDA
```

---

### Langkah C: Menjalankan Aplikasi di Server (Metode 1: Menggunakan Docker - Sangat Praktis)

1. **Install Docker di VPS (Cukup jalankan 1 perintah ini di server):**
```bash
curl -fsSL https://get.docker.com -o get-docker.sh && sh get-docker.sh
```

2. **Salin Folder Project ARMEY ERP ke Server:**
Anda bisa upload file project Anda atau clone dari repositori Anda ke folder `/opt/armey-erp`:
```bash
mkdir -p /opt/armey-erp
cd /opt/armey-erp
```

3. **Buat file `.env` di server untuk token Cloudflare:**
```bash
nano .env
```
Isi dengan token tunnel yang Anda dapatkan di Langkah A:
```env
CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoiYmNm...KODE_TOKEN_ANDA...
```
*(Tekan `Ctrl + O` lalu `Enter` untuk menyimpan, dan `Ctrl + X` untuk keluar)*.

4. **Jalankan Docker Compose:**
Di dalam folder project yang sudah memiliki file `Dockerfile` dan `docker-compose.yml`, aktifkan container:
```bash
docker compose up -d --build
```

Aplikasi dan Cloudflare Tunnel akan otomatis menyala di latar belakang.

---

### Langkah D: Menjalankan Aplikasi di Server (Metode 2: Menggunakan PM2 Node.js Tanpa Docker)

Jika Anda lebih suka menjalankan Node.js langsung:
1. **Install Node.js 20 & PM2 di VPS:**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
npm install -g pm2
```

2. **Install Cloudflared Service Permanen di VPS:**
Jalankan perintah instalasi layanan yang diberikan oleh dashboard Cloudflare di Langkah A:
```bash
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
dpkg -i cloudflared.deb
cloudflared service install TOKEN_ANDA_DARI_CLOUDFLARE
```

3. **Jalankan ARMEY ERP dengan PM2:**
```bash
cd /opt/armey-erp
npm install
npm run build
pm2 start npm --name "armey-erp" -- start
pm2 save
pm2 startup
```

---

## 4. Hasil & Verifikasi

1. Buka browser di HP atau Laptop:
   👉 **`https://app.armeycustom.com`**
2. Status yang Anda dapatkan:
   * 🟢 **Aktif 24 Jam Nonstop 365 Hari**.
   * 🟢 **Bebas dari Ketergantungan**: Laptop Anda bisa dimatikan, WiFi rumah bisa mati, Antigravity atau GitHub tidak mempengaruhi server.
   * 🟢 **Gembok Hijau SSL HTTPS**: Diterbitkan otomatis oleh Cloudflare.
   * 🟢 **Data Tersimpan Permanen**: Seluruh data tersimpan di folder `.data` di server cloud dan terlindungi sistem auto-backup 30 menitan.
   * 🟢 **PWA Siap Pakai**: Seluruh tim dapat langsung klik *"Add to Home Screen"* di HP masing-masing menggunakan domain resmi perusahaan Anda.
