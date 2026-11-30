# GlyphForge v2.0 — Multi-Effect ASCII, Shader & Layer Compositor Studio

> Studio desktop Windows bergaya **Multi-Theme Pro Studio** (*Obsidian Pro*, *Retro Gothic*, *Phosphor CRT*, *Cyber Amber*, *Studio Daylight*) dengan **20 efek visual real-time**, **Photoshop-Style Multi-Project Tabs & Multi-Image Compositor**, **True Original Photo Color**, **Global Post-Processing**, dan **Multi-Format Export (PNG, JPEG, Vector SVG, TXT, WebM)**.

---

## Cara Install di Windows (Tanpa CMD / Terminal)

1. Buka halaman **[Releases](../../releases/latest)** di repository GitHub ini.
2. Pilih salah satu file `.exe`:
   - **`GlyphForge-Setup-2.0.0.exe` *(Rekomendasi — Installer Standar Windows)*** — Klik dua kali → *Next → Install* (otomatis membuat shortcut Desktop & Start Menu).
   - **`GlyphForge-Portable-2.0.0.exe` *(Portable — Tanpa Install)*** — Langsung klik dua kali untuk menjalankan aplikasi.
3. Jika Windows SmartScreen menampilkan *"Windows protected your PC"*, klik **More info → Run anyway**.

---

## Fitur Utama v2.0

- **5 Tema Studio Instan**: *Obsidian Pro* (default pitch-black), *Retro Gothic* (cream & crimson), *Phosphor CRT* (Matrix green), *Cyber Amber*, dan *Studio Daylight*.
- **Photoshop-Style Multi-Project Tabs & Multi-Image Media Bin**:
  - Buka banyak project/gambar sekaligus di **Document Tab Bar** (masing-masing dengan Undo/Redo 50 langkah & Zoom/Pan independen—editan tidak pernah hilang!).
  - Masukkan **banyak gambar dalam 1 project** lewat panel *Project Media*, tumpuk sebagai layer terpisah dengan thumbnail ala Photoshop, dan atur posisi/skala/rotasi tiap gambar lewat *Layer Transform*.
  - Simpan & buka kembali project penuh (termasuk semua gambar & layer) sebagai file **`.gforge`**.
- **20 Efek Visual Real-Time Modular**:
  `ASCII`, `Braille`, `Dithering` (Bayer 4×4 / 8×8 / Floyd-Steinberg), `Halftone` (termasuk CMYK 4-plate), `CRT Phosphor` (Aperture Grille / Slot / Shadow Mask), `Matrix Rain` *(Animated)*, `Dots`, `Stipple`, `Contour`, `Pixel Sort`, `Glitch Slice` *(Animated)*, `Thermal` (FLIR Ironbow/Predator/Arctic/Toxic), `Blockify`, `Threshold`, `Edge Detection` (Sobel), `Crosshatch`, `Wave Lines`, `Noise Field`, `Voronoi`, dan `VHS` *(Animated)*.
- **Multi-Layer Blend Compositor Bawaan**: Tumpuk layer dengan 8 Blend Modes (`Normal`, `Lighten`, `Screen`, `Multiply`, `Overlay`, `Color Dodge`, `Hard Light`, `Difference`), per-layer opacity, visibility, duplikat, dan reorder—termasuk tombol 1-klik **Viral ASCII Block Blend** serta **10 Preset Multi-Layer** + Custom JSON Presets.
- **5 Mode Warna & 10 Adjustments**: `Original` (+ `Intensity 0.0–2.5` & `Background Cell Fill`), `Palette` (Lock + JSON I/O), `Duotone`, `Monochrome`, `Inverted`, serta `Brightness`, `Contrast`, `Saturation`, `Hue Rotation`, `Gamma`, `Sharpness`, `Highlights`, `Shadows`, `Blur`, `Noise`.
- **Global Post-Processing & Multi-Format Export**: `Bloom / Glow`, `CRT Scanlines`, `Chromatic Aberration`, `Vignette`, `Film Grain`, serta export **PNG**, **JPEG**, **True Vector SVG**, **TXT**, dan **WebM Loop Recorder (`3–10s`)**.

---

## Pengembangan & Build Manual

```powershell
# Install dependencies
npm install

# Jalankan mode development (Vite HMR + jendela desktop Electron)
npm run dev

# Typecheck & Unit Tests
npm run typecheck
npm test

# Build Installer Windows (.exe) & Portable (.exe) ke folder release/
npm run dist:win
```
