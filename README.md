# EugineBill Lite — Hotspot Manager

Aplikasi manajemen hotspot ringan untuk **MikroTik RouterOS v6 & v7**, terinspirasi dari alur kerja Mikhmon namun dibangun dengan arsitektur modern (**Next.js + TypeScript + Prisma + SQLite**) dan database persisten.

---

## Fitur Utama
- **Multi-Router (ROS v6 & v7):** Kelola satu atau banyak router MikroTik melalui VPN atau IP lokal.
- **Generate & Print Voucher:** Buat voucher massal dengan prefix, panjang kode, mode (`Username = Password` atau acak), dan cetak langsung.
- **Active Users & Kick:** Pantau pengguna yang sedang online dan putus koneksi jika diperlukan.
- **Laporan Penjualan Persisten:** Histori transaksi tersimpan di database SQLite/VPS, aman meskipun router MikroTik di-reset.
- **Multi-Domain Ready:** Mudah dijalankan berdampingan dengan **EugineBill** utama di 1 VPS yang sama (menggunakan subdomain atau domain terpisah).

---

## Quick Start (Local Development)

```bash
git clone https://github.com/Ak3ww/euginebill-hotspot.git
cd euginebill-hotspot
npm install
npx prisma db push
npx prisma generate
npm run dev
```
Buka `http://localhost:3000` di browser.

---

## Easy Deploy ke VPS (Ubuntu / Debian)

Jalankan installer otomatis:
```bash
chmod +x install.sh
./install.sh
```
Secara default aplikasi berjalan di port `3001` via **PM2** (`ecosystem.config.js`) agar tidak bentrok dengan EugineBill utama (port `3000`).

### Setup 2 Domain / Subdomain di 1 VPS
Gunakan salah satu contoh konfigurasi reverse proxy yang sudah disediakan:
- **Nginx:** Lihat `nginx.conf.example`
- **Caddy (SSL Otomatis):** Lihat `Caddyfile.example`

---

## Auto-Update README dari CHANGELOG
Untuk menyinkronkan bagian Changelog di README dengan `CHANGELOG.md`:
```bash
node scripts/sync-readme.mjs
```

<!-- CHANGELOG_START -->
## [1.0.0] - 2026-12-18
### Added
- **MikroTik Adapter Layer (`node-routeros`):** Mendukung RouterOS v6 dan v7 via API port `8728`/`8729`.
- **Database SQLite + Prisma ORM:** Penyimpanan persisten untuk daftar Router, `VoucherBatch`, dan `Transaction` (laporan penjualan tidak hilang meski router di-reset).
- **Dashboard & Monitoring:** Info CPU, RAM, Uptime router, jumlah user aktif, dan ringkasan penjualan harian/bulanan.
- **Generate & Print Voucher:** Pembuatan voucher massal (mode `SAME` atau `RANDOM`) dengan template siap cetak (Thermal/A4).
- **Active Users & Hotspot Users:** Pantau user online, kick user aktif, dan hapus user hotspot.
- **Easy Deploy:** Installer `install.sh`, konfigurasi PM2 (`ecosystem.config.js`), serta contoh reverse proxy `nginx.conf.example` & `Caddyfile.example` untuk multi-domain di 1 VPS.
<!-- CHANGELOG_END -->
