# Soft Learning

Upload PDF materi belajar → otomatis jadi ringkasan, catatan, flashcard, dan kuis.
Dibuat untuk pemakaian pribadi. React + TypeScript + Vite + Tailwind, di-hosting di Vercel.

## Menjalankan secara lokal

```bash
npm install
cp .env.local.example .env.local   # isi GEMINI_API_KEY
npx vercel dev                     # menjalankan frontend + serverless function bersamaan
```

Kalau cuma mau menjalankan frontend tanpa serverless function (`/api/generate` tidak akan berfungsi):

```bash
npm run dev
```

## Deploy ke Vercel

1. Push project ini ke repo GitHub.
2. Import repo di [vercel.com/new](https://vercel.com/new).
3. Di Project Settings → Environment Variables, tambahkan `GEMINI_API_KEY`.
4. (Opsional, disarankan) Tambahkan juga `OPENROUTER_API_KEY` sebagai cadangan — dipakai otomatis kalau Gemini gagal atau kena rate limit.
5. Deploy.

- API key Gemini gratis: [Google AI Studio](https://aistudio.google.com/apikey)
- API key OpenRouter gratis: [openrouter.ai/keys](https://openrouter.ai/keys)

`api/generate.ts` mencoba Gemini dulu; kalau gagal (network error, rate limit, dsb) dan `OPENROUTER_API_KEY` tersedia, otomatis lanjut coba OpenRouter tanpa perlu tindakan apa pun dari kamu.

## Checklist sebelum launch

Belum boleh dianggap selesai sebelum semua ini dicek:

- [ ] Domain kustom sudah terhubung
- [ ] Favicon asli sudah menggantikan `public/favicon.svg` (saat ini masih placeholder huruf "S")
- [ ] Label "Made with AI" (kalau ada dari platform) sudah dihapus
- [ ] Halaman kebijakan privasi ditambahkan
- [ ] Halaman syarat & ketentuan ditambahkan
- [ ] Dicoba end-to-end: upload PDF asli → cek flashcard/kuis/notes/summary tidak ada yang error atau kosong

## Batasan desain yang wajib dijaga

- Tidak ada gradien ungu, tombol kapsul (rounded-full), ikon emoji, em-dash
- Tidak ada ulasan palsu, metrik palsu, atau penghitung pengguna palsu
- Tidak ada animasi kursor atau animasi gulir yang berlebihan
- Tidak ada foto/teks AI generik berkualitas rendah

## Struktur proyek

```
api/generate.ts         serverless function, panggil Gemini API (key aman di server)
src/types/               tipe TypeScript
src/schemas/              validasi Zod untuk output AI
src/lib/pdfExtract.ts    ekstraksi teks PDF di browser (pdf.js)
src/lib/storage.ts       baca/tulis localStorage
src/lib/api.ts           panggil /api/generate dari client
src/components/          UI: Sidebar, Upload, Summary, Notes, Flashcard, Quiz
```
