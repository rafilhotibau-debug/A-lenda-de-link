import * as THREE from 'three';

export interface GameTextures {
  grass: THREE.CanvasTexture;
  grassNormal: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  templeTile: THREE.CanvasTexture;
  templeNormal: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  hylianShield: THREE.CanvasTexture;
  tunicCloth: THREE.CanvasTexture;
  tunicNormal: THREE.CanvasTexture;
  leafCanopy: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  triforceCrest: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tangent-space Normal Map from a grayscale height canvas using Sobel gradients.
 */
function createNormalMapFromCanvas(
  source: HTMLCanvasElement,
  strength: number,
  anisotropy: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = source.width;
  const h = source.height;
  const srcCtx = source.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const [normC, nCtx] = makeCanvas(w, h);
  const out = nCtx.createImageData(w, h);
  const dst = out.data;

  const sampleH = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    const idx = (wy * w + wx) * 4;
    return (srcData[idx] * 0.3 + srcData[idx + 1] * 0.59 + srcData[idx + 2] * 0.11) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;

      const len = Math.hypot(dX, dY, dZ) || 1;
      const nx = -dX / len;
      const ny = -dY / len;
      const nz = dZ / len;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nCtx.putImageData(out, 0, 0);
  // Normal maps MUST remain in linear space (srgb = false)
  return finalizeTexture(normC, anisotropy, repeatX, repeatY, false);
}

export function createGameTextures(maxAnisotropy: number): GameTextures {
  // 1. Lush OOT 3D Remake Grass & Clover Texture + Normal Map
  const [grassC, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#3f8f3d';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3.5;
    const tone = Math.random();
    gCtx.fillStyle =
      tone < 0.35
        ? 'rgba(72, 165, 62, 0.45)'
        : tone < 0.7
          ? 'rgba(46, 118, 48, 0.45)'
          : 'rgba(116, 189, 76, 0.32)';
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  gCtx.strokeStyle = 'rgba(155, 220, 105, 0.3)';
  gCtx.lineWidth = 1.4;
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + (Math.random() - 0.5) * 6, y - 5 - Math.random() * 6);
    gCtx.stroke();
  }
  const grass = finalizeTexture(grassC, maxAnisotropy, 24, 24);
  const grassNormal = createNormalMapFromCanvas(grassC, 1.8, maxAnisotropy, 24, 24);

  // 2. Carved Hyrule Stone Masonry + Normal Map
  const [stoneC, sCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#484a45';
  sCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const offset = (r % 2) * (512 / (cols * 2));
    for (let c = -1; c <= cols; c++) {
      const bx = c * (512 / cols) + offset;
      const by = r * rowH;
      const bw = 512 / cols - 6;
      const bh = rowH - 6;
      const shade = 112 + Math.floor(Math.random() * 30);
      sCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade - 4})`;
      sCtx.fillRect(bx + 3, by + 3, bw, bh);
      if (Math.random() > 0.52) {
        sCtx.fillStyle = 'rgba(72, 118, 58, 0.25)';
        sCtx.fillRect(bx + 5, by + bh - 8, bw * 0.48, 6);
      }
    }
  }
  const stone = finalizeTexture(stoneC, maxAnisotropy, 3, 3);
  const stoneNormal = createNormalMapFromCanvas(stoneC, 2.8, maxAnisotropy, 3, 3);

  // 3. Temple of Time Sacred Marble Floor + Normal Map
  const [tileC, tCtx] = makeCanvas(512, 512);
  tCtx.fillStyle = '#9b9484';
  tCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const px = x * 128;
      const py = y * 128;
      const v = 212 + ((x + y) % 2) * 14;
      tCtx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 14})`;
      tCtx.fillRect(px + 3, py + 3, 122, 122);
      tCtx.strokeStyle = '#9b8d6b';
      tCtx.lineWidth = 2.5;
      tCtx.strokeRect(px + 10, py + 10, 108, 108);
    }
  }
  const templeTile = finalizeTexture(tileC, maxAnisotropy, 6, 6);
  const templeNormal = createNormalMapFromCanvas(tileC, 2.2, maxAnisotropy, 6, 6);

  // 4. Tree Bark + Normal Map
  const [barkC, bCtx] = makeCanvas(256, 512);
  bCtx.fillStyle = '#5a3c26';
  bCtx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 460; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const h = 25 + Math.random() * 70;
    bCtx.fillStyle = Math.random() > 0.5 ? 'rgba(35, 20, 10, 0.52)' : 'rgba(122, 86, 54, 0.4)';
    bCtx.fillRect(x, y, 3 + Math.random() * 5, h);
  }
  const bark = finalizeTexture(barkC, maxAnisotropy, 2, 3);
  const barkNormal = createNormalMapFromCanvas(barkC, 2.5, maxAnisotropy, 2, 3);

  // 5. Wood Planks
  const [woodC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#8b5a2b';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) {
    const y = i * 64;
    wCtx.fillStyle = i % 2 === 0 ? '#8c5a2c' : '#7a4d24';
    wCtx.fillRect(0, y + 2, 256, 60);
    wCtx.fillStyle = 'rgba(45, 25, 10, 0.35)';
    wCtx.fillRect(0, y, 256, 3);
    for (let g = 0; g < 18; g++) {
      wCtx.fillStyle = 'rgba(60, 35, 15, 0.22)';
      wCtx.fillRect(Math.random() * 180, y + 8 + Math.random() * 45, 45 + Math.random() * 70, 2);
    }
  }
  const woodPlank = finalizeTexture(woodC, maxAnisotropy, 1, 1);

  // 6. Iconic Hylian Shield Emblem
  const [shieldC, shCtx] = makeCanvas(512, 512);
  shCtx.fillStyle = '#1b458f';
  shCtx.fillRect(0, 0, 512, 512);
  shCtx.strokeStyle = '#cbd5e1';
  shCtx.lineWidth = 36;
  shCtx.strokeRect(18, 18, 476, 476);
  shCtx.fillStyle = '#facc15';
  const drawTri = (cx: number, cy: number, size: number) => {
    shCtx.beginPath();
    shCtx.moveTo(cx, cy - size * 0.85);
    shCtx.lineTo(cx - size, cy + size * 0.85);
    shCtx.lineTo(cx + size, cy + size * 0.85);
    shCtx.closePath();
    shCtx.fill();
  };
  drawTri(256, 118, 34);
  drawTri(220, 178, 34);
  drawTri(292, 178, 34);
  shCtx.fillStyle = '#dc2626';
  shCtx.beginPath();
  shCtx.moveTo(256, 210);
  shCtx.lineTo(395, 255);
  shCtx.lineTo(345, 295);
  shCtx.lineTo(276, 268);
  shCtx.lineTo(256, 395);
  shCtx.lineTo(236, 268);
  shCtx.lineTo(167, 295);
  shCtx.lineTo(117, 255);
  shCtx.closePath();
  shCtx.fill();
  shCtx.fillStyle = '#e2e8f0';
  [
    [70, 70],
    [442, 70],
    [70, 442],
    [442, 442],
  ].forEach(([sx, sy]) => {
    shCtx.beginPath();
    shCtx.arc(sx, sy, 12, 0, Math.PI * 2);
    shCtx.fill();
  });
  const hylianShield = finalizeTexture(shieldC, maxAnisotropy, 1, 1);

  // 7. Leaf Canopy Texture
  const [leafC, lCtx] = makeCanvas(256, 256);
  lCtx.fillStyle = '#2d7a36';
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    lCtx.fillStyle =
      Math.random() > 0.45 ? 'rgba(64, 152, 66, 0.55)' : 'rgba(28, 92, 38, 0.5)';
    lCtx.beginPath();
    lCtx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 10, 0, Math.PI * 2);
    lCtx.fill();
  }
  const leafCanopy = finalizeTexture(leafC, maxAnisotropy, 2, 2);

  // 8. Soft Radial Contact Shadow
  const [shadC, shadCtx] = makeCanvas(128, 128);
  const grad = shadCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shadCtx.fillStyle = grad;
  shadCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shadC, 1, 1, 1, false);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Sacred Triforce Crest Tile
  const [triC, triCtx] = makeCanvas(256, 256);
  triCtx.fillStyle = '#e2dac4';
  triCtx.fillRect(0, 0, 256, 256);
  triCtx.strokeStyle = '#b49a52';
  triCtx.lineWidth = 8;
  triCtx.strokeRect(12, 12, 232, 232);
  triCtx.fillStyle = '#d4af37';
  const drawTriSmall = (cx: number, cy: number, s: number) => {
    triCtx.beginPath();
    triCtx.moveTo(cx, cy - s);
    triCtx.lineTo(cx - s, cy + s);
    triCtx.lineTo(cx + s, cy + s);
    triCtx.closePath();
    triCtx.fill();
  };
  drawTriSmall(128, 84, 34);
  drawTriSmall(94, 152, 34);
  drawTriSmall(162, 152, 34);
  const triforceCrest = finalizeTexture(triC, maxAnisotropy, 1, 1);

  // 10. Kokiri Tunic Woven Fabric Texture
  const [tunicC, tuCtx] = makeCanvas(256, 256);
  tuCtx.fillStyle = '#257d34';
  tuCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    tuCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
    tuCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    tuCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    tuCtx.fillRect(x, 0, 2, 256);
  }
  const tunicCloth = finalizeTexture(tunicC, maxAnisotropy, 3, 3);
  const tunicNormal = createNormalMapFromCanvas(tunicC, 1.35, maxAnisotropy, 3, 3);

  return {
    grass,
    grassNormal,
    stone,
    stoneNormal,
    templeTile,
    templeNormal,
    bark,
    barkNormal,
    woodPlank,
    hylianShield,
    tunicCloth,
    tunicNormal,
    leafCanopy,
    contactShadow,
    triforceCrest,
    dispose: () => {
      grass.dispose();
      grassNormal.dispose();
      stone.dispose();
      stoneNormal.dispose();
      templeTile.dispose();
      templeNormal.dispose();
      bark.dispose();
      barkNormal.dispose();
      woodPlank.dispose();
      hylianShield.dispose();
      tunicCloth.dispose();
      tunicNormal.dispose();
      leafCanopy.dispose();
      contactShadow.dispose();
      triforceCrest.dispose();
    },
  };
}
