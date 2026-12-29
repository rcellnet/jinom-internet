# JINOM INTERNET — GitHub source + Google Apps Script

Repository ini menyimpan source website. Website dijalankan oleh Google Apps Script Web App; Google Sheets menjadi database.

## File
- `Code.gs`: backend Apps Script, diarahkan ke spreadsheet JINOM baru.
- `Index.html`: halaman publik.
- `Admin.html`: halaman admin sederhana.
- `Account.html`: placeholder portal pelanggan.
- `appsscript.json`: manifest Apps Script.

## Database
Spreadsheet ID sudah diatur pada `Code.gs`:
`12N_AOms0_FcwnZuG-qZFeB8YxyDyH-Ytx8mgqgmPUzk`

Tab yang dipakai: `PELANGGAN`, `PAKET`, `PEMBAYARAN`, `AREA_COVERAGE`, `TIKET`, `PENGATURAN`, `ADMIN_LOG`.

## Instalasi Apps Script
1. Buka https://script.google.com/ lalu buat project baru bernama `JINOM INTERNET`.
2. Tambahkan file `Code.gs`, `Index.html`, `Admin.html`, `Account.html`, lalu salin isi file dari repository.
3. Pastikan `Code.gs` menggunakan ID spreadsheet JINOM yang benar.
4. Isi `ADMIN_EMAILS` dengan email Google admin Anda. Jangan masukkan password.
5. Jalankan `setupJINOM()` satu kali. Fungsi ini memeriksa tab dan header; tidak menghapus data.
6. Deploy > New deployment > Web app. Pilih Execute as: Me. Atur akses sesuai kebutuhan, lalu deploy.
7. Uji halaman publik dan admin. Jika email admin tidak terbaca pada jenis deployment Anda, jangan membuka akses admin untuk publik; perlu mekanisme login admin khusus sebelum produksi.

## GitHub
Unggah file-file repository ini ke `https://github.com/rcellnet/jinom-internet`.
Di GitHub: Add file > Upload files > pilih semua file > Commit changes.

## Penting
- Isi data paket yang benar pada tab `PAKET` sebelum halaman publik menampilkan pilihan paket.
- Isi cakupan resmi pada `AREA_COVERAGE`; status harus `Tersedia` agar muncul pada pemeriksaan.
- Jangan simpan dokumen identitas atau bukti transfer sebagai URL publik.
- Batasi akses spreadsheet. Data pelanggan dan pembayaran bersifat sensitif.
- Kode ini adalah starter backend; autentikasi admin, upload bukti, payment gateway, dan integrasi perangkat jaringan perlu pengembangan serta pengujian sebelum produksi.
