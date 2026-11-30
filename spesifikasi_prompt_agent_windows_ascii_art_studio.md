# SYSTEM PROMPT & TECHNICAL SPECIFICATION: Windows Real-Time ASCII & Bitmap Art Studio ("Script Slayer" Inspired)

## 1. Role & Objective

You are an Expert Desktop Application Developer, Graphics Programmer, and UI/UX Engineer. Your task is to build a complete, production-ready **Windows Desktop Application** for real-time ASCII and Bitmap art generation, inspired by **Script Slayer (by Studio AAA)**.

The application allows users to load any image (via File Open or Drag-and-Drop) and transform it in real time into stylized character grids using customizable character sets, custom text injection, color palette quantization, and post-processing image filters, all wrapped in an aesthetic retro-gothic cream & crimson desktop interface.

---

## 2. Recommended Tech Stack (Windows Desktop Focus)

Build this application using **Electron + React 18 + TypeScript + Vite + Tailwind CSS**, utilizing the **HTML5 2D Canvas API (with OffscreenCanvas optimization)** for 60 FPS real-time character rendering and pixel manipulation.

*Why this stack?* It guarantees zero-configuration execution on Windows via Node.js, native file system dialogs, hardware-accelerated font/canvas rendering, and pixel-perfect recreation of the custom retro-gothic control sidebar.

### Core Dependencies (`package.json`)
* **Runtime & Desktop Shell:** `electron`, `electron-builder` (configured for Windows `.exe` NSIS/Portable target)
* **Frontend Framework:** `react`, `react-dom`, `typescript`, `vite`, `concurrently`, `wait-on`
* **Styling & Icons:** `tailwindcss`, `postcss`, `autoprefixer`, `lucide-react`

---

## 3. Visual Design & Layout Specification

The main application window ($1440 \times 900\text{ px}$ default, minimum $1100 \times 700\text{ px}$) is divided into a **Top Menu Bar**, a **Left Interactive Viewport**, and a **Right Scrollable Control Sidebar**.

### 3.1. Color Theme (Retro-Gothic Cream & Crimson)
* **Sidebar Background:** Warm Cream `#EFE6DD`
* **Sidebar Section Dividers & Borders:** Muted Tan `#D5C7BC`
* **Primary Accent (Buttons, Active Steppers, Sliders):** Deep Crimson / Burgundy `#8C3B3B` and Hover `#A64646`
* **Secondary Dark Accent (Export Button & Headers):** Charcoal Espresso `#231919`
* **Canvas Viewport Background:** Deep Void Black `#0A0A0A`
* **Text Colors:** Primary `#231919`, Muted Labels `#6E5A53`, Light Text on Accents `#FAF5F0`

### 3.2. Left Panel: Interactive Canvas Viewport (`flex-1`)
1. **Top Utility Bar:**
   * Menu actions: `File` (Open Image, Export PNG, Export TXT, Reset All), `Edit` (Undo, Redo, Copy Image to Clipboard), `View` (Zoom In, Zoom Out, Fit to Screen).
   * Quick sample image switcher (pre-loaded procedural or bundled sample illustrations so the app works immediately on first launch).
2. **Main Canvas Area:**
   * Supports **Mouse Wheel Zoom** ($10\%$ to $800\%$) and **Click-and-Drag Panning**.
   * Supports **Drag-and-Drop** of `.png`, `.jpg`, `.jpeg`, `.webp`, and `.bmp` files directly onto the canvas.
3. **Bottom Status Bar:**
   * Zoom controls: `[ - ]` Slider `[ + ]` + Percentage readout (e.g., `234%`) + `Fit` button.
   * Source Resolution readout: e.g., `512 x 676 px`.
   * Active Grid Dimensions readout: e.g., `85 x 112 chars`.

### 3.3. Right Panel: Control Sidebar (`width: 360px`, scrollable)
Must include the following sections and controls from top to bottom:

1. **Brand Header & Export Bar:**
   * Stylized Gothic/Retro App Title header.
   * Primary `Export Image` button + format selector (`PNG` high-res image or `TXT` raw ASCII text).
2. **Preset Section:**
   * `Category`: Stepper selector (`Gothic Dark`, `Cyber Terminal`, `Retro Pastel`, `Monochrome`).
   * `Preset`: Stepper selector with `<` `>` buttons and a `Randomize` button that loads curated parameter combinations.
3. **ASCII Group Section:**
   * `Depth` (Grid Density): Slider + `<` `>` buttons ranging from $1$ to $64$ (maps to character cell size in pixels).
   * `Character Category`: Stepper selector (`All`, `Symbols`, `Numbers`, `Blocks`, `Slashes & Dashes`, `Alphabetic`).
   * `Character Set`: Sub-preset selector under the active category + editable custom character string field + `Randomize` button:
     * `All`: `" .:-=+*#%@$&8BMW"`
     * `Numbers`: `" 0123456789"`
     * `Blocks`: `" ░▒▓█"`
     * `Slashes & Dashes`: `" .-_/\\|+xX#"`
     * `Minimal`: `" .oO@"`
   * `Inject Characters`: Text input (`placeholder="Enter text..."`, e.g., `@STUDIOAAACOM`). When non-empty, injects this exact character sequence repeatedly across mid-to-high luminance cells.
   * `Character Offset`: Slider ($0$ to $10$) that cyclically shifts the character mapping array.
   * `Font Style`: Selector (`Regular`, `Bold`, `Italic`, `Pixel Mono`).
   * `Use Palette`: Checkbox toggle (enables/disables color palette quantization; if unchecked, uses original image RGB colors or monochrome white).
   * `Transparent Background`: Checkbox toggle.
   * `Background Color`: Color picker swatch + Hex input (`#000000`).
4. **Color Group Section:**
   * `Category` & `Palette`: Stepper selectors with a multi-color preview bar and `Randomize` button.
   * `Colors` (Editable List):
     * Displays each color in the active palette with: Color Picker Swatch, Hex Input (`#31222C`), `Lock` toggle icon (prevents changing when randomized), and `Delete (X)` button.
     * Palette Action Buttons: `+ New` (add color), `Export` (save palette as `.json`), `Import` (load `.json` palette).
   * `Color Depth`: Slider ($1$ to $N$, where $N$ is the number of colors in the current palette) restricting how many active colors from the palette are used during quantization.
5. **Post-Processing / Image Adjustments Section:**
   * Each slider includes a label, live value readout, and a double-click or icon button to reset to default:
     * `Brightness`: $-100$ to $+100$ (default $0$)
     * `Contrast`: $-100$ to $+100$ (default $0$)
     * `Saturation`: $-100$ to $+100$ (default $0$)
     * `Vibrance`: $-100$ to $+100$ (default $0$)
     * `Highlights`: $-100$ to $+100$ (default $0$)
     * `Shadows`: $-100$ to $+100$ (default $0$)
     * `Blur`: $0$ to $20$ (default $0$)
     * `Sharpen`: $0$ to $100$ (default $0$)
     * `Noise`: $0$ to $100$ (default $0$)

---

## 4. Core 5-Stage Rendering Pipeline & Mathematical Algorithms

Implement the rendering engine inside a dedicated modular processor (`src/engine/asciiRenderer.ts`) so that every slider adjustment updates the canvas smoothly at 60 FPS.

### Stage 1: Grid Resolution & Downsampling Calculation
Given an input image of dimensions $W_{\text{img}} \times H_{\text{img}}$ and user `Depth` parameter $D \in [1, 64]$:

1. Compute the number of character columns $N_{\text{cols}}$:
   $$N_{\text{cols}} = \text{round}\left( 24 + \frac{D - 1}{63} \times 176 \right)$$
   *(This maps $D=1 \rightarrow 24\text{ cols}$ for large chunky characters, up to $D=64 \rightarrow 200\text{ cols}$ for ultra-fine detail).*
2. Because monospace characters are taller than they are wide (aspect ratio $\alpha \approx 0.6$), compute the number of rows $N_{\text{rows}}$ to preserve the exact image aspect ratio:
   $$N_{\text{rows}} = \max\left(1, \text{round}\left( N_{\text{cols}} \times \frac{H_{\text{img}}}{W_{\text{img}}} \times \alpha \right)\right)$$
3. Draw the source image onto an offscreen canvas of size $N_{\text{cols}} \times N_{\text{rows}}$ (applying CSS/Canvas `Blur` if $\text{Blur} > 0$) and extract the raw pixel buffer `ImageData` of size $N_{\text{cols}} \times N_{\text{rows}} \times 4$.

### Stage 2: Per-Pixel Pre-Processing Filters
For each cell $(c, r)$ where $c \in [0, N_{\text{cols}}-1]$ and $r \in [0, N_{\text{rows}}-1]$, normalize $(R, G, B) \in [0, 255]$ to $[0, 1]$ and apply:

1. **Sharpen (3x3 Laplacian Convolution):**
   If $\text{Sharpen} > 0$ with strength $s = \text{Sharpen} / 100$, blend the pixel with its 4-neighbors:
   $$P_{\text{sharp}} = P_{c,r} + s \cdot \left( 4P_{c,r} - P_{c-1,r} - P_{c+1,r} - P_{c,r-1} - P_{c,r+1} \right)$$
2. **Brightness & Contrast:**
   Let $b = \text{Brightness} / 100$ and contrast factor $f = \frac{259(\text{Contrast} + 255)}{255(259 - \text{Contrast})}$:
   $$C' = \text{clamp}\left( f \cdot (C + b - 0.5) + 0.5, \; 0, \; 1 \right)$$
3. **Shadows & Highlights:**
   Calculate initial luminance $Y_0 = 0.299R + 0.587G + 0.114B$.
   * Shadow weight: $w_s = (1 - Y_0)^2$, Highlight weight: $w_h = Y_0^2$.
   * Adjust channels:
     $$C'' = \text{clamp}\left( C' + \left(\frac{\text{Shadows}}{100}\right) w_s \cdot 0.5 + \left(\frac{\text{Highlights}}{100}\right) w_h \cdot 0.5, \; 0, \; 1 \right)$$
4. **Saturation & Vibrance:**
   Let gray intensity $Y_1 = 0.299R'' + 0.587G'' + 0.114B''$ and current max saturation $\Delta = \max(R'', G'', B'') - \min(R'', G'', B'')$.
   * Combine saturation boost $S_{\text{total}} = 1 + \frac{\text{Saturation}}{100} + \left(\frac{\text{Vibrance}}{100}\right)(1 - \Delta)$:
     $$C''' = \text{clamp}\left( Y_1 + (C'' - Y_1) \cdot S_{\text{total}}, \; 0, \; 1 \right)$$
5. **Noise Injection:**
   If $\text{Noise} > 0$, add uniform random grain $\eta \in [-0.5, 0.5]$ scaled by $n = \text{Noise} / 100$:
   $$C_{\text{final}} = \text{clamp}\left( C''' + \eta \cdot n \cdot 0.4, \; 0, \; 1 \right)$$

### Stage 3: Luminance Calculation, Character Mapping & String Injection
1. Compute final perceived luminance $Y \in [0, 1]$ for cell $(c, r)$:
   $$Y = 0.299 R_{\text{final}} + 0.587 G_{\text{final}} + 0.114 B_{\text{final}}$$
2. **Empty Space Threshold:** If $Y < 0.04$, render an empty space `' '` so dark backgrounds remain clean.
3. **Character Selection with Offset:**
   Given active character array $A$ of length $L = |A|$ and `Character Offset` $O \in [0, 10]$:
   $$\text{idx}_{\text{base}} = \lfloor Y \cdot (L - 1) \rfloor$$
   $$\text{idx} = \left( \text{idx}_{\text{base}} + \text{round}\left(\frac{O}{10} \cdot L\right) \right) \bmod L$$
   $$\text{char} = A[\text{idx}]$$
4. **Inject Characters Override:**
   If `Inject Characters` string $S_{\text{inject}}$ is non-empty and the cell luminance satisfies $Y \ge 0.25$ (visible foreground region):
   * Replace $\text{char}$ on alternating or sequential rows with:
     $$\text{char} = S_{\text{inject}}\left[ (c + r \cdot N_{\text{cols}}) \bmod |S_{\text{inject}}| \right]$$

### Stage 4: Color Quantization (Palette Matching)
Given active palette $P = \{p_0, p_1, \dots, p_{M-1}\}$ and `Color Depth` $K \in [1, M]$, restrict the usable palette to the first $K$ colors $P_K = \{p_0, \dots, p_{K-1}\}$ sorted from darkest luminance to brightest luminance:

* **Luminance-Mapped Palette Mode (Default for stylized ASCII art):**
  Map pixel luminance $Y \in [0, 1]$ directly to palette index:
  $$k = \min\left( K - 1, \; \lfloor Y \cdot K \rfloor \right), \quad \text{Color} = P_K[k]$$
* **Nearest-RGB Euclidean Matching (Optional toggle or blend):**
  $$k = \arg\min_{i \in [0, K-1]} \sqrt{(R_{255} - R_{p_i})^2 + (G_{255} - G_{p_i})^2 + (B_{255} - B_{p_i})^2}$$

### Stage 5: High-DPI Canvas Rendering & Full-Resolution PNG Export
1. Let base character cell render size on the output canvas be $W_{\text{cell}} = 12\text{ px}$ and $H_{\text{cell}} = 20\text{ px}$.
2. Set output canvas pixel dimensions to:
   $$W_{\text{canvas}} = N_{\text{cols}} \times W_{\text{cell}}, \quad H_{\text{canvas}} = N_{\text{rows}} \times H_{\text{cell}}$$
3. If `Transparent Background` is false, fill the canvas with `Background Color`.
4. Configure font (`18px "JetBrains Mono", "Consolas", "Courier New", monospace` with selected `Font Style`), set `ctx.textBaseline = "top"`, and batch-render characters by color to minimize state changes.
5. **Export Image (`PNG`):** Convert the full-resolution offscreen render canvas via `canvas.toDataURL("image/png")` and trigger a native file save dialog or automatic download (`<PresetName>_ASCII_<Timestamp>.png`).

---

## 5. Project Directory Structure

Generate the project with the following clean, modular structure:

```text
windows-ascii-studio/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── electron/
│   ├── main.cjs                 # Electron main process, native window & file dialogs
│   └── preload.cjs              # Context bridge for safe IPC
└── src/
    ├── main.tsx
    ├── App.tsx                  # Main layout: Topbar, Viewport, Right Control Sidebar
    ├── index.css                # Custom retro-gothic scrollbars, sliders, font imports
    ├── types/
    │   └── studio.ts            # All state interfaces (AsciiConfig, Palette, FilterConfig)
    ├── constants/
    │   └── presets.ts           # Curated presets, character sets, and color palettes
    ├── engine/
    │   ├── asciiRenderer.ts     # 5-stage mathematical pipeline & high-res exporter
    │   └── sampleGenerator.ts   # Procedural skull/knight artwork generator for instant demo
    └── components/
        ├── TopMenuBar.tsx       # File/Edit/View menu bar & Undo/Redo controls
        ├── CanvasViewport.tsx   # Zoomable, pannable viewport + status bar + drag-drop
        └── Sidebar/
            ├── ControlSidebar.tsx
            ├── StepperSelect.tsx # Reusable `< Label >` and Randomize button component
            ├── RetroSlider.tsx   # Custom crimson/cream slider with value readout
            └── PaletteEditor.tsx # Color list, hex inputs, lock toggles, JSON import/export
```

---

## 6. Step-by-Step Implementation Instructions for the Agent

Please execute the build in the following sequence:

1. **Initialize Project & Dependencies:**
   * Set up the Vite + React + TypeScript + Tailwind CSS + Electron project structure.
   * Ensure `npm run dev` launches the Vite dev server and opens the Electron desktop window seamlessly, and `npm run build` compiles the app.
2. **Create Built-in Sample Artworks (`src/engine/sampleGenerator.ts`):**
   * So the user can test the app immediately upon launch without needing to upload an image first, generate 3 high-contrast procedural artworks on an HTML5 canvas (e.g., **Crowned Skull**, **Cyber Hooded Figure**, and **Dark Knight Silhouette**) that can be switched from the top bar or replaced when the user drops/opens their own image.
3. **Implement the 5-Stage Rendering Engine (`src/engine/asciiRenderer.ts`):**
   * Implement all mathematical formulas from Section 4 accurately.
   * Optimize performance using `requestAnimationFrame` and memoized offscreen sampling so dragging any slider is instantaneous ($60\text{ FPS}$).
4. **Build the Retro-Gothic Sidebar & Controls (`src/components/Sidebar/`):**
   * Replicate the warm cream (`#EFE6DD`) and deep crimson (`#8C3B3B`) aesthetic shown in the reference specification.
   * Implement the `StepperSelect` (`<` `>` arrows + Randomize dice button), `RetroSlider`, `PaletteEditor` (with lockable swatches, `+ New`, `Import`, `Export`), and all 9 post-processing sliders with reset buttons.
5. **Build the Interactive Viewport (`src/components/CanvasViewport.tsx`):**
   * Implement mouse-wheel zoom centered on the cursor, click-and-drag panning, drag-and-drop image loading, and the bottom status bar (`Zoom %`, `Image px`, `Grid chars`).
6. **Self-Verification & Testing:**
   * Verify TypeScript compilation (`tsc --noEmit`) with zero errors.
   * Launch the application to confirm that all presets, character sets, text injection, palette quantization, and PNG/TXT exports function properly on Windows.