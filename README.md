# GlyphForge — Real-Time Windows ASCII & Bitmap Art Studio

> Studio desktop Windows bergaya **Retro-Gothic Cream & Crimson** untuk mengubah gambar apapun menjadi karya **ASCII & Bitmap Art secara real-time di 60 FPS**, terinspirasi dari *Script Slayer (Studio AAA)*.

---

## Cara Install di Windows (Tanpa CMD / Terminal)

Siapa pun dapat meng-install dan langsung menjalankan **GlyphForge** seperti aplikasi Windows biasa:

1. Buka halaman **[Releases](../../releases/latest)** di repository GitHub ini.
2. Pilih salah satu file `.exe` sesuai kebutuhan:
   - **`GlyphForge-Setup-1.0.0.exe` *(Rekomendasi — Installer Standar Windows)***
     Klik dua kali → pilih folder tujuan → klik **Install**. Otomatis membuat shortcut di **Desktop**, **Start Menu**, dan bisa di-uninstall normal lewat *Windows Settings → Installed Apps*.
   - **`GlyphForge-Portable-1.0.0.exe` *(Portable — Tanpa Install)***
     Langsung klik dua kali dan aplikasi langsung terbuka tanpa proses instalasi.
3. *(Opsional)* Jika Windows SmartScreen menampilkan pesan *"Windows protected your PC"* karena rilis open-source belum ditandatangani sertifikat EV berbayar, klik **More info → Run anyway**.

---

## Fitur Utama

- **Instant-On Studio**: Dilengkapi 3 karya prosedural bawaan (*Crowned Skull*, *Cyber Hooded*, *Dark Knight*) sehingga langsung dapat dieksplorasi saat dibuka.
- **Engine 5-Tahap 60 FPS**:
  - **Pre-Rasterized Offscreen Glyph Atlas + Dirty-Stage Caching** untuk rendering real-time super mulus hingga `Depth 64` (`200 cols`).
  - **9 Filter Post-Processing Real-Time**: Brightness, Contrast, Saturation, Vibrance, Highlights, Shadows, Edge-Safe Blur, 3×3 Laplacian Sharpen, dan Deterministic Seeded Noise.
  - **Inject Characters**: Sisipkan teks/watermark custom secara dinamis ke area terang gambar.
  - **Phosphor Glow**: Efek cahaya retro lembut pada karakter ASCII.
- **Manajemen Palet Warna Lengkap**: 14 palet terkurasi, color picker & hex editor, kunci warna (*Lock*), *Color Depth*, pilihan mode *Luminance* vs *Nearest RGB*, serta Import/Export `.json`.
- **Viewport Interaktif**: Cursor-centered zoom (`5%–800%`), pan (`Drag` / `Space+Drag`), Drag-and-Drop gambar (`.png`, `.jpg`, `.jpeg`, `.webp`, `.bmp`), **Split Compare (Original vs ASCII)**, dan **Undo/Redo 50 langkah**.
- **Export Lossless & Native Clipboard**: Export High-Res **PNG** (mendukung transparent background), **TXT** raw ASCII, **SVG Vector**, serta salin langsung ke Clipboard Windows (`Ctrl+C`).

---

## Pintasan Keyboard (Shortcuts)

| Shortcut | Aksi |
| :--- | :--- |
| `Ctrl + O` | Buka gambar dari komputer |
| `Ctrl + S` | Export High-Res PNG |
| `Ctrl + Shift + E` | Export Raw ASCII (`.txt`) |
| `Ctrl + C` | Copy PNG ke Clipboard Windows |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `F` / `Ctrl + 0` | Fit artwork ke layar |
| `1` / `Ctrl + 1` | Zoom 100% |
| `+` / `-` / Scroll Wheel | Zoom In / Zoom Out |
| `Space + Drag` | Geser (Pan) kanvas |
| `\` | Toggle Split Compare (Original vs ASCII) |
| `R` | Acak Preset |

---

## Pengembangan & Build Manual (Untuk Developer)

Persyaratan: **Node.js 20+** di Windows.

```powershell
# 1. Install dependencies
npm install

# 2. Jalankan mode development (Vite + Electron)
npm run dev

# 3. Jalankan unit tests & typecheck
npm run typecheck
npm test

# 4. Build Installer Windows (.exe) & Portable (.exe) ke folder release/
npm run dist:win
```
