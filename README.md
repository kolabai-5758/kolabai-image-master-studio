# KOLABAI — Image Master Studio (Foundation 1.0)

Starter project mobile-first untuk dashboard pembuatan dan pengeditan gambar dengan Gemini.

## Isi paket
- Dashboard responsif untuk ponsel dan desktop
- Mode Text to Image dan Image to Image
- Upload referensi PNG/JPG/WEBP (maks. 8 MB)
- Prompt Builder dasar, gaya visual, rasio, dan preferensi kualitas
- Backend Node.js/Express
- Gemini API melalui SDK resmi `@google/genai`
- API key hanya dibaca dari environment backend

## Persyaratan
- Node.js 22 atau lebih baru
- Gemini API key dari Google AI Studio
- Koneksi internet saat memasang paket dan menjalankan Gemini

## Menjalankan di komputer/server
1. Ekstrak ZIP.
2. Salin `.env.example` menjadi `.env`.
3. Isi `GEMINI_API_KEY` di `.env`. Jangan bagikan file ini.
4. Buka terminal di folder proyek, jalankan:
   ```bash
   npm install
   npm start
   ```
5. Buka `http://localhost:3000`.

Untuk deployment cloud, unggah folder proyek ke layanan hosting Node.js yang mendukung environment variables. Masukkan `GEMINI_API_KEY` melalui menu Secrets/Environment Variables di dashboard hosting, bukan ke file frontend.

## Konfigurasi model
Secara default proyek menggunakan `gemini-2.5-flash-image`. Model yang tersedia dapat berubah menurut akun, wilayah, dan status API. Jika model ini tidak tersedia di project Anda, ganti `GEMINI_IMAGE_MODEL` pada environment server ke model image Gemini yang aktif dan didukung akun Anda.

## Catatan tahap Foundation
- Gallery persisten, login, database, multi-turn editing, inpainting, outpainting, background removal, dan upscaling belum diimplementasikan.
- Rasio dan preferensi kualitas saat ini dimasukkan sebagai instruksi prompt; hasil akhir dan dukungan rasio tetap mengikuti kemampuan model.
- Jangan menaruh API key di `public/`, HTML, JavaScript browser, atau membagikannya lewat chat.
- Tambahkan autentikasi, kebijakan privasi, batas biaya, logging aman, dan penyimpanan objek sebelum membuka aplikasi ke publik.

## Dokumentasi resmi
- Google Gen AI JavaScript SDK: https://googleapis.github.io/js-genai/
- Gemini image generation: https://ai.google.dev/gemini-api/docs/image-generation
