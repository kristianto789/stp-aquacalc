# AGENTS.md — Aturan Main Repo

## 1. Identitas Project
- **Nama:** STP AquaCalc — Field Aquaculture Calculator
- **Folder:** kalkulator
- **Tipe:** Chrome Extension (Manifest V3)
- **Versi Saat Ini:** n/a
- **Tech Stack:** Vanilla JS + HTML/CSS (Chrome Extension MV3)

## 2. Perintah Verifikasi Wajib
- **Cek / Build:** `Cek manual di chrome://extensions (tanpa error merah)`
- **Status Git:** Pastikan `git status` bersih setelah tugas selesai.

## 3. Larangan Keras (Jangan Dilanggar Tanpa Izin Eksplisit)
- Jangan menambahkan *dependency* atau *library* eksternal baru.
- Jangan mengubah file konfigurasi sensitif (`.env*`, `manifest.json`, skema DB) tanpa konfirmasi.
- Jangan melakukan *refactoring* besar di luar ruang lingkup tugas yang diminta.
- Jangan menulis *hardcoded secret*, API key, atau data personal/korporat ke dalam kode atau dokumentasi.

## 4. Gaya Kode & Standar
- Ikuti pola penamaan dan struktur yang sudah ada di repo.
- Untuk perubahan kecil/bugfix, ubah seminimal mungkin (*minimal diff*).
- Semua file teks wajib UTF-8 tanpa BOM.

## 5. Protokol Serah Terima (Multi-LLM)
- **Awal sesi:** Baca `AGENTS.md`, `HANDOVER.md`, dan jalankan `git log -n 5 --oneline` (jika sudah ada Git).
- **Akhir sesi:** Perbarui `HANDOVER.md` dengan ringkasan perubahan terakhir, bug terbuka, dan langkah berikutnya.