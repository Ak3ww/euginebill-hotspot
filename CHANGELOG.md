# Changelog

All notable changes to **EugineBill Lite (Hotspot Manager)** will be documented in this file.

## [1.0.0] - 2026-12-18
### Added
- **MikroTik Adapter Layer (`node-routeros`):** Mendukung RouterOS v6 dan v7 via API port `8728`/`8729`.
- **Database SQLite + Prisma ORM:** Penyimpanan persisten untuk daftar Router, `VoucherBatch`, dan `Transaction` (laporan penjualan tidak hilang meski router di-reset).
- **Dashboard & Monitoring:** Info CPU, RAM, Uptime router, jumlah user aktif, dan ringkasan penjualan harian/bulanan.
- **Generate & Print Voucher:** Pembuatan voucher massal (mode `SAME` atau `RANDOM`) dengan template siap cetak (Thermal/A4).
- **Active Users & Hotspot Users:** Pantau user online, kick user aktif, dan hapus user hotspot.
- **Easy Deploy:** Installer `install.sh`, konfigurasi PM2 (`ecosystem.config.js`), serta contoh reverse proxy `nginx.conf.example` & `Caddyfile.example` untuk multi-domain di 1 VPS.
