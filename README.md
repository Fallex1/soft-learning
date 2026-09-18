# Soft Learning

Upload PDF materi belajar → otomatis jadi ringkasan, catatan, flashcard, dan kuis.
Dibuat untuk pemakaian pribadi. React + TypeScript + Vite + Tailwind, di-hosting di Vercel.

## Menjalankan secara lokal

```bash
npm install
cp .env.local.example .env.local   # isi GEMINI_API_KEY_1 (dan opsional GEMINI_API_KEY_2, OPENROUTER_API_KEY)
npx vercel dev                     # menjalankan frontend + serverless function bersamaan
```

Kalau cuma mau menjalankan frontend tanpa serverless function (`/api/generate` tidak akan berfungsi):

```bash
npm run dev
```

## Deploy ke Vercel

1. Push project ini ke repo GitHub.
2. Import repo di [vercel.com/new](https://vercel.com/new).
3. Di Project Settings → Environments, tambahkan `GEMINI_API_KEY_1`. Kalau punya akun Google kedua, tambahkan juga `GEMINI_API_KEY_2` — dua-duanya dicoba bergantian sebelum menyerah.
4. (Opsional, disarankan) Tambahkan `OPENROUTER_API_KEY` sebagai cadangan terakhir kalau kedua key Gemini gagal/limit.
5. Deploy.

- API key Gemini gratis: [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (bisa dibuat dari 2 akun Google berbeda)
- API key OpenRouter gratis: [openrouter.ai/keys](https://openrouter.ai/keys)

Urutan yang dicoba `api/generate.ts`: **Gemini key 1 → Gemini key 2 → OpenRouter** (yang sendiri mencoba sampai 3 model gratis sekaligus). Begitu salah satu berhasil, langsung dipakai — tidak perlu tindakan apa pun dari kamu kalau salah satu kena limit.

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
