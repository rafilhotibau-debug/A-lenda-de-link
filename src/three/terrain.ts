export const WATER_LEVEL = -0.35;
export const WORLD_PLAYABLE_RADIUS = 135;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes Zora River channel center X for a given Z coordinate.
 * Flows from Zora's Domain (66, -78) diagonally across central Hyrule Field (bridge at 0, 4) into Lake Hylia (-84, 16).
 */
export function streamCenterX(z: number): number {
  return -(z - 4) * 0.92 + Math.sin((z - 4) * 0.05) * 4.5;
}

export function isWaterAt(x: number, z: number): boolean {
  // Main Hyrule Field Wooden Bridge crossing at (0, 4)
  if (x >= -4.8 && x <= 4.8 && z >= 1.2 && z <= 6.8) {
    return false;
  }
  // Gerudo Valley Gorge Bridge at (-58, -32)
  if (x >= -64.5 && x <= -51.5 && z >= -35.2 && z <= -28.8) {
    return false;
  }
  // Lake Hylia Temple Island Pier connecting (-56, 16) to island (-84, 16)
  if (x >= -84 && x <= -52 && z >= 13.8 && z <= 18.2) {
    return false;
  }
  return terrainHeightAt(x, z) < WATER_LEVEL - 0.08;
}

/**
 * Pure terrain height without bridge decks or stone floor slabs.
 */
export function terrainHeightAt(x: number, z: number): number {
  // Base gentle Hyrule Field rolling hills
  let h =
    Math.sin(x * 0.042) * Math.cos(z * 0.042) * 0.72 +
    Math.sin(x * 0.095 + z * 0.08) * 0.24;

  // Flatten central Hyrule Field crossroads around (0, 12)
  const centerDist = Math.hypot(x, z - 12);
  if (centerDist < 24) {
    const centerFlat = 1 - smoothstep(8, 24, centerDist);
    h *= 1 - centerFlat * 0.78;
  }

  // Lon Lon Ranch plateau at (0, 42)
  const ranchDist = Math.hypot(x, z - 42);
  if (ranchDist < 22) {
    const ranchBlend = 1 - smoothstep(13, 22, ranchDist);
    h = h * (1 - ranchBlend) + 0.95 * ranchBlend;
  }

  // Kokiri Village clearing around (-44, 64)
  const kokiriVillageDist = Math.hypot(x + 44, z - 64);
  if (kokiriVillageDist < 22) {
    const kvBlend = 1 - smoothstep(12, 22, kokiriVillageDist);
    h = h * (1 - kvBlend) + 1.25 * kvBlend;
  }

  // Lost Woods & Great Deku Tree grove at (-76, 86)
  const dekuDist = Math.hypot(x + 76, z - 86);
  if (dekuDist < 22) {
    const dekuBlend = 1 - smoothstep(12, 22, dekuDist);
    h = h * (1 - dekuBlend) + 1.85 * dekuBlend;
  }

  // Hyrule Castle Market Square at (0, -48)
  const marketX = Math.abs(x);
  const marketZ = Math.abs(z + 48);
  if (marketX < 18 && marketZ < 17) {
    const mx = 1 - smoothstep(12, 18, marketX);
    const mz = 1 - smoothstep(12, 17, marketZ);
    const mb = mx * mz;
    h = h * (1 - mb) + 1.1 * mb;
  }

  // Hyrule Castle Courtyard at (-28, -74)
  const castleDist = Math.hypot(x + 28, z + 74);
  if (castleDist < 20) {
    const cb = 1 - smoothstep(11, 20, castleDist);
    h = h * (1 - cb) + 2.0 * cb;
  }

  // Temple of Time raised terrace at (0, -98)
  const templeX = Math.abs(x);
  const templeZ = Math.abs(z + 98);
  if (templeX < 18 && templeZ < 17) {
    const blendX = 1 - smoothstep(12, 18, templeX);
    const blendZ = 1 - smoothstep(11, 17, templeZ);
    const terraceBlend = blendX * blendZ;
    h = h * (1 - terraceBlend) + 3.4 * terraceBlend;
  }

  // Stone ramp leading up from Market Square (-64) to Temple of Time (-88)
  if (Math.abs(x) < 4.8 && z >= -89.5 && z <= -64.5) {
    const rampT = smoothstep(-64.5, -88.5, z);
    const sideFade = 1 - smoothstep(3.0, 4.8, Math.abs(x));
    const rampH = 1.1 + rampT * 2.3;
    h = h * (1 - sideFade) + Math.max(h, rampH) * sideFade;
  }

  // Kakariko Village terrace at (54, -26)
  const kakarikoDist = Math.hypot(x - 54, z + 26);
  if (kakarikoDist < 20) {
    const kb = 1 - smoothstep(11, 20, kakarikoDist);
    h = h * (1 - kb) + 1.75 * kb;
  }

  // Death Mountain & Goron City crater plateau at (94, -32)
  const goronDist = Math.hypot(x - 94, z + 32);
  if (goronDist < 22) {
    const goronBlend = 1 - smoothstep(12, 22, goronDist);
    h = h * (1 - goronBlend) + 4.1 * goronBlend;
  }

  // Smooth Mountain Trail Ramp from Kakariko (66, -28) up to Death Mountain (82, -31)
  if (x >= 64 && x <= 84 && z >= -36 && z <= -22) {
    const trailT = smoothstep(64, 83, x);
    const sideFade = 1 - smoothstep(3.5, 7.0, Math.abs(z + 29));
    const trailH = 1.75 + trailT * 2.35;
    h = h * (1 - sideFade) + Math.max(h, trailH) * sideFade;
  }

  // Kakariko Graveyard & Shadow Altar terrace at (68, 52)
  const shadowDist = Math.hypot(x - 68, z - 52);
  if (shadowDist < 22) {
    const sb = 1 - smoothstep(12, 22, shadowDist);
    h = h * (1 - sb) + 2.1 * sb;
  }

  // Gerudo Valley & Desert Colossus plateau at (-96, -54)
  const gerudoDist = Math.hypot(x + 96, z + 54);
  if (gerudoDist < 28) {
    const gb = 1 - smoothstep(15, 28, gerudoDist);
    h = h * (1 - gb) + 1.65 * gb;
  }

  // Gerudo Gorge canyon carving at x ~ -58, z in [-52, -16] (spanned by Gerudo bridge)
  if (x >= -65 && x <= -51 && z >= -55 && z <= -15) {
    const gorgeMask = 1 - smoothstep(2.5, 6.8, Math.abs(x + 58));
    h -= gorgeMask * 1.65;
  }

  // Zora's Domain lagoon carving at (68, -78)
  const zoraPoolDist = Math.hypot(x - 68, z + 78);
  if (zoraPoolDist < 20) {
    const poolCarve = 1 - smoothstep(8, 19.5, zoraPoolDist);
    h -= poolCarve * 1.45;
  }

  // Lake Hylia expansive water basin at (-84, 16), leaving a central Island for Water Temple
  const lakeDist = Math.hypot(x + 84, z - 16);
  if (lakeDist < 29) {
    const outerLake = 1 - smoothstep(19, 29, lakeDist);
    h -= outerLake * 1.75;
    // Central Water Temple island mound at (-84, 16)
    if (lakeDist < 9.5) {
      const islandBlend = 1 - smoothstep(5.5, 9.5, lakeDist);
      h = h * (1 - islandBlend) + 1.05 * islandBlend;
    }
  }

  // Winding Zora River across Hyrule Field (keeping Market & Temple & Bridge paths clear)
  const scx = streamCenterX(z);
  const distToStream = Math.abs(x - scx);
  if (z > -82 && z < 44 && distToStream < 6.5) {
    const inTempleOrMarket = Math.abs(x) < 16 && z < -32 ? 0 : 1;
    const nearKakariko = Math.hypot(x - 54, z + 26) < 16 ? 0 : 1;
    const riverCarve = (1 - smoothstep(2.0, 6.2, distToStream)) * inTempleOrMarket * nearKakariko;
    h -= riverCarve * 1.35;
  }

  // Outer Valley Mountain Ring (natural perimeter beyond radius 126)
  const radial = Math.hypot(x, z);
  if (radial > 124) {
    const cliffT = smoothstep(124, 152, radial);
    h += cliffT * cliffT * 22.0 + Math.sin(Math.atan2(z, x) * 16) * cliffT * 1.8;
  }

  return h;
}

/**
 * Walkable height including Temple marble floor, pedestal step, and wooden bridges/pier.
 */
export function groundHeightAt(x: number, z: number): number {
  let surface = terrainHeightAt(x, z);

  // Temple of Time marble floor slab: x in [-11, 11], z in [-107, -89], top y = 4.0
  if (x >= -11.0 && x <= 11.0 && z >= -107.0 && z <= -89.0) {
    surface = Math.max(surface, 4.0);
    if (Math.hypot(x, z + 100.5) <= 2.9) {
      surface = Math.max(surface, 4.4);
    }
  } else if (Math.abs(x) <= 4.3 && z > -89.0 && z <= -87.0) {
    const stepT = smoothstep(-87.0, -89.0, z);
    surface = Math.max(surface, 3.4 + stepT * 0.6);
  }

  // Main Hyrule Field Wooden Arch Bridge spanning x in [-4.87, 4.87], z in [1.55, 6.45]
  if (x >= -4.87 && x <= 4.87 && z >= 1.55 && z <= 6.45) {
    const arch = Math.cos((x / 4.87) * (Math.PI / 2)) * 0.65;
    const bridgeY = 0.35 + arch;
    if (bridgeY > surface) return bridgeY;
  }

  // Gerudo Valley Wooden Gorge Bridge at (-58, -32)
  if (x >= -64.5 && x <= -51.5 && z >= -34.2 && z <= -29.8) {
    const bridgeY = 1.68;
    if (bridgeY > surface) return bridgeY;
  }

  // Lake Hylia Wooden Pier connecting shore (-54, 16) to Temple Island (-78, 16)
  if (x >= -78.5 && x <= -54.0 && z >= 14.3 && z <= 17.7) {
    const pierY = 0.92;
    if (pierY > surface) return pierY;
  }

  return surface;
}

export function getZoneNameAt(x: number, z: number): string {
  if (Math.hypot(x, z + 98) < 20) return 'Templo do Tempo';
  if (Math.hypot(x + 28, z + 74) < 20) return 'Castelo de Hyrule';
  if (Math.hypot(x, z + 48) < 21) return 'Mercado de Hyrule';
  if (Math.hypot(x + 76, z - 86) < 24) return 'Bosque da Árvore Deku';
  if (Math.hypot(x + 44, z - 64) < 24) return 'Vila Kokiri';
  if (Math.hypot(x, z - 42) < 22) return 'Rancho Lon Lon';
  if (Math.hypot(x - 94, z + 32) < 23) return 'Montanha da Morte · Goron';
  if (Math.hypot(x - 54, z + 26) < 22) return 'Vila Kakariko';
  if (Math.hypot(x - 68, z - 52) < 23) return 'Cemitério das Sombras';
  if (Math.hypot(x - 68, z + 78) < 24) return 'Domínio Zora';
  if (Math.hypot(x + 84, z - 16) < 28) return 'Lago Hylia';
  if (Math.hypot(x + 96, z + 54) < 32) return 'Vale Gerudo & Deserto';
  return 'Campina de Hyrule';
}
