# Radioactive Waste Density Calculator

Aplikasi web profesional untuk menghitung densitas aktivitas limbah radioaktif.

## Fitur
- 🔐 Login & Register (password di-hash SHA-256)
- 💾 Penyimpanan persisten (polyfill `window.storage` → localStorage)
- 🧮 Kalkulator multi-isotop dengan peluruhan (A₀, A(t), A setelah 10 T½)
- 📊 Riwayat pribadi & data bersama
- 📥 Export ke CSV
- 🎨 UI modern (Tailwind CSS + Radix UI + komponen ringan)

## Jalankan
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Deploy
- **Vercel**: import repo → otomatis build (`vite`)
- **Netlify**: Build command `npm run build`, Publish dir `dist`


## GitHub & Vercel Deployment Guide

### GitHub
```bash
# Inisialisasi repo lokal (opsional jika langsung upload ZIP ke GitHub)
git init
git add .
git commit -m "feat: radioactive waste calculator ready for deploy"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
```

### Vercel
1. Masuk ke vercel.com, **Add New Project** → Import dari GitHub `<USERNAME>/<REPO>`
2. **Framework Preset**: Vite
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. (Opsional) Tambah ENV jika perlu; project ini tidak memerlukan ENV
6. Deploy

Atau via CLI:
```bash
npm i -g vercel
vercel login
vercel
# untuk production:
vercel --prod
```
