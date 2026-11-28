import * as THREE from 'three';
import { TimeOfDay } from '../types/game';
import { groundHeightAt } from './terrain';

export interface ZoneWeatherProfile {
  fogTintHex: number;
  fogTintNightHex: number;
  fogMix: number;
  fogDensity: number;
  mistOpacity: number;
  mistColorHex: number;
  mistSecondaryHex: number;
  mistSize: number;
  mistSpeed: number;
  moteOpacity: number;
  moteColorAHex: number;
  moteColorBHex: number;
  moteSize: number;
  moteGlow: number; // 0 = matte dust/sand/ash, 1 = luminous spores/embers/light motes
  windX: number;
  windZ: number;
  riseSpeed: number; // + = rising embers/spores, - = settling ash/spray
  flutterAmp: number;
  flutterFreq: number;
}

const DEFAULT_PROFILE: ZoneWeatherProfile = {
  fogTintHex: 0xa7f3d0,
  fogTintNightHex: 0x1e293b,
  fogMix: 0.14,
  fogDensity: 0.0044,
  mistOpacity: 0.06,
  mistColorHex: 0xe2e8f0,
  mistSecondaryHex: 0xd9f99d,
  mistSize: 5.5,
  mistSpeed: 0.9,
  moteOpacity: 0.42,
  moteColorAHex: 0xfef9c3,
  moteColorBHex: 0xd9f99d,
  moteSize: 0.24,
  moteGlow: 0.35,
  windX: 1.4,
  windZ: 0.7,
  riseSpeed: 0.16,
  flutterAmp: 0.55,
  flutterFreq: 1.1,
};

const ZONE_WEATHER_PROFILES: Record<string, ZoneWeatherProfile> = {
  'Bosque da Árvore Deku': {
    fogTintHex: 0x6ee7b7,
    fogTintNightHex: 0x0f2e24,
    fogMix: 0.48,
    fogDensity: 0.0118,
    mistOpacity: 0.34,
    mistColorHex: 0xd1fae5,
    mistSecondaryHex: 0xa7f3d0,
    mistSize: 7.4,
    mistSpeed: 0.75,
    moteOpacity: 0.85,
    moteColorAHex: 0xd9f99d,
    moteColorBHex: 0x6ee7b7,
    moteSize: 0.34,
    moteGlow: 0.95,
    windX: 0.45,
    windZ: 0.35,
    riseSpeed: 0.24,
    flutterAmp: 0.9,
    flutterFreq: 1.45,
  },
  'Vila Kokiri': {
    fogTintHex: 0x99f6e4,
    fogTintNightHex: 0x122a2a,
    fogMix: 0.32,
    fogDensity: 0.0082,
    mistOpacity: 0.2,
    mistColorHex: 0xecfdf5,
    mistSecondaryHex: 0xbef264,
    mistSize: 6.4,
    mistSpeed: 0.85,
    moteOpacity: 0.75,
    moteColorAHex: 0xfef08a,
    moteColorBHex: 0xa7f3d0,
    moteSize: 0.3,
    moteGlow: 0.85,
    windX: 0.65,
    windZ: 0.4,
    riseSpeed: 0.2,
    flutterAmp: 0.85,
    flutterFreq: 1.35,
  },
  'Montanha da Morte · Goron': {
    fogTintHex: 0xb45309,
    fogTintNightHex: 0x451a03,
    fogMix: 0.52,
    fogDensity: 0.0094,
    mistOpacity: 0.24,
    mistColorHex: 0x78716c,
    mistSecondaryHex: 0xea580c,
    mistSize: 6.8,
    mistSpeed: 1.5,
    moteOpacity: 0.92,
    moteColorAHex: 0xff6b1a,
    moteColorBHex: 0xfde047,
    moteSize: 0.32,
    moteGlow: 0.92,
    windX: 1.15,
    windZ: -0.95,
    riseSpeed: 2.35,
    flutterAmp: 1.25,
    flutterFreq: 2.8,
  },
  'Vale Gerudo & Deserto': {
    fogTintHex: 0xf59e0b,
    fogTintNightHex: 0x422b15,
    fogMix: 0.5,
    fogDensity: 0.0098,
    mistOpacity: 0.22,
    mistColorHex: 0xfde68a,
    mistSecondaryHex: 0xd97706,
    mistSize: 7.2,
    mistSpeed: 4.8,
    moteOpacity: 0.82,
    moteColorAHex: 0xfcd34d,
    moteColorBHex: 0xd97706,
    moteSize: 0.22,
    moteGlow: 0.12,
    windX: 12.5,
    windZ: 4.6,
    riseSpeed: -0.18,
    flutterAmp: 0.7,
    flutterFreq: 3.4,
  },
  'Cemitério das Sombras': {
    fogTintHex: 0x6d28d9,
    fogTintNightHex: 0x1e1b4b,
    fogMix: 0.56,
    fogDensity: 0.0128,
    mistOpacity: 0.38,
    mistColorHex: 0xc4b5fd,
    mistSecondaryHex: 0x67e8f9,
    mistSize: 7.8,
    mistSpeed: 0.65,
    moteOpacity: 0.8,
    moteColorAHex: 0xa78bfa,
    moteColorBHex: 0x67e8f9,
    moteSize: 0.32,
    moteGlow: 0.95,
    windX: -0.5,
    windZ: 0.45,
    riseSpeed: 0.58,
    flutterAmp: 0.95,
    flutterFreq: 1.6,
  },
  'Domínio Zora': {
    fogTintHex: 0x67e8f9,
    fogTintNightHex: 0x0f2942,
    fogMix: 0.38,
    fogDensity: 0.0074,
    mistOpacity: 0.24,
    mistColorHex: 0xe0f2fe,
    mistSecondaryHex: 0x7dd3fc,
    mistSize: 6.5,
    mistSpeed: 1.25,
    moteOpacity: 0.72,
    moteColorAHex: 0xe0f2fe,
    moteColorBHex: 0x38bdf8,
    moteSize: 0.24,
    moteGlow: 0.55,
    windX: -1.4,
    windZ: -1.1,
    riseSpeed: -0.55,
    flutterAmp: 0.75,
    flutterFreq: 1.8,
  },
  'Lago Hylia': {
    fogTintHex: 0x7dd3fc,
    fogTintNightHex: 0x102542,
    fogMix: 0.34,
    fogDensity: 0.0068,
    mistOpacity: 0.18,
    mistColorHex: 0xf0f9ff,
    mistSecondaryHex: 0xbae6fd,
    mistSize: 6.6,
    mistSpeed: 1.15,
    moteOpacity: 0.64,
    moteColorAHex: 0xe0f2fe,
    moteColorBHex: 0x93c5fd,
    moteSize: 0.22,
    moteGlow: 0.45,
    windX: 1.9,
    windZ: 0.8,
    riseSpeed: -0.25,
    flutterAmp: 0.6,
    flutterFreq: 1.4,
  },
  'Templo do Tempo': {
    fogTintHex: 0xfef08a,
    fogTintNightHex: 0x1e2544,
    fogMix: 0.24,
    fogDensity: 0.0054,
    mistOpacity: 0.11,
    mistColorHex: 0xfef9c3,
    mistSecondaryHex: 0xbfdbfe,
    mistSize: 5.8,
    mistSpeed: 0.7,
    moteOpacity: 0.82,
    moteColorAHex: 0xfef08a,
    moteColorBHex: 0xbfdbfe,
    moteSize: 0.3,
    moteGlow: 0.92,
    windX: 0.25,
    windZ: 0.2,
    riseSpeed: 0.55,
    flutterAmp: 0.5,
    flutterFreq: 1.0,
  },
  'Vila Kakariko': {
    fogTintHex: 0xfdba74,
    fogTintNightHex: 0x1f2937,
    fogMix: 0.22,
    fogDensity: 0.0056,
    mistOpacity: 0.11,
    mistColorHex: 0xf1f5f9,
    mistSecondaryHex: 0xfed7aa,
    mistSize: 5.6,
    mistSpeed: 1.35,
    moteOpacity: 0.55,
    moteColorAHex: 0xfed7aa,
    moteColorBHex: 0xe2e8f0,
    moteSize: 0.22,
    moteGlow: 0.28,
    windX: 2.3,
    windZ: -0.8,
    riseSpeed: 0.35,
    flutterAmp: 0.65,
    flutterFreq: 1.3,
  },
  'Rancho Lon Lon': {
    fogTintHex: 0xfef3c7,
    fogTintNightHex: 0x1e293b,
    fogMix: 0.16,
    fogDensity: 0.0046,
    mistOpacity: 0.07,
    mistColorHex: 0xfefce8,
    mistSecondaryHex: 0xfde68a,
    mistSize: 5.4,
    mistSpeed: 1.2,
    moteOpacity: 0.52,
    moteColorAHex: 0xfef08a,
    moteColorBHex: 0xffffff,
    moteSize: 0.24,
    moteGlow: 0.38,
    windX: 2.1,
    windZ: 0.95,
    riseSpeed: 0.14,
    flutterAmp: 0.72,
    flutterFreq: 1.2,
  },
  'Castelo de Hyrule': {
    fogTintHex: 0xbae6fd,
    fogTintNightHex: 0x172554,
    fogMix: 0.16,
    fogDensity: 0.0046,
    mistOpacity: 0.08,
    mistColorHex: 0xf8fafc,
    mistSecondaryHex: 0xe0f2fe,
    mistSize: 5.4,
    mistSpeed: 1.0,
    moteOpacity: 0.48,
    moteColorAHex: 0xfef9c3,
    moteColorBHex: 0xbae6fd,
    moteSize: 0.22,
    moteGlow: 0.45,
    windX: 1.5,
    windZ: 0.6,
    riseSpeed: 0.18,
    flutterAmp: 0.48,
    flutterFreq: 1.05,
  },
  'Mercado de Hyrule': {
    fogTintHex: 0xfde68a,
    fogTintNightHex: 0x1e293b,
    fogMix: 0.15,
    fogDensity: 0.0046,
    mistOpacity: 0.06,
    mistColorHex: 0xfefce8,
    mistSecondaryHex: 0xe2e8f0,
    mistSize: 5.0,
    mistSpeed: 1.0,
    moteOpacity: 0.46,
    moteColorAHex: 0xfef3c7,
    moteColorBHex: 0xe2e8f0,
    moteSize: 0.21,
    moteGlow: 0.35,
    windX: 1.1,
    windZ: 0.5,
    riseSpeed: 0.15,
    flutterAmp: 0.45,
    flutterFreq: 1.0,
  },
  'Campina de Hyrule': DEFAULT_PROFILE,
};

function wrapCoord(value: number, center: number, span: number): number {
  const half = span * 0.5;
  let rel = value - center;
  rel = ((((rel + half) % span) + span) % span) - half;
  return center + rel;
}

export interface ZoneWeatherUpdateResult {
  fogDensity: number;
  fogTint: THREE.Color;
  fogMix: number;
}

export interface ZoneWeatherSystem {
  mistPoints: THREE.Points;
  motePoints: THREE.Points;
  update: (
    zoneName: string,
    timeOfDay: TimeOfDay,
    isRaining: boolean,
    elapsed: number,
    delta: number,
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    pixelRatio: number
  ) => ZoneWeatherUpdateResult;
  dispose: () => void;
}

export function createZoneWeatherSystem(
  scene: THREE.Scene,
  initialPixelRatio: number
): ZoneWeatherSystem {
  const MIST_COUNT = 78;
  const MIST_SPAN = 44;
  const MIST_HALF = MIST_SPAN * 0.5;

  const MOTE_COUNT = 220;
  const MOTE_SPAN_XZ = 44;
  const MOTE_HALF_XZ = MOTE_SPAN_XZ * 0.5;
  const MOTE_SPAN_Y = 14;

  // --- Layer 1: Ground-Hugging Volumetric Mist / Smoke Plumes ---
  const mistPositions = new Float32Array(MIST_COUNT * 3);
  const mistSizes = new Float32Array(MIST_COUNT);
  const mistSeeds = new Float32Array(MIST_COUNT);
  const mistMixes = new Float32Array(MIST_COUNT);
  const mistHeightOffsets = new Float32Array(MIST_COUNT);

  for (let i = 0; i < MIST_COUNT; i++) {
    const mx = (Math.random() - 0.5) * MIST_SPAN;
    const mz = (Math.random() - 0.5) * MIST_SPAN;
    const hOff = 0.45 + Math.random() * 2.9;
    mistPositions[i * 3] = mx;
    mistPositions[i * 3 + 1] = groundHeightAt(mx, mz) + hOff;
    mistPositions[i * 3 + 2] = mz;
    mistSizes[i] = 0.72 + Math.random() * 0.65;
    mistSeeds[i] = Math.random() * Math.PI * 2;
    mistMixes[i] = Math.random();
    mistHeightOffsets[i] = hOff;
  }

  const mistGeo = new THREE.BufferGeometry();
  const mistPosAttr = new THREE.BufferAttribute(mistPositions, 3);
  mistPosAttr.setUsage(THREE.DynamicDrawUsage);
  mistGeo.setAttribute('position', mistPosAttr);
  mistGeo.setAttribute('aSizeScale', new THREE.BufferAttribute(mistSizes, 1));
  mistGeo.setAttribute('aSeed', new THREE.BufferAttribute(mistSeeds, 1));
  mistGeo.setAttribute('aColorMix', new THREE.BufferAttribute(mistMixes, 1));

  const mistUniforms = {
    uColorA: { value: new THREE.Color(DEFAULT_PROFILE.mistColorHex) },
    uColorB: { value: new THREE.Color(DEFAULT_PROFILE.mistSecondaryHex) },
    uOpacity: { value: DEFAULT_PROFILE.mistOpacity },
    uBaseSize: { value: DEFAULT_PROFILE.mistSize },
    uPixelRatio: { value: initialPixelRatio },
    uTime: { value: 0 },
    uAnchor: { value: new THREE.Vector3() },
    uHalfSpan: { value: MIST_HALF },
  };

  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: mistUniforms,
    vertexShader: `
      attribute float aSizeScale;
      attribute float aSeed;
      attribute float aColorMix;

      uniform float uBaseSize;
      uniform float uPixelRatio;

      varying float vSeed;
      varying float vMix;
      varying float vViewDist;
      varying vec3 vWorldPos;

      void main() {
        vSeed = aSeed;
        vMix = aColorMix;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        vViewDist = -mvPosition.z;
        float sizePx = uBaseSize * aSizeScale * uPixelRatio * (330.0 / max(1.8, vViewDist));
        gl_PointSize = clamp(sizePx, 4.0, 210.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uTime;
      uniform vec3 uAnchor;
      uniform float uHalfSpan;

      varying float vSeed;
      varying float vMix;
      varying float vViewDist;
      varying vec3 vWorldPos;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv) * 2.0;
        if (dist > 1.0) discard;

        float angle = atan(uv.y, uv.x);
        float wisp = 0.86
          + 0.09 * sin(angle * 3.0 + vSeed + uTime * 0.45)
          + 0.05 * cos(angle * 5.0 - vSeed * 1.7 - uTime * 0.35);
        float radial = smoothstep(1.0, 0.08, dist / wisp);
        float soft = radial * radial;

        vec2 relXZ = abs(vWorldPos.xz - uAnchor.xz);
        float edgeFade = (1.0 - smoothstep(uHalfSpan * 0.58, uHalfSpan * 0.96, relXZ.x))
                       * (1.0 - smoothstep(uHalfSpan * 0.58, uHalfSpan * 0.96, relXZ.y));
        float nearFade = smoothstep(1.4, 4.8, vViewDist);

        float alpha = soft * uOpacity * edgeFade * nearFade;
        if (alpha < 0.004) discard;

        vec3 col = mix(uColorA, uColorB, vMix);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.frustumCulled = false;
  mistPoints.renderOrder = 3;
  scene.add(mistPoints);

  // --- Layer 2: Ambient Weather Particles (Embers, Ash, Sand, Spores, Mist Drops) ---
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSizes = new Float32Array(MOTE_COUNT);
  const moteSeeds = new Float32Array(MOTE_COUNT);
  const moteMixes = new Float32Array(MOTE_COUNT);

  for (let i = 0; i < MOTE_COUNT; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * MOTE_SPAN_XZ;
    motePositions[i * 3 + 1] = Math.random() * MOTE_SPAN_Y;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * MOTE_SPAN_XZ;
    moteSizes[i] = 0.6 + Math.random() * 0.9;
    moteSeeds[i] = Math.random() * Math.PI * 2;
    moteMixes[i] = Math.random();
  }

  const moteGeo = new THREE.BufferGeometry();
  const motePosAttr = new THREE.BufferAttribute(motePositions, 3);
  motePosAttr.setUsage(THREE.DynamicDrawUsage);
  moteGeo.setAttribute('position', motePosAttr);
  moteGeo.setAttribute('aSizeScale', new THREE.BufferAttribute(moteSizes, 1));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 1));
  moteGeo.setAttribute('aColorMix', new THREE.BufferAttribute(moteMixes, 1));

  const moteUniforms = {
    uColorA: { value: new THREE.Color(DEFAULT_PROFILE.moteColorAHex) },
    uColorB: { value: new THREE.Color(DEFAULT_PROFILE.moteColorBHex) },
    uOpacity: { value: DEFAULT_PROFILE.moteOpacity },
    uBaseSize: { value: DEFAULT_PROFILE.moteSize },
    uGlow: { value: DEFAULT_PROFILE.moteGlow },
    uPixelRatio: { value: initialPixelRatio },
    uTime: { value: 0 },
    uAnchor: { value: new THREE.Vector3() },
    uHalfSpan: { value: MOTE_HALF_XZ },
  };

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: moteUniforms,
    vertexShader: `
      attribute float aSizeScale;
      attribute float aSeed;
      attribute float aColorMix;

      uniform float uBaseSize;
      uniform float uPixelRatio;

      varying float vSeed;
      varying float vMix;
      varying float vViewDist;
      varying vec3 vWorldPos;

      void main() {
        vSeed = aSeed;
        vMix = aColorMix;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        vViewDist = -mvPosition.z;
        float sizePx = uBaseSize * aSizeScale * uPixelRatio * (340.0 / max(1.2, vViewDist));
        gl_PointSize = clamp(sizePx, 2.0, 26.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uGlow;
      uniform float uTime;
      uniform vec3 uAnchor;
      uniform float uHalfSpan;

      varying float vSeed;
      varying float vMix;
      varying float vViewDist;
      varying vec3 vWorldPos;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv) * 2.0;
        if (dist > 1.0) discard;

        float core = smoothstep(0.62, 0.0, dist);
        float halo = smoothstep(1.0, 0.15, dist);
        float pulse = mix(1.0, 0.72 + 0.28 * sin(uTime * 3.4 + vSeed * 4.0), uGlow);

        vec2 relXZ = abs(vWorldPos.xz - uAnchor.xz);
        float edgeFade = (1.0 - smoothstep(uHalfSpan * 0.65, uHalfSpan * 0.98, relXZ.x))
                       * (1.0 - smoothstep(uHalfSpan * 0.65, uHalfSpan * 0.98, relXZ.y));
        float nearFade = smoothstep(0.6, 2.2, vViewDist);

        float shape = mix(halo * 0.85, halo * 0.45 + core * 0.78, uGlow);
        float alpha = shape * uOpacity * pulse * edgeFade * nearFade;
        if (alpha < 0.005) discard;

        vec3 baseCol = mix(uColorA, uColorB, vMix);
        vec3 hotCol = mix(baseCol, vec3(1.0, 0.98, 0.92), core * uGlow * 0.65);
        gl_FragColor = vec4(hotCol, alpha);
      }
    `,
  });

  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.frustumCulled = false;
  motePoints.renderOrder = 4;
  scene.add(motePoints);

  // Pre-allocated smooth runtime state (zero heap allocations in update loop)
  const targetFogTint = new THREE.Color(DEFAULT_PROFILE.fogTintHex);
  const targetMistA = new THREE.Color(DEFAULT_PROFILE.mistColorHex);
  const targetMistB = new THREE.Color(DEFAULT_PROFILE.mistSecondaryHex);
  const targetMoteA = new THREE.Color(DEFAULT_PROFILE.moteColorAHex);
  const targetMoteB = new THREE.Color(DEFAULT_PROFILE.moteColorBHex);
  const outFogTint = new THREE.Color(DEFAULT_PROFILE.fogTintHex);

  let curWindX = DEFAULT_PROFILE.windX;
  let curWindZ = DEFAULT_PROFILE.windZ;
  let curRise = DEFAULT_PROFILE.riseSpeed;
  let curMistSpeed = DEFAULT_PROFILE.mistSpeed;
  let curFlutterAmp = DEFAULT_PROFILE.flutterAmp;
  let curFlutterFreq = DEFAULT_PROFILE.flutterFreq;
  let curFogDensity = DEFAULT_PROFILE.fogDensity;
  let curFogMix = DEFAULT_PROFILE.fogMix;

  const update = (
    zoneName: string,
    timeOfDay: TimeOfDay,
    isRaining: boolean,
    elapsed: number,
    delta: number,
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    pixelRatio: number
  ): ZoneWeatherUpdateResult => {
    const profile = ZONE_WEATHER_PROFILES[zoneName] || DEFAULT_PROFILE;
    const smooth = 1 - Math.exp(-2.1 * delta);

    const isNight = timeOfDay === 'night';
    const isSunset = timeOfDay === 'sunset';

    targetFogTint.setHex(isNight ? profile.fogTintNightHex : profile.fogTintHex);
    if (isSunset && !isNight) {
      targetFogTint.offsetHSL(-0.02, 0.04, -0.04);
    }

    targetMistA.setHex(profile.mistColorHex);
    targetMistB.setHex(profile.mistSecondaryHex);
    targetMoteA.setHex(profile.moteColorAHex);
    targetMoteB.setHex(profile.moteColorBHex);

    if (isNight) {
      targetMistA.multiplyScalar(0.56);
      targetMistB.multiplyScalar(0.56);
    } else if (isSunset) {
      targetMistA.multiplyScalar(0.86);
      targetMistB.multiplyScalar(0.86);
    }

    const rainMistBoost = isRaining ? 0.08 : 0;
    const rainFogBoost = isRaining ? 0.003 : 0;
    const nightMoteBoost =
      isNight && profile.moteGlow > 0.65 ? 1.15 : isRaining && profile.moteGlow > 0.65 ? 0.72 : 1.0;

    outFogTint.lerp(targetFogTint, smooth);
    mistUniforms.uColorA.value.lerp(targetMistA, smooth);
    mistUniforms.uColorB.value.lerp(targetMistB, smooth);
    moteUniforms.uColorA.value.lerp(targetMoteA, smooth);
    moteUniforms.uColorB.value.lerp(targetMoteB, smooth);

    mistUniforms.uOpacity.value = THREE.MathUtils.damp(
      mistUniforms.uOpacity.value,
      Math.min(0.45, profile.mistOpacity + rainMistBoost),
      2.2,
      delta
    );
    mistUniforms.uBaseSize.value = THREE.MathUtils.damp(
      mistUniforms.uBaseSize.value,
      profile.mistSize,
      2.2,
      delta
    );
    mistUniforms.uPixelRatio.value = pixelRatio;
    mistUniforms.uTime.value = elapsed;
    mistUniforms.uAnchor.value.set(anchorX, anchorY, anchorZ);

    moteUniforms.uOpacity.value = THREE.MathUtils.damp(
      moteUniforms.uOpacity.value,
      Math.min(0.95, profile.moteOpacity * nightMoteBoost),
      2.2,
      delta
    );
    moteUniforms.uBaseSize.value = THREE.MathUtils.damp(
      moteUniforms.uBaseSize.value,
      profile.moteSize,
      2.2,
      delta
    );
    moteUniforms.uGlow.value = THREE.MathUtils.damp(
      moteUniforms.uGlow.value,
      profile.moteGlow,
      2.2,
      delta
    );
    moteUniforms.uPixelRatio.value = pixelRatio;
    moteUniforms.uTime.value = elapsed;
    moteUniforms.uAnchor.value.set(anchorX, anchorY, anchorZ);

    curWindX = THREE.MathUtils.damp(curWindX, profile.windX + (isRaining ? 1.8 : 0), 2.4, delta);
    curWindZ = THREE.MathUtils.damp(curWindZ, profile.windZ + (isRaining ? 0.7 : 0), 2.4, delta);
    curRise = THREE.MathUtils.damp(curRise, profile.riseSpeed, 2.4, delta);
    curMistSpeed = THREE.MathUtils.damp(curMistSpeed, profile.mistSpeed, 2.0, delta);
    curFlutterAmp = THREE.MathUtils.damp(curFlutterAmp, profile.flutterAmp, 2.2, delta);
    curFlutterFreq = THREE.MathUtils.damp(curFlutterFreq, profile.flutterFreq, 2.2, delta);
    curFogDensity = THREE.MathUtils.damp(curFogDensity, profile.fogDensity + rainFogBoost, 1.6, delta);
    curFogMix = THREE.MathUtils.damp(curFogMix, isRaining ? Math.max(0.2, profile.fogMix * 0.75) : profile.fogMix, 1.8, delta);

    // Update ground-hugging mist puffs
    const mistArr = mistPosAttr.array as Float32Array;
    const windDirX = Math.abs(curWindX) > 0.05 ? curWindX * 0.28 : 0.35;
    const windDirZ = Math.abs(curWindZ) > 0.05 ? curWindZ * 0.28 : 0.2;
    for (let i = 0; i < MIST_COUNT; i++) {
      const idx = i * 3;
      const seed = mistSeeds[i];
      const swirlX = Math.cos(elapsed * 0.32 + seed) * curMistSpeed * 0.45;
      const swirlZ = Math.sin(elapsed * 0.28 + seed * 1.3) * curMistSpeed * 0.45;

      const wx = wrapCoord(mistArr[idx] + (windDirX * curMistSpeed + swirlX) * delta, anchorX, MIST_SPAN);
      const wz = wrapCoord(mistArr[idx + 2] + (windDirZ * curMistSpeed + swirlZ) * delta, anchorZ, MIST_SPAN);
      const groundY = groundHeightAt(wx, wz);
      const wy = groundY + mistHeightOffsets[i] + Math.sin(elapsed * 0.65 + seed) * 0.22;

      mistArr[idx] = wx;
      mistArr[idx + 1] = wy;
      mistArr[idx + 2] = wz;
    }
    mistPosAttr.needsUpdate = true;

    // Update ambient weather motes (volcanic embers, desert sand, forest spores, water spray)
    const moteArr = motePosAttr.array as Float32Array;
    const minMoteY = anchorY - 2.5;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const idx = i * 3;
      const seed = moteSeeds[i];
      const sizeScale = moteSizes[i];

      const flutterX = Math.sin(elapsed * curFlutterFreq + seed * 3.1) * curFlutterAmp;
      const flutterZ = Math.cos(elapsed * curFlutterFreq * 0.87 + seed * 2.3) * curFlutterAmp;
      const speedScale = 0.75 + sizeScale * 0.42;

      const wx = wrapCoord(
        moteArr[idx] + (curWindX * speedScale + flutterX) * delta,
        anchorX,
        MOTE_SPAN_XZ
      );
      const wz = wrapCoord(
        moteArr[idx + 2] + (curWindZ * speedScale + flutterZ) * delta,
        anchorZ,
        MOTE_SPAN_XZ
      );

      let wy =
        moteArr[idx + 1] +
        (curRise * speedScale + Math.sin(elapsed * 1.6 + seed * 5.0) * 0.18) * delta;
      const groundFloor = Math.max(minMoteY, groundHeightAt(wx, wz) + 0.15);
      const ceiling = groundFloor + MOTE_SPAN_Y;

      if (wy < groundFloor) {
        wy = ceiling - Math.random() * 1.2;
      } else if (wy > ceiling) {
        wy = groundFloor + Math.random() * 1.2;
      }

      moteArr[idx] = wx;
      moteArr[idx + 1] = wy;
      moteArr[idx + 2] = wz;
    }
    motePosAttr.needsUpdate = true;

    return {
      fogDensity: curFogDensity,
      fogTint: outFogTint,
      fogMix: curFogMix,
    };
  };

  const dispose = () => {
    mistGeo.dispose();
    mistMat.dispose();
    moteGeo.dispose();
    moteMat.dispose();
  };

  return {
    mistPoints,
    motePoints,
    update,
    dispose,
  };
}
