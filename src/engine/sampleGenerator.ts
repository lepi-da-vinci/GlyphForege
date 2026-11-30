import { ProjectImageAsset, SampleArtId, SourceImageInfo } from '../types/studio';

export interface SampleArtOption {
  id: SampleArtId;
  label: string;
  subtitle: string;
}

export const SAMPLE_ART_OPTIONS: SampleArtOption[] = [
  { id: 'crowned-skull', label: 'Crowned Skull', subtitle: 'Chiaroscuro Bone & Spiked Crown' },
  { id: 'cyber-hooded', label: 'Cyber Hooded', subtitle: 'Neon Cloaked Operative' },
  { id: 'dark-knight', label: 'Dark Knight', subtitle: 'Armored Gothic Equestrian' },
];

const cachedSamples = new Map<SampleArtId, SourceImageInfo>();
const cachedThumbs = new Map<SampleArtId, string>();

export function createThumbnailDataUrl(
  image: HTMLImageElement | HTMLCanvasElement,
  maxSize = 96
): string {
  const w = image instanceof HTMLImageElement ? image.naturalWidth || image.width : image.width;
  const h = image instanceof HTMLImageElement ? image.naturalHeight || image.height : image.height;
  const scale = Math.min(1, maxSize / Math.max(1, w, h));
  const tw = Math.max(1, Math.round(w * scale));
  const th = Math.max(1, Math.round(h * scale));
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, tw, th);
  }
  return c.toDataURL('image/png');
}

export function createSampleAsset(id: SampleArtId, assetId?: string): ProjectImageAsset {
  const sample = getSampleArtwork(id);
  let thumb = cachedThumbs.get(id);
  if (!thumb) {
    thumb = createThumbnailDataUrl(sample.image, 96);
    cachedThumbs.set(id, thumb);
  }
  return {
    id: assetId ?? `sample-${id}`,
    kind: 'sample',
    sampleId: id,
    name: sample.name,
    width: sample.width,
    height: sample.height,
    thumbnailUrl: thumb,
    image: sample.image,
  };
}

/**
 * Generates high-contrast procedural chiaroscuro artworks (512 x 676 px)
 * tuned specifically so ASCII density ramps pop dramatically on launch.
 */
export function getSampleArtwork(id: SampleArtId): SourceImageInfo {
  const existing = cachedSamples.get(id);
  if (existing) return existing;

  const width = 512;
  const height = 676;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize sample artwork 2D context');
  }

  if (id === 'crowned-skull') {
    drawCrownedSkull(ctx, width, height);
  } else if (id === 'cyber-hooded') {
    drawCyberHooded(ctx, width, height);
  } else {
    drawDarkKnight(ctx, width, height);
  }

  const label = SAMPLE_ART_OPTIONS.find((s) => s.id === id)?.label ?? id;
  const info: SourceImageInfo = {
    kind: 'sample',
    sampleId: id,
    name: `${label}.sample`,
    width,
    height,
    image: canvas,
  };
  cachedSamples.set(id, info);
  return info;
}

function drawCrownedSkull(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Deep void backdrop
  ctx.fillStyle = '#030304';
  ctx.fillRect(0, 0, w, h);

  // Subtle atmospheric halo behind crown & skull
  const halo = ctx.createRadialGradient(w * 0.46, h * 0.46, 20, w * 0.5, h * 0.5, 290);
  halo.addColorStop(0, 'rgba(180, 155, 130, 0.22)');
  halo.addColorStop(0.55, 'rgba(90, 55, 48, 0.08)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.55);
  ctx.rotate(-0.07); // Slight dramatic gothic tilt matching reference video

  // --- SPIKED GOTHIC CROWN ---
  const crownGrad = ctx.createLinearGradient(-150, -295, 150, -140);
  crownGrad.addColorStop(0, '#FFF8E8');
  crownGrad.addColorStop(0.35, '#DFC498');
  crownGrad.addColorStop(0.7, '#997252');
  crownGrad.addColorStop(1, '#4A3129');

  ctx.beginPath();
  ctx.moveTo(-132, -130);
  ctx.lineTo(-155, -248);
  ctx.lineTo(-92, -182);
  ctx.lineTo(-56, -295);
  ctx.lineTo(-16, -196);
  ctx.lineTo(14, -315); // Tall central spire
  ctx.lineTo(44, -196);
  ctx.lineTo(94, -278);
  ctx.lineTo(106, -180);
  ctx.lineTo(156, -236);
  ctx.lineTo(128, -128);
  ctx.closePath();
  ctx.fillStyle = crownGrad;
  ctx.fill();

  // Crown rim band with sculpted highlights
  const bandGrad = ctx.createLinearGradient(-135, -145, 135, -110);
  bandGrad.addColorStop(0, '#FFF5DF');
  bandGrad.addColorStop(0.4, '#C8A377');
  bandGrad.addColorStop(0.85, '#68453B');
  bandGrad.addColorStop(1, '#291916');
  ctx.fillStyle = bandGrad;
  ctx.beginPath();
  ctx.moveTo(-136, -142);
  ctx.quadraticCurveTo(0, -162, 134, -140);
  ctx.lineTo(128, -112);
  ctx.quadraticCurveTo(0, -132, -130, -112);
  ctx.closePath();
  ctx.fill();

  // Crown jewels (high-contrast bright centers)
  const jewels = [
    { x: -86, y: -136, r: 9 },
    { x: -34, y: -143, r: 10 },
    { x: 14, y: -145, r: 12 },
    { x: 64, y: -141, r: 10 },
    { x: 106, y: -132, r: 8 },
  ];
  for (const j of jewels) {
    ctx.fillStyle = '#190E0E';
    ctx.beginPath();
    ctx.arc(j.x, j.y, j.r + 3, 0, Math.PI * 2);
    ctx.fill();
    const jg = ctx.createRadialGradient(j.x - 3, j.y - 3, 1, j.x, j.y, j.r);
    jg.addColorStop(0, '#FFFFFF');
    jg.addColorStop(0.55, '#E29E7D');
    jg.addColorStop(1, '#6C2A2A');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.arc(j.x, j.y, j.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- CRANIUM & CHEEKBONES ---
  const skullGrad = ctx.createRadialGradient(-55, -75, 18, 10, 15, 210);
  skullGrad.addColorStop(0, '#FFFFFF');
  skullGrad.addColorStop(0.32, '#F0E4D4');
  skullGrad.addColorStop(0.62, '#B69D8B');
  skullGrad.addColorStop(0.84, '#5E4640');
  skullGrad.addColorStop(1, '#1B1212');

  ctx.beginPath();
  ctx.moveTo(-124, -108);
  ctx.bezierCurveTo(-152, -45, -156, 36, -124, 86); // Left temple & zygomatic arch
  ctx.bezierCurveTo(-110, 110, -86, 122, -82, 155);
  ctx.lineTo(-76, 212); // Left mandible
  ctx.quadraticCurveTo(0, 248, 80, 206); // Chin
  ctx.lineTo(86, 150);
  ctx.bezierCurveTo(96, 118, 120, 106, 134, 78); // Right cheekbone
  ctx.bezierCurveTo(160, 26, 152, -52, 122, -108); // Right temple
  ctx.quadraticCurveTo(0, -138, -124, -108);
  ctx.closePath();
  ctx.fillStyle = skullGrad;
  ctx.fill();

  // Brow ridge highlight
  const browGrad = ctx.createLinearGradient(-115, -45, 95, -20);
  browGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  browGrad.addColorStop(0.55, 'rgba(240,226,210,0.65)');
  browGrad.addColorStop(1, 'rgba(90,65,58,0.2)');
  ctx.fillStyle = browGrad;
  ctx.beginPath();
  ctx.ellipse(-48, -36, 54, 16, -0.08, 0, Math.PI * 2);
  ctx.ellipse(46, -34, 50, 15, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Cheekbone specular highlights
  ctx.fillStyle = 'rgba(255, 252, 244, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-90, 56, 32, 20, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 200, 185, 0.5)';
  ctx.beginPath();
  ctx.ellipse(90, 54, 28, 18, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Deep shadow eye sockets
  const drawSocket = (cx: number, cy: number, rx: number, ry: number, tilt: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    const sg = ctx.createRadialGradient(0, 4, 6, 0, 0, rx * 1.15);
    sg.addColorStop(0, '#020202');
    sg.addColorStop(0.72, '#080506');
    sg.addColorStop(1, '#3D2A27');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawSocket(-52, 16, 42, 34, -0.14);
  drawSocket(52, 16, 40, 33, 0.14);

  // Subtle glowing pinpoints deep in sockets for eerie character
  ctx.fillStyle = 'rgba(255, 220, 180, 0.35)';
  ctx.beginPath();
  ctx.arc(-50, 16, 6, 0, Math.PI * 2);
  ctx.arc(50, 16, 5, 0, Math.PI * 2);
  ctx.fill();

  // Nasal cavity (inverted heart/spade)
  ctx.fillStyle = '#050405';
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.bezierCurveTo(-18, 66, -26, 98, -12, 108);
  ctx.lineTo(0, 96);
  ctx.lineTo(12, 108);
  ctx.bezierCurveTo(26, 98, 18, 66, 0, 44);
  ctx.closePath();
  ctx.fill();

  // Hollow cheek shadows beneath zygomatic arches
  ctx.fillStyle = 'rgba(8, 5, 5, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-98, 118, 22, 34, 0.25, 0, Math.PI * 2);
  ctx.ellipse(98, 118, 22, 34, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Upper & lower teeth row (high-contrast bright ivory rectangles with dark gaps)
  ctx.fillStyle = '#0B0707';
  ctx.fillRect(-68, 134, 136, 54);

  const toothCount = 8;
  const startX = -62;
  const toothW = 14;
  const gap = 2.2;
  for (let i = 0; i < toothCount; i++) {
    const tx = startX + i * (toothW + gap);
    const brightFactor = 1 - Math.abs(i - 3.5) * 0.12;
    const shade = Math.round(255 * brightFactor);
    const shadeWarm = Math.round(238 * brightFactor);
    const shadeCool = Math.round(212 * brightFactor);
    ctx.fillStyle = `rgb(${shade},${shadeWarm},${shadeCool})`;
    // Upper teeth
    ctx.beginPath();
    ctx.roundRect(tx, 136, toothW, 24, 3);
    ctx.fill();
    // Lower teeth
    ctx.beginPath();
    ctx.roundRect(tx + 0.5, 163, toothW - 1, 21, 3);
    ctx.fill();
  }

  // Chin bone bright highlight
  const chinGrad = ctx.createRadialGradient(-16, 206, 6, 0, 210, 68);
  chinGrad.addColorStop(0, '#FFF8EE');
  chinGrad.addColorStop(0.55, '#B8A08F');
  chinGrad.addColorStop(1, '#3A2825');
  ctx.fillStyle = chinGrad;
  ctx.beginPath();
  ctx.ellipse(0, 212, 58, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cranial fissure detail
  ctx.strokeStyle = 'rgba(20, 10, 10, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -112);
  ctx.lineTo(-14, -84);
  ctx.lineTo(-24, -62);
  ctx.lineTo(-10, -45);
  ctx.stroke();

  ctx.restore();
}

function drawCyberHooded(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Subtle deep indigo scanline backdrop (inspired by video frame 00:01-00:02)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#100B2A');
  bg.addColorStop(0.5, '#170E3B');
  bg.addColorStop(1, '#090617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal energy ribs in background
  ctx.fillStyle = 'rgba(95, 70, 210, 0.14)';
  for (let y = 12; y < h; y += 16) {
    ctx.fillRect(0, y, w, 4);
  }

  // Outer silhouette glow
  const aura = ctx.createRadialGradient(w * 0.52, h * 0.42, 30, w * 0.52, h * 0.48, 300);
  aura.addColorStop(0, 'rgba(110, 255, 165, 0.25)');
  aura.addColorStop(0.5, 'rgba(60, 200, 240, 0.1)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // --- CLOAKED TORSO & SHOULDERS ---
  const cloakGrad = ctx.createLinearGradient(70, 220, 440, 650);
  cloakGrad.addColorStop(0, '#D4FFF0');
  cloakGrad.addColorStop(0.28, '#5CE89A');
  cloakGrad.addColorStop(0.58, '#2C8A78');
  cloakGrad.addColorStop(0.85, '#19364A');
  cloakGrad.addColorStop(1, '#0B1220');

  ctx.beginPath();
  ctx.moveTo(w * 0.54, 72); // Hood peak
  ctx.bezierCurveTo(w * 0.72, 95, w * 0.74, 195, w * 0.72, 265);
  ctx.bezierCurveTo(w * 0.84, 315, w * 0.86, 460, w * 0.84, h); // Right shoulder & coat
  ctx.lineTo(w * 0.16, h); // Bottom hem
  ctx.bezierCurveTo(w * 0.14, 480, w * 0.16, 360, w * 0.28, 295); // Left arm fold
  ctx.bezierCurveTo(w * 0.28, 210, w * 0.36, 105, w * 0.54, 72);
  ctx.closePath();
  ctx.fillStyle = cloakGrad;
  ctx.fill();

  // Sculpted armor folds & diagonal tactical straps
  ctx.strokeStyle = '#070C14';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(w * 0.28, 310);
  ctx.quadraticCurveTo(w * 0.52, 410, w * 0.76, 560);
  ctx.stroke();

  // Bright tactical chest plates & folded arm highlight
  const plateGrad = ctx.createLinearGradient(110, 290, 380, 560);
  plateGrad.addColorStop(0, '#F0FFF8');
  plateGrad.addColorStop(0.45, '#72F5AE');
  plateGrad.addColorStop(1, '#1E5B68');

  ctx.fillStyle = plateGrad;
  ctx.beginPath();
  ctx.moveTo(120, 375);
  ctx.lineTo(290, 320);
  ctx.lineTo(355, 395);
  ctx.lineTo(215, 455);
  ctx.closePath();
  ctx.fill();

  // Tactical sleeve ribbing
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#0B1822' : '#B8FFE0';
    ctx.fillRect(145 + i * 24, 460 + i * 18, 120, 12);
  }

  // --- DEEP HOOD CAVITY ---
  ctx.fillStyle = '#04060C';
  ctx.beginPath();
  ctx.moveTo(w * 0.52, 112);
  ctx.bezierCurveTo(w * 0.65, 130, w * 0.65, 240, w * 0.54, 290);
  ctx.bezierCurveTo(w * 0.41, 255, w * 0.39, 150, w * 0.52, 112);
  ctx.closePath();
  ctx.fill();

  // Hood luminous rim edge
  ctx.strokeStyle = '#E8FFF5';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(w * 0.53, 86);
  ctx.bezierCurveTo(w * 0.37, 130, w * 0.35, 225, w * 0.45, 286);
  ctx.stroke();

  // Cybernetic glowing visor / mask inside hood
  const visorGrad = ctx.createLinearGradient(215, 195, 320, 215);
  visorGrad.addColorStop(0, '#FFFFFF');
  visorGrad.addColorStop(0.5, '#66FFB2');
  visorGrad.addColorStop(1, '#26C6DA');
  ctx.fillStyle = visorGrad;
  ctx.beginPath();
  ctx.moveTo(222, 198);
  ctx.lineTo(304, 186);
  ctx.lineTo(312, 206);
  ctx.lineTo(226, 216);
  ctx.closePath();
  ctx.fill();

  // Respirator chin lines
  ctx.strokeStyle = '#6AE8B4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(240, 242);
  ctx.lineTo(294, 236);
  ctx.moveTo(248, 258);
  ctx.lineTo(288, 254);
  ctx.stroke();

  // Vertical weapon / katana hilts silhouette crossing torso
  const bladeGrad = ctx.createLinearGradient(310, 270, 395, 650);
  bladeGrad.addColorStop(0, '#FFFFFF');
  bladeGrad.addColorStop(0.5, '#A0F8D0');
  bladeGrad.addColorStop(1, '#246670');
  ctx.strokeStyle = bladeGrad;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(308, 315);
  ctx.lineTo(382, 635);
  ctx.stroke();
}

function drawDarkKnight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Dramatic dark velvet backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, 380);
  bg.addColorStop(0, '#221728');
  bg.addColorStop(0.6, '#0E0A14');
  bg.addColorStop(1, '#040306');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Moonlight rim behind knight
  const moon = ctx.createRadialGradient(w * 0.48, h * 0.25, 10, w * 0.48, h * 0.25, 165);
  moon.addColorStop(0, 'rgba(245, 225, 220, 0.28)');
  moon.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(0, 0, w, h);

  const armorGrad = ctx.createLinearGradient(110, 120, 410, 620);
  armorGrad.addColorStop(0, '#FFF6F0');
  armorGrad.addColorStop(0.28, '#D0B4B8');
  armorGrad.addColorStop(0.58, '#7A4C58');
  armorGrad.addColorStop(0.85, '#351D26');
  armorGrad.addColorStop(1, '#120A10');

  // --- UPRIGHT LANCE / BANNER POLE ---
  ctx.strokeStyle = '#E8D8D8';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(212, 44);
  ctx.lineTo(234, 410);
  ctx.stroke();

  // --- WARHORSE BODY & ARCHED NECK (Equestrian Silhouette) ---
  ctx.fillStyle = armorGrad;
  ctx.beginPath();
  // Horse hindquarters to back
  ctx.moveTo(64, 520);
  ctx.bezierCurveTo(58, 390, 118, 345, 210, 355);
  ctx.lineTo(300, 348);
  // Horse powerful arched neck & armored head
  ctx.bezierCurveTo(345, 290, 378, 225, 416, 240);
  ctx.bezierCurveTo(458, 260, 466, 330, 442, 352);
  ctx.lineTo(394, 345);
  ctx.bezierCurveTo(395, 405, 420, 452, 382, 496);
  // Front raised leg
  ctx.lineTo(432, 562);
  ctx.lineTo(404, 626);
  ctx.lineTo(378, 616);
  ctx.lineTo(392, 560);
  ctx.lineTo(348, 505);
  // Belly & hind legs
  ctx.quadraticCurveTo(255, 512, 180, 506);
  ctx.lineTo(146, 636);
  ctx.lineTo(116, 636);
  ctx.lineTo(132, 515);
  ctx.lineTo(86, 628);
  ctx.lineTo(58, 620);
  ctx.closePath();
  ctx.fill();

  // Flowing horse tail
  ctx.fillStyle = '#7F5966';
  ctx.beginPath();
  ctx.moveTo(76, 412);
  ctx.bezierCurveTo(22, 435, 18, 525, 42, 588);
  ctx.bezierCurveTo(64, 535, 76, 475, 92, 445);
  ctx.closePath();
  ctx.fill();

  // --- KNIGHT ARMORED TORSO & HELM ---
  const knightGrad = ctx.createLinearGradient(175, 95, 330, 380);
  knightGrad.addColorStop(0, '#FFFFFF');
  knightGrad.addColorStop(0.35, '#DFC4C8');
  knightGrad.addColorStop(0.7, '#6F3B47');
  knightGrad.addColorStop(1, '#1B0D14');

  // Plumed Great Helm
  ctx.fillStyle = knightGrad;
  ctx.beginPath();
  ctx.moveTo(228, 128);
  ctx.quadraticCurveTo(260, 96, 294, 130);
  ctx.lineTo(300, 194);
  ctx.quadraticCurveTo(262, 212, 224, 192);
  ctx.closePath();
  ctx.fill();

  // Helmet visor slit (pure dark)
  ctx.fillStyle = '#050306';
  ctx.fillRect(238, 152, 52, 10);
  ctx.fillRect(260, 146, 8, 34);

  // Flowing crimson/silver helmet crest plume
  ctx.fillStyle = '#C98A92';
  ctx.beginPath();
  ctx.moveTo(250, 106);
  ctx.bezierCurveTo(195, 74, 155, 125, 144, 178);
  ctx.bezierCurveTo(182, 150, 212, 132, 246, 128);
  ctx.closePath();
  ctx.fill();

  // Sculpted Pauldrons & Breastplate
  ctx.fillStyle = knightGrad;
  ctx.beginPath();
  ctx.moveTo(192, 224);
  ctx.quadraticCurveTo(262, 198, 326, 232);
  ctx.lineTo(318, 366);
  ctx.lineTo(204, 366);
  ctx.closePath();
  ctx.fill();

  // Metallic specular ridge lines on armor & horse caparison
  ctx.strokeStyle = 'rgba(255, 250, 245, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(262, 215);
  ctx.lineTo(262, 355);
  ctx.moveTo(395, 250);
  ctx.quadraticCurveTo(432, 280, 428, 332);
  ctx.moveTo(132, 382);
  ctx.quadraticCurveTo(250, 368, 354, 392);
  ctx.stroke();

  // Shadow drapery under saddle cloth
  ctx.fillStyle = 'rgba(10, 4, 8, 0.65)';
  ctx.beginPath();
  ctx.moveTo(155, 385);
  ctx.lineTo(312, 385);
  ctx.lineTo(295, 476);
  ctx.lineTo(175, 470);
  ctx.closePath();
  ctx.fill();
}
