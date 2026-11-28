import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TimeOfDay } from '../types/game';
import {
  createCastleKeep,
  createDesertColossus,
  createGreatDekuTree,
  createHorseEpona,
  createLinkHouse,
  createRanchBarn,
  createShadowMausoleum,
  createSimpleHouse,
  createTempleOfTime,
  createTorch,
  createWindmill,
  createWoodenBridge,
} from './models';
import { groundHeightAt, terrainHeightAt, WATER_LEVEL } from './terrain';
import { GameTextures } from './textures';
import { createZoneWeatherSystem, ZoneWeatherSystem } from './weatherSystem';

export type WorldCollider =
  | { type: 'circle'; x: number; z: number; r: number }
  | { type: 'box'; minX: number; maxX: number; minZ: number; maxZ: number };

export interface WorldEnvironment {
  sunLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  skyMat: THREE.ShaderMaterial;
  waterUniforms: { uTime: { value: number } };
  waterfallUniforms: { uTime: { value: number } };
  torches: { light: THREE.PointLight | null; flame: THREE.Mesh; baseIntensity: number }[];
  fireflies: THREE.Points;
  rainSystem: THREE.Points;
  stars: THREE.Points;
  sunDisc: THREE.Mesh;
  templeLight: THREE.PointLight;
  sunbeams: THREE.Mesh[];
  windmillBlades: THREE.Group;
  eponaGroup: THREE.Group;
  cubeCamera: THREE.CubeCamera | null;
  colliders: WorldCollider[];
  weatherSystem: ZoneWeatherSystem;
  setAtmosphere: (
    timeOfDay: TimeOfDay,
    isRaining: boolean,
    elapsed: number,
    delta: number,
    px?: number,
    py?: number,
    pz?: number,
    zoneName?: string
  ) => void;
  updateReflections: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, px: number, py: number, pz: number) => void;
  dispose: () => void;
}

export function buildHyruleWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  textures: GameTextures,
  isSoftwareGl: boolean
): WorldEnvironment {
  // Studio PBR Environment Reflection + Dynamic Real-Time CubeCamera on GPU
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.65;
  pmremGenerator.dispose();

  let cubeRenderTarget: THREE.WebGLCubeRenderTarget | null = null;
  let cubeCamera: THREE.CubeCamera | null = null;
  if (!isSoftwareGl) {
    cubeRenderTarget = new THREE.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    cubeCamera = new THREE.CubeCamera(0.5, 380, cubeRenderTarget);
    scene.add(cubeCamera);
  }

  // Horizon Fog (subtle so distant Death Mountain & Temple of Time stay grand)
  const fog = new THREE.FogExp2(0x8fd3f4, 0.0042);
  scene.fog = fog;

  // Sky Dome Shader
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x2574d9) },
    uHorizonColor: { value: new THREE.Color(0x9ee0ff) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(360, 24, 16), skyMat);
  scene.add(skyDome);

  // Sun / Moon Disc
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
  );
  sunDisc.position.set(85, 110, -165);
  sunDisc.lookAt(0, 0, 0);
  scene.add(sunDisc);

  // Starfield (visible at sunset/night)
  const starCount = 450;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 310;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 20;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.4,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Lighting Rig (Warm Sun Key + Cool Hemisphere Fill + Rim Bounce Light)
  const hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x3b5c2c, 0.78);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d0, 1.9);
  sunLight.position.set(34, 52, 24);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  const d = 28;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 140;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.024;
  sunLight.shadow.radius = 1.8;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Global-Illumination-style Rim/Bounce Light from opposite horizon
  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
  rimLight.position.set(-34, 24, -40);
  scene.add(rimLight);

  // Sculpted Terrain Mesh (320 x 320 across 128 x 128 vertices)
  const terrainGeo = new THREE.PlaneGeometry(320, 320, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = terrainHeightAt(x, z);
    posAttr.setY(i, y);

    const radial = Math.hypot(x, z);
    const goronDist = Math.hypot(x - 94, z + 32);
    const kakarikoDist = Math.hypot(x - 54, z + 26);
    const templeDist = Math.max(Math.abs(x), Math.abs(z + 98));
    const marketDist = Math.max(Math.abs(x), Math.abs(z + 48));
    const onRamp = Math.abs(x) < 4.8 && z >= -90 && z <= -64;
    const kokiriDist = Math.hypot(x + 56, z - 72);
    const gerudoDist = Math.hypot(x + 96, z + 54);
    const shadowDist = Math.hypot(x - 68, z - 52);

    if (radial > 125) {
      c.setHex(0x636661);
    } else if (y < WATER_LEVEL + 0.18) {
      c.setHex(0xd4be8d);
    } else if (templeDist < 16 || marketDist < 16 || onRamp || Math.hypot(x + 28, z + 74) < 16) {
      c.setHex(0xc2bcac);
    } else if (goronDist < 19) {
      c.setHex(0x8c5542);
    } else if (gerudoDist < 28) {
      c.setHex(0xdcb878);
    } else if (shadowDist < 20) {
      c.setHex(0x524b60);
    } else if (kakarikoDist < 18) {
      c.setHex(0xa3a172);
    } else if (kokiriDist < 34) {
      c.setHex(0x4ca84a);
    } else {
      c.setHex(0x88d46c);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.04,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Mirror-Glossy Reflective Water Surface (covering rivers, Zora's Domain, and Lake Hylia)
  const waterUniforms = { uTime: { value: 0 } };
  const waterGeo = new THREE.PlaneGeometry(290, 290, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5c6,
    roughness: 0.06,
    metalness: 0.72,
    envMap: cubeRenderTarget ? cubeRenderTarget.texture : envTex,
    envMapIntensity: 1.65,
    transparent: true,
    opacity: 0.85,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(position.x * 0.7 + uTime * 2.3) * 0.045
                        + cos(position.z * 0.6 - uTime * 1.9) * 0.045;`
      );
  };
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Zora's Domain Waterfall Column at (74, 5.2, -88)
  const waterfallUniforms = { uTime: { value: 0 } };
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  waterfallMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterfallUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec2 vWaterfallUv;`
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
         vWaterfallUv = uv;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         varying vec2 vWaterfallUv;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float streak = sin(vWaterfallUv.x * 28.0) * 0.15 + sin((vWaterfallUv.y + uTime * 1.8) * 18.0) * 0.2;
         diffuseColor.rgb += vec3(streak * 0.35 + 0.15);`
      );
  };
  const waterfall = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 4.1, 13, 12, 1, true, -0.8, 1.6),
    waterfallMat
  );
  waterfall.position.set(74, 5.6, -88);
  waterfall.rotation.y = -0.65;
  scene.add(waterfall);

  const colliders: WorldCollider[] = [];

  // Zora Waterfall cliff collider
  colliders.push({ type: 'circle', x: 74, z: -88, r: 4.1 });

  // 1. Temple of Time at (0, 3.4, -98)
  const temple = createTempleOfTime(textures);
  temple.position.set(0, 3.4, -98);
  scene.add(temple);

  colliders.push({ type: 'box', minX: -8.55, maxX: 8.55, minZ: -105.85, maxZ: -104.55 });
  [
    [-7.5, -5.5],
    [7.5, -5.5],
    [-7.5, 0.5],
    [7.5, 0.5],
    [-7.5, 6.5],
    [7.5, 6.5],
  ].forEach(([cx, cz]) => {
    const wz = cz - 98;
    colliders.push({
      type: 'box',
      minX: cx - 0.78,
      maxX: cx + 0.78,
      minZ: wz - 0.78,
      maxZ: wz + 0.78,
    });
  });
  colliders.push({ type: 'circle', x: 0, z: -100.5, r: 1.58 });

  const templeLight = new THREE.PointLight(0x60a5fa, 1.45, 16, 1.6);
  templeLight.position.set(0, 6.2, -100);
  scene.add(templeLight);

  // 2. Hyrule Castle Keep (-28, -86) & Castle Market Square (0, -48)
  const castleKeep = createCastleKeep(textures);
  castleKeep.position.set(-28, groundHeightAt(-28, -86), -86);
  scene.add(castleKeep);
  colliders.push({ type: 'box', minX: -33.8, maxX: -22.2, minZ: -90.4, maxZ: -81.6 });

  // Market Fountain centerpiece at (0, -48)
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0xcbd5e1, roughness: 0.72 });
  const fountainRim = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.9, 12), stoneMat);
  fountainRim.position.set(0, groundHeightAt(0, -48) + 0.45, -48);
  fountainRim.castShadow = true;
  const fountainPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.5, 10), stoneMat);
  fountainPillar.position.set(0, groundHeightAt(0, -48) + 1.25, -48);
  scene.add(fountainRim, fountainPillar);
  colliders.push({ type: 'circle', x: 0, z: -48, r: 2.25 });

  // Market Cottages / Townhouses
  [
    { x: -12, z: -44, rot: 0.9, roof: 0xb91c1c },
    { x: 12, z: -44, rot: -0.9, roof: 0x1d4ed8 },
    { x: -12, z: -55, rot: 1.4, roof: 0xb45309 },
    { x: 12, z: -55, rot: -1.4, roof: 0x15803d },
  ].forEach((mh) => {
    const house = createSimpleHouse(textures, mh.roof);
    house.position.set(mh.x, groundHeightAt(mh.x, mh.z), mh.z);
    house.rotation.y = mh.rot;
    scene.add(house);
    colliders.push({ type: 'box', minX: mh.x - 2.3, maxX: mh.x + 2.3, minZ: mh.z - 2.2, maxZ: mh.z + 2.2 });
  });

  // 3. Kokiri Village: Link's House (-36, 58) & Kokiri Huts + Great Deku Tree (-76, 86)
  const linkHouse = createLinkHouse(textures);
  linkHouse.position.set(-36, groundHeightAt(-36, 58), 58);
  scene.add(linkHouse);
  colliders.push({ type: 'box', minX: -38.45, maxX: -33.55, minZ: 55.55, maxZ: 60.45 });

  [
    { x: -49, z: 57, rot: 0.4, roof: 0x15803d },
    { x: -50, z: 71, rot: 1.1, roof: 0x166534 },
  ].forEach((kh) => {
    const hut = createSimpleHouse(textures, kh.roof);
    hut.position.set(kh.x, groundHeightAt(kh.x, kh.z), kh.z);
    hut.rotation.y = kh.rot;
    scene.add(hut);
    colliders.push({ type: 'box', minX: kh.x - 2.3, maxX: kh.x + 2.3, minZ: kh.z - 2.2, maxZ: kh.z + 2.2 });
  });

  const dekuTree = createGreatDekuTree(textures);
  const dekuRotY = 0.72;
  dekuTree.position.set(-76, groundHeightAt(-76, 86) - 0.1, 86);
  dekuTree.rotation.y = dekuRotY;
  scene.add(dekuTree);
  colliders.push({ type: 'circle', x: -76, z: 86, r: 5.25 });
  for (let i = 0; i < 7; i++) {
    const localAngle = (i / 7) * Math.PI * 2 + 0.3;
    const worldAngle = localAngle - dekuRotY;
    colliders.push({
      type: 'circle',
      x: -76 + Math.cos(worldAngle) * 4.6,
      z: 86 + Math.sin(worldAngle) * 4.6,
      r: 1.55,
    });
  }
  colliders.push({
    type: 'circle',
    x: -76 + Math.sin(dekuRotY) * 3.85,
    z: 86 + Math.cos(dekuRotY) * 3.85,
    r: 1.88,
  });

  // 4. Lon Lon Ranch (0, 42): Barn, Corral Fence Posts & Epona!
  const barn = createRanchBarn(textures);
  barn.position.set(0, groundHeightAt(0, 32), 32);
  scene.add(barn);
  colliders.push(
    { type: 'box', minX: -3.7, maxX: 3.7, minZ: 28.8, maxZ: 35.2 },
    { type: 'circle', x: 4.5, z: 30.8, r: 1.55 }
  );

  const eponaGroup = createHorseEpona();
  eponaGroup.position.set(4.5, groundHeightAt(4.5, 44), 44);
  eponaGroup.rotation.y = -0.6;
  scene.add(eponaGroup);
  colliders.push({ type: 'circle', x: 4.5, z: 44, r: 1.1 });

  // Corral wooden fence posts around Lon Lon Ranch (leaving North & South openings)
  const woodFenceMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x92400e, roughness: 0.8 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const fx = Math.sin(ang) * 12.2;
    const fz = 44 + Math.cos(ang) * 10.5;
    if (Math.abs(fx) < 2.8) continue; // North/South gateways open
    const fy = groundHeightAt(fx, fz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.45), woodFenceMat);
    post.position.set(fx, fy + 0.65, fz);
    post.castShadow = true;
    scene.add(post);
    colliders.push({ type: 'circle', x: fx, z: fz, r: 0.55 });
  }

  // 5. Kakariko Village (54, -26) & Rotating Windmill
  const windmill = createWindmill(textures);
  windmill.group.position.set(58, groundHeightAt(58, -32), -32);
  windmill.group.rotation.y = -0.65;
  scene.add(windmill.group);
  colliders.push({ type: 'circle', x: 58, z: -32, r: 2.75 });

  [
    { x: 45, z: -20, rot: 0.4, roof: 0x7c2d12 },
    { x: 56, z: -17, rot: -0.35, roof: 0x475569 },
    { x: 46, z: -34, rot: 0.8, roof: 0x92400e },
  ].forEach((kh) => {
    const house = createSimpleHouse(textures, kh.roof);
    house.position.set(kh.x, groundHeightAt(kh.x, kh.z), kh.z);
    house.rotation.y = kh.rot;
    scene.add(house);
    colliders.push({ type: 'box', minX: kh.x - 2.3, maxX: kh.x + 2.3, minZ: kh.z - 2.2, maxZ: kh.z + 2.2 });
  });

  // 6. Kakariko Graveyard & Shadow Mausoleum (72, 56) + 12 Tombstones
  const mausoleum = createShadowMausoleum(textures);
  mausoleum.position.set(72, groundHeightAt(72, 56), 56);
  mausoleum.rotation.y = -Math.PI * 0.75;
  scene.add(mausoleum);
  colliders.push({ type: 'circle', x: 72, z: 56, r: 3.7 });

  const tombGeo = new THREE.BoxGeometry(0.85, 1.45, 0.35);
  tombGeo.translate(0, 0.72, 0);
  const tombMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0x64748b, roughness: 0.85 });
  const tombCoords: [number, number][] = [
    [60, 44], [64, 44], [68, 44],
    [60, 49], [64, 49], [74, 46],
    [60, 54], [64, 54], [76, 51],
  ];
  tombCoords.forEach(([tx, tz]) => {
    const tomb = new THREE.Mesh(tombGeo, tombMat);
    tomb.position.set(tx, groundHeightAt(tx, tz), tz);
    tomb.castShadow = true;
    scene.add(tomb);
    colliders.push({ type: 'box', minX: tx - 0.55, maxX: tx + 0.55, minZ: tz - 0.35, maxZ: tz + 0.35 });
  });

  // 7. Gerudo Desert Colossus (-108, -56) & Gerudo Gorge Wooden Bridge (-58, -32)
  const colossus = createDesertColossus(textures);
  colossus.position.set(-108, groundHeightAt(-108, -56), -56);
  colossus.rotation.y = Math.PI * 0.38;
  scene.add(colossus);
  colliders.push({ type: 'circle', x: -108, z: -56, r: 5.5 });

  // Main Hyrule Wooden Arch Bridge at (0, 4.0)
  const bridge = createWoodenBridge(textures);
  bridge.position.set(0, 0, 4.0);
  scene.add(bridge);
  colliders.push(
    { type: 'box', minX: -4.72, maxX: 4.72, minZ: 1.52, maxZ: 1.82 },
    { type: 'box', minX: -4.72, maxX: 4.72, minZ: 6.18, maxZ: 6.48 }
  );

  // Gerudo Gorge Bridge Deck & Side Railings at (-58, -32)
  const gerudoDeck = new THREE.Mesh(
    new THREE.BoxGeometry(13.0, 0.3, 4.4),
    new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x8b5a2b, roughness: 0.78 })
  );
  gerudoDeck.position.set(-58, 1.54, -32);
  gerudoDeck.castShadow = true;
  gerudoDeck.receiveShadow = true;
  scene.add(gerudoDeck);
  [-34.1, -29.9].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.8, 0.25), woodFenceMat);
    rail.position.set(-58, 2.05, rz);
    scene.add(rail);
  });
  colliders.push(
    { type: 'box', minX: -64.5, maxX: -51.5, minZ: -34.35, maxZ: -33.95 },
    { type: 'box', minX: -64.5, maxX: -51.5, minZ: -30.05, maxZ: -29.65 }
  );

  // Lake Hylia Wooden Pier Deck & Railings (-66, 16) + Water Temple Obelisk (-86, 16)
  const pierDeck = new THREE.Mesh(
    new THREE.BoxGeometry(24.5, 0.26, 3.4),
    new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x8b5a2b, roughness: 0.78 })
  );
  pierDeck.position.set(-66.2, 0.78, 16);
  pierDeck.receiveShadow = true;
  scene.add(pierDeck);
  colliders.push(
    { type: 'box', minX: -78.5, maxX: -54.0, minZ: 14.05, maxZ: 14.35 },
    { type: 'box', minX: -78.5, maxX: -54.0, minZ: 17.65, maxZ: 17.95 }
  );

  const waterShrine = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.5, 4.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 })
  );
  waterShrine.position.set(-87, groundHeightAt(-87, 16) + 2.2, 16);
  waterShrine.castShadow = true;
  scene.add(waterShrine);
  colliders.push({ type: 'circle', x: -87, z: 16, r: 1.65 });

  // Torches flanking Temple Entrance, Market & Kokiri Bridge (2 dynamic PointLights + emissive flames)
  const torches: { light: THREE.PointLight | null; flame: THREE.Mesh; baseIntensity: number }[] = [];
  const torchCoords: [number, number][] = [
    [-4.8, -87.5],
    [4.8, -87.5],
    [-4.8, -64.5],
    [4.8, -64.5],
    [-5.5, 1.2],
    [-5.5, 6.8],
    [-33.0, 61.5],
    [48.5, -26.5],
  ];
  torchCoords.forEach(([tx, tz], idx) => {
    const t = createTorch(idx === 2 || idx === 3);
    const ty = groundHeightAt(tx, tz);
    t.group.position.set(tx, ty, tz);
    scene.add(t.group);
    torches.push({ light: t.light, flame: t.flame, baseIntensity: 4.5 });
    colliders.push({ type: 'circle', x: tx, z: tz, r: 0.44 });
  });

  // Instanced Forest Trees (Kokiri Forest, Lost Woods, Hyrule Field copses, and Outer Perimeter)
  const treePositions: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const rad = 116 + (i % 4) * 4.5;
    treePositions.push({
      x: Math.cos(angle) * rad,
      z: Math.sin(angle) * rad,
      s: 1.0 + (i % 5) * 0.14,
    });
  }
  // Kokiri Forest & Lost Woods + Hyrule Field decorative copses
  [
    [-30, 52], [-42, 48], [-54, 52], [-58, 66], [-40, 74], [-58, 78],
    [-64, 92], [-72, 72], [-86, 76], [-88, 94], [-68, 96], [-54, 86],
    [22, 18], [34, 24], [-22, 22], [-34, -12], [28, -8], [42, 42],
    [-40, -70], [-42, -88], [18, -72], [22, -94], [52, -52], [44, 62],
  ].forEach(([tx, tz], idx) => {
    treePositions.push({ x: tx, z: tz, s: 0.92 + (idx % 4) * 0.14 });
  });

  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.72, 4.2, 7);
  trunkGeo.translate(0, 2.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.bark,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.88,
  });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const crownGeo = new THREE.ConeGeometry(2.8, 5.4, 8);
  crownGeo.translate(0, 5.6, 0);
  const crownMat = new THREE.MeshStandardMaterial({
    map: textures.leafCanopy,
    color: 0xffffff,
    roughness: 0.78,
  });
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  crownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  treePositions.forEach((tp, idx) => {
    const ty = terrainHeightAt(tp.x, tp.z);
    dummy.position.set(tp.x, ty - 0.1, tp.z);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setMatrixAt(idx, dummy.matrix);
    colliders.push({ type: 'circle', x: tp.x, z: tp.z, r: 0.84 * tp.s });

    tint.setHSL(0.32 + ((idx % 5) - 2) * 0.015, 0.56, 0.34 + (idx % 3) * 0.04);
    crownInst.setColorAt(idx, tint);
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst, crownInst);

  // Instanced Hyrule Boulders (Death Mountain Volcanic Crag, Gerudo Canyon, Outer Cliffs)
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.stone,
    normalMap: textures.stoneNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.82,
  });
  const rockCount = 54;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + 0.25;
    let rx: number;
    let rz: number;
    if (i < 16) {
      // Death Mountain rim
      rx = 94 + Math.cos(a) * 14.5;
      rz = -32 + Math.sin(a) * 14.5;
    } else if (i < 28) {
      // Gerudo Desert dunes/rocks
      rx = -96 + Math.cos(a) * 19;
      rz = -54 + Math.sin(a) * 19;
    } else {
      // Hyrule outer cliffs
      const r = 108 + (i % 4) * 4;
      rx = Math.cos(a) * r;
      rz = Math.sin(a) * r;
    }
    const ry = terrainHeightAt(rx, rz);
    dummy.position.set(rx, ry + 0.35, rz);
    dummy.rotation.set(i * 0.5, i * 1.3, 0);
    const rs = 0.85 + (i % 4) * 0.38;
    dummy.scale.set(rs * 1.2, rs * 0.8, rs);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    colliders.push({ type: 'circle', x: rx, z: rz, r: 1.28 * rs });
    tint.setHex(i < 16 ? 0x8b5542 : i < 28 ? 0xc29866 : 0x84877e);
    rockInst.setColorAt(i, tint);
  }
  rockInst.computeBoundingSphere();
  scene.add(rockInst);

  // Instanced Meadow Wildflowers across Hyrule Field & Kokiri
  const flowerCount = 220;
  const flowerGeo = new THREE.CylinderGeometry(0.18, 0.05, 0.14, 5);
  flowerGeo.translate(0, 0.08, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  let placed = 0;
  for (let i = 0; i < 420 && placed < flowerCount; i++) {
    const fx = Math.sin(i * 12.9898) * 92;
    const fz = Math.cos(i * 78.233) * 92;
    const fy = terrainHeightAt(fx, fz);
    if (fy > WATER_LEVEL + 0.38 && Math.hypot(fx, fz + 48) > 16 && Math.hypot(fx + 96, fz + 54) > 26) {
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, i, 0);
      dummy.scale.setScalar(0.9 + (i % 3) * 0.25);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(placed, dummy.matrix);
      const palette = [0xfef08a, 0xffffff, 0xf9a8d4, 0x93c5fd];
      tint.setHex(palette[placed % palette.length]);
      flowerInst.setColorAt(placed, tint);
      placed++;
    }
  }
  flowerInst.count = placed;
  flowerInst.computeBoundingSphere();
  scene.add(flowerInst);

  // Kokiri Fireflies / Fairy Spores
  const ffCount = 75;
  const ffPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 180;
    ffPos[i * 3 + 1] = 1.4 + Math.random() * 5.0;
    ffPos[i * 3 + 2] = (Math.random() - 0.5) * 180;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xd9f99d,
    size: 0.34,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);

  // Song of Storms Rain System
  const rainCount = 260;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 120;
    rainPos[i * 3 + 1] = Math.random() * 26;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.18,
    transparent: true,
    opacity: 0.55,
  });
  const rainSystem = new THREE.Points(rainGeo, rainMat);
  rainSystem.visible = false;
  rainSystem.frustumCulled = false;
  scene.add(rainSystem);

  // Zone-Reactive Dynamic Weather Particle System (Kokiri mist, Death Mountain volcanic embers/ash, Gerudo sand, etc.)
  const weatherSystem = createZoneWeatherSystem(scene, renderer.getPixelRatio());

  // Volumetric Sunbeam Shafts (Temple of Time + Great Deku Tree)
  const sunbeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.045,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sunbeams: THREE.Mesh[] = [];
  [
    [0, 8.8, -100.5, 2.8, 14],
    [-68, 7.6, 80, 3.2, 14],
  ].forEach(([bx, by, bz, r, h]) => {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r, h, 14, 1, true), sunbeamMat);
    beam.position.set(bx, by, bz);
    beam.rotation.z = -0.22;
    beam.rotation.x = 0.14;
    scene.add(beam);
    sunbeams.push(beam);
  });

  // Smooth atmosphere interpolation targets
  const targetTop = new THREE.Color(0x2574d9);
  const targetHorizon = new THREE.Color(0x9ee0ff);
  const targetSunColor = new THREE.Color(0xfff1d0);
  const targetHemiSky = new THREE.Color(0xa5d8ff);
  const targetHemiGround = new THREE.Color(0x3b5c2c);

  const setAtmosphere = (
    timeOfDay: TimeOfDay,
    isRaining: boolean,
    elapsed: number,
    delta: number,
    px = 0,
    py = 2,
    pz = 0,
    zoneName = 'Campina de Hyrule'
  ) => {
    waterUniforms.uTime.value = elapsed;
    waterfallUniforms.uTime.value = elapsed;
    windmill.blades.rotation.z = -elapsed * 0.95;
    eponaGroup.position.y = groundHeightAt(4.5, 44) + Math.abs(Math.sin(elapsed * 1.8)) * 0.03;
    sunbeamMat.opacity =
      timeOfDay === 'day' && !isRaining ? 0.045 : timeOfDay === 'sunset' ? 0.032 : 0.01;

    if (timeOfDay === 'day') {
      targetTop.setHex(isRaining ? 0x3b536b : 0x2574d9);
      targetHorizon.setHex(isRaining ? 0x798f9e : 0x9ee0ff);
      targetSunColor.setHex(isRaining ? 0xcad6e0 : 0xfff1d0);
      targetHemiSky.setHex(isRaining ? 0x8096a8 : 0xa5d8ff);
      targetHemiGround.setHex(0x3b5c2c);
      sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, isRaining ? 0.95 : 1.9, 2.5, delta);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, 0.78, 2.5, delta);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 0.45, 2.5, delta);
      starMat.opacity = THREE.MathUtils.damp(starMat.opacity, 0, 2.5, delta);
      (sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xfff3b0);
    } else if (timeOfDay === 'sunset') {
      targetTop.setHex(0x432359);
      targetHorizon.setHex(0xf97316);
      targetSunColor.setHex(0xff9e5e);
      targetHemiSky.setHex(0xfdba74);
      targetHemiGround.setHex(0x3a2a28);
      sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, 1.45, 2.5, delta);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, 0.62, 2.5, delta);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 0.38, 2.5, delta);
      starMat.opacity = THREE.MathUtils.damp(starMat.opacity, 0.35, 2.5, delta);
      (sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xfb923c);
    } else {
      targetTop.setHex(0x070d24);
      targetHorizon.setHex(0x1b2c54);
      targetSunColor.setHex(0x93c5fd);
      targetHemiSky.setHex(0x334e8c);
      targetHemiGround.setHex(0x111e18);
      sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, 0.6, 2.5, delta);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, 0.45, 2.5, delta);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 0.25, 2.5, delta);
      starMat.opacity = THREE.MathUtils.damp(starMat.opacity, 0.9, 2.5, delta);
      (sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xe2e8f0);
    }

    const weatherResult = weatherSystem.update(
      zoneName,
      timeOfDay,
      isRaining,
      elapsed,
      delta,
      px,
      py,
      pz,
      renderer.getPixelRatio()
    );

    const lerpAmt = 1 - Math.exp(-2.2 * delta);
    skyUniforms.uTopColor.value.lerp(targetTop, lerpAmt);
    skyUniforms.uHorizonColor.value.lerp(targetHorizon, lerpAmt);
    fog.color.copy(skyUniforms.uHorizonColor.value).lerp(weatherResult.fogTint, weatherResult.fogMix);
    fog.density = weatherResult.fogDensity;
    sunLight.color.lerp(targetSunColor, lerpAmt);
    hemiLight.color.lerp(targetHemiSky, lerpAmt);
    hemiLight.groundColor.lerp(targetHemiGround, lerpAmt);

    const torchMult = timeOfDay === 'night' ? 1.65 : timeOfDay === 'sunset' ? 1.25 : 0.65;
    torches.forEach((t, idx) => {
      const flicker = Math.sin(elapsed * 11 + idx * 2.1) * 0.14 + Math.cos(elapsed * 17 + idx) * 0.08;
      if (t.light) {
        t.light.intensity = t.baseIntensity * torchMult * (1 + flicker);
      }
      t.flame.scale.set(1 + flicker * 0.3, 1 + flicker * 0.5, 1 + flicker * 0.3);
    });

    ffMat.opacity = timeOfDay === 'night' ? 0.9 : timeOfDay === 'sunset' ? 0.72 : 0.4;
    fireflies.rotation.y = elapsed * 0.025;
    fireflies.position.y = Math.sin(elapsed * 1.1) * 0.25;

    rainSystem.visible = isRaining;
    if (isRaining) {
      rainSystem.position.set(px, 0, pz);
      const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rainCount; i++) {
        let ry = rAttr.getY(i) - delta * 26;
        if (ry < 0) ry = 26;
        rAttr.setY(i, ry);
      }
      rAttr.needsUpdate = true;
    }
  };

  const updateReflections = (
    r: THREE.WebGLRenderer,
    sc: THREE.Scene,
    px: number,
    py: number,
    pz: number
  ) => {
    if (!cubeCamera) return;
    waterMesh.visible = false;
    cubeCamera.position.set(px, Math.max(WATER_LEVEL + 1.5, py + 1.5), pz);
    cubeCamera.update(r, sc);
    waterMesh.visible = true;
  };

  return {
    sunLight,
    rimLight,
    hemiLight,
    skyMat,
    waterUniforms,
    waterfallUniforms,
    torches,
    fireflies,
    rainSystem,
    stars,
    sunDisc,
    templeLight,
    sunbeams,
    windmillBlades: windmill.blades,
    eponaGroup,
    cubeCamera,
    colliders,
    weatherSystem,
    setAtmosphere,
    updateReflections,
    dispose: () => {
      envTex.dispose();
      cubeRenderTarget?.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      crownGeo.dispose();
      crownMat.dispose();
      rockGeo.dispose();
      rockMat.dispose();
      flowerGeo.dispose();
      flowerMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      ffGeo.dispose();
      ffMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      skyMat.dispose();
      sunbeamMat.dispose();
      tombGeo.dispose();
      tombMat.dispose();
      weatherSystem.dispose();
    },
  };
}
