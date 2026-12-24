# RIC Website — NFC + QR Google Review

Static SPA untuk pengelolaan kartu RIC dan alur Google Review.

## Konfigurasi Supabase

Build membutuhkan environment variables berikut:

- `SUPABASE_URL`: `https://bkxkyozktajudqaspyxf.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY`: publishable key project tersebut atau legacy anon key. Jangan gunakan `service_role` atau secret key.

Build memvalidasi URL project dan menolak key yang bukan publishable/anon sebelum membuat `dist/js/config.js`. File konfigurasi hasil build berisi publishable key yang memang digunakan browser; jangan commit hasil build atau masukkan key ke source code.

Untuk menjalankan versi lokal:

```sh
SUPABASE_URL=https://bkxkyozktajudqaspyxf.supabase.co \
SUPABASE_PUBLISHABLE_KEY='<publishable-key>' \
node scripts/build.js
python3 -m http.server 8080 --directory dist
```

Buka `http://localhost:8080`.

## Deployment

GitHub Pages dan Vercel memakai static build yang sama:

- Atur `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY` sebagai environment variables di hosting yang aktif.
- Untuk GitHub Pages, atur keduanya di repository **Settings → Secrets and variables → Actions → Variables**, lalu ubah **Settings → Pages → Build and deployment → Source** ke **GitHub Actions**. Workflow `.github/workflows/deploy-pages.yml` membangun dan menerbitkan `dist`.
- Untuk Vercel, atur keduanya di **Project Settings → Environment Variables**. `vercel.json` menjalankan build dan menerbitkan `dist`.
- Setelah deploy, periksa request `/js/config.js` dan request `GET /rest/v1/cards` di browser Network panel. Pastikan host request adalah `bkxkyozktajudqaspyxf.supabase.co`, key yang dikirim adalah publishable/anon, dan tidak ada build/cache lama yang masih dilayani.

Jika pencarian mengembalikan array kosong, periksa filter `card_id`, project URL/key, paparan schema `public` dan tabel `cards` pada **Integrations → Data API**, serta RLS. Jangan menambah policy atau grant untuk mengatasi kegagalan tanpa persetujuan.

## Fitur

- Landing page RIC
- Pencarian dan aktivasi kartu berdasarkan Card ID
- Dashboard pengelolaan kartu dan PIN
- QR generation, Google Review URL, dan halaman bantuan
- Customer Service: anggariksa69@gmail.com
