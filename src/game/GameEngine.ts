import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import {
  CameraSensitivity,
  DialogueState,
  DubLanguage,
  GameHudSnapshot,
  GameMode,
  MinimapEntity,
  OcarinaNoteId,
  OcarinaSongId,
  SwordTier,
  TimeOfDay,
  TunicTier,
} from '../types/game';
import {
  createBossModel,
  createChuChu,
  createClayPot,
  createDekuBaba,
  createGoldSkulltula,
  createGrassClump,
  createHeartPickup,
  createHeroModel,
  createNpcModel,
  createRupee,
  createSpiritualStone,
  createStalfos,
  createTempleGuardian,
  createTreasureChest,
  createWoodenSign,
  HeroRig,
  NpcKind,
} from '../three/models';
import {
  getZoneNameAt,
  groundHeightAt,
  isWaterAt,
  WATER_LEVEL,
  WORLD_PLAYABLE_RADIUS,
} from '../three/terrain';
import { createGameTextures, GameTextures } from '../three/textures';
import { buildHyruleWorld, WorldEnvironment } from '../three/worldBuilder';

const SAVE_KEY = 'hyrule_oot_save_v1';

// Pre-allocated zero-GC math helpers
const _vec3 = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

interface DialoguePage {
  speaker: string;
  text: string;
  localizationKey?: string;
}

interface EnemyEntity {
  id: string;
  name: string;
  kind:
    | 'baba'
    | 'stalfos'
    | 'chuchu'
    | 'guardian'
    | 'gohma'
    | 'dodongo'
    | 'barinade'
    | 'phantom_ganon'
    | 'volvagia'
    | 'morpha'
    | 'bongo'
    | 'twinrova'
    | 'ganondorf'
    | 'ganon_beast';
  mesh: THREE.Group;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  radius: number;
  attackRange: number;
  aggroRange: number;
  damage: number;
  state: 'idle' | 'chase' | 'windup' | 'attack' | 'stun' | 'dead';
  timer: number;
  hitFlash: number;
  isBoss?: boolean;
  stoneKey?: 'kokiri' | 'goron' | 'zora';
  medallionKey?: 'forest' | 'fire' | 'water' | 'shadow' | 'spirit';
  armObj?: THREE.Object3D;
  babaHeadObj?: THREE.Object3D;
  respawnTimer?: number;
}

interface NpcEntity {
  id: string;
  kind: NpcKind;
  name: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  yaw: number;
  visible: boolean;
  headObj?: THREE.Object3D;
  armLObj?: THREE.Object3D;
  armRObj?: THREE.Object3D;
}

interface PropDestructible {
  kind: 'pot' | 'grass';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  alive: boolean;
  respawnTimer: number;
}

interface PickupEntity {
  kind: 'rupee' | 'heart';
  value: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vy: number;
  age: number;
}

interface ChestEntity {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  rot: number;
  opened: boolean;
  openProgress: number;
  rewardText: string;
  rupees: number;
  heals: boolean;
  swordUpgrade?: SwordTier;
  tunicUpgrade?: TunicTier;
  heartContainer?: boolean;
  lidObj?: THREE.Object3D;
}

interface SkulltulaEntity {
  id: string;
  region: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  pivotObj?: THREE.Object3D;
}

interface StoneEntity {
  kind: 'kokiri' | 'goron' | 'zora';
  label: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  relicPivot?: THREE.Object3D;
  sealObj?: THREE.Object3D;
}

interface SignEntity {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  rot: number;
  speaker: string;
  text: string;
}

interface ParticleBurst {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SavedState {
  hp: number;
  maxHp: number;
  magic: number;
  rupees: number;
  swordTier: SwordTier;
  unlockedSwords?: SwordTier[];
  tunicTier?: TunicTier;
  unlockedTunics?: TunicTier[];
  collectedSkulltulas?: string[];
  stones: { kokiri: boolean; goron: boolean; zora: boolean };
  medallions: {
    light: boolean;
    forest: boolean;
    fire: boolean;
    water: boolean;
    shadow: boolean;
    spirit: boolean;
  };
  hasMasterSword: boolean;
  talkedDeku: boolean;
  talkedZelda: boolean;
  talkedSaria?: boolean;
  talkedDarunia?: boolean;
  talkedRuto?: boolean;
  talkedImpa?: boolean;
  talkedNabooru?: boolean;
  ganondorfSpawned: boolean;
  ganondorfDefeated: boolean;
  ganonBeastSpawned: boolean;
  ganonDefeated: boolean;
  enemiesDefeated: number;
  playTimeSeconds: number;
  timeOfDay: TimeOfDay;
  isRaining: boolean;
  px: number;
  pz: number;
  pYaw: number;
  openedChests: string[];
  deadBossIds: string[];
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: GameTextures;
  private world: WorldEnvironment;
  private hero: HeroRig;
  private zReticle: THREE.Group;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private reflectionRefreshTimer = 0.15;
  private disposed = false;
  private elapsed = 0;
  private lastHudEmit = 0;
  private autoSaveTimer = 0;
  private rotated90 = false;
  private particleGeo = new THREE.SphereGeometry(0.11, 5, 5);

  private onHudUpdate: (snapshot: GameHudSnapshot) => void;

  // Game Mode & Player Stats
  private mode: GameMode = 'title';
  private hp = 12; // 6 hearts
  private maxHp = 12;
  private magic = 100;
  private rupees = 0;
  private swordTier: SwordTier = 'training';
  private unlockedSwords: SwordTier[] = ['training'];
  private tunicTier: TunicTier = 'kokiri';
  private unlockedTunics: TunicTier[] = ['kokiri'];
  private stones = { kokiri: false, goron: false, zora: false };
  private medallions = {
    light: false,
    forest: false,
    fire: false,
    water: false,
    shadow: false,
    spirit: false,
  };
  private hasMasterSword = false;
  private talkedDeku = false;
  private talkedZelda = false;
  private talkedSaria = false;
  private talkedDarunia = false;
  private talkedRuto = false;
  private talkedImpa = false;
  private talkedNabooru = false;
  private ganondorfSpawned = false;
  private ganondorfDefeated = false;
  private ganonBeastSpawned = false;
  private ganonDefeated = false;
  private enemiesDefeated = 0;
  private playTimeSeconds = 0;
  private speedBoostTimer = 0;
  private timeOfDay: TimeOfDay = 'day';
  private isRaining = false;
  private dialogue: DialogueState | null = null;
  private dialogueQueue: DialoguePage[] = [];
  private dialogueTotalPages = 1;
  private dialoguePageIdx = 1;
  private talkingNpcId: string | null = null;
  private talkingToDeku = false;
  private webglError: string | null = null;

  // Opening Cutscene Timeline
  private introTimer = 0;
  private introPhase = -1;
  private introPhaseElapsed = 0;
  private introCaption: { speaker: string; text: string } | null = null;

  // Player Kinematics & Combat (starts outside Link's House in Vila Kokiri)
  private px = -36;
  private py = 0;
  private pz = 64.5;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private pYaw = Math.PI * 0.85;
  private grounded = true;
  private coyoteTimer = 0;
  private invulnTimer = 0;
  private rollTimer = 0;
  private readonly rollDuration = 0.5;
  private attackTimer = 0;
  private attackDuration = 0.25;
  private comboStep = 0;
  private comboResetTimer = 0;
  private spinCharging = false;
  private spinCharge = 0;
  private spinActiveTimer = 0;
  private isShielding = false;
  private walkCycle = 0;
  private ocarinaNoteTimer = 0;
  private ocarinaNoteTilt = 0;
  private stoneWarnTimer = 0;
  private hitIdsThisSwing = new Set<string>();

  // Camera & Targeting
  private camYaw = 0;
  private camPitch = 0.34;
  private camTargetYaw = 0;
  private camTargetPitch = 0.34;
  private camFocus = new THREE.Vector3(-36, 2.6, 64.5);
  private cameraPointerId: number | null = null;
  private isPointerDown = false;
  private pointerMoved = false;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lockedEnemyId: string | null = null;
  private resizeObserver: ResizeObserver | null = null;

  // Input State
  private keys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };

  // World Entities
  private enemies: EnemyEntity[] = [];
  private npcs: NpcEntity[] = [];
  private destructibles: PropDestructible[] = [];
  private pickups: PickupEntity[] = [];
  private chests: ChestEntity[] = [];
  private skulltulas: SkulltulaEntity[] = [];
  private stoneEntities: StoneEntity[] = [];
  private signs: SignEntity[] = [];
  private particles: ParticleBurst[] = [];

  constructor(container: HTMLElement, onHudUpdate: (snapshot: GameHudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    // Software WebGL Detection
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const initW = Math.max(1, container.clientWidth || window.innerWidth);
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(initW, initH);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.tabIndex = 0;
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, initW / initH, 0.1, 420);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createGameTextures(maxAniso);
    this.world = buildHyruleWorld(this.scene, this.renderer, this.textures, this.isSoftwareGl);

    // Hero & Navi
    this.hero = createHeroModel(this.textures);
    this.py = groundHeightAt(this.px, this.pz);
    this.hero.root.position.set(this.px, this.py, this.pz);
    this.hero.root.rotation.y = this.pYaw;
    this.scene.add(this.hero.root);

    this.hero.navi.position.set(this.px + 0.8, this.py + 2.1, this.pz);
    this.scene.add(this.hero.navi);

    // Z-Target 3D Reticle
    this.zReticle = this.createZReticle();
    this.zReticle.visible = false;
    this.scene.add(this.zReticle);

    // Populate Gameplay Entities
    this.spawnWorldEntities();

    if (!this.isSoftwareGl) {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.floor(initW * 0.5)),
          Math.max(1, Math.floor(initH * 0.5))
        ),
        0.18,
        0.35,
        0.94
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloomPass;
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud(true);
    this.tick();
  }

  public static hasSavedGame(): boolean {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  private createZReticle(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    for (let i = 0; i < 4; i++) {
      const tri = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3), mat);
      const a = (i * Math.PI) / 2;
      tri.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
      tri.lookAt(0, 0, 0);
      tri.rotateX(Math.PI / 2);
      g.add(tri);
    }
    return g;
  }

  private spawnWorldEntities(): void {
    // 1. Spiritual Stones
    const stonesSpec: {
      kind: 'kokiri' | 'goron' | 'zora';
      label: string;
      x: number;
      z: number;
    }[] = [
      { kind: 'kokiri', label: 'Esmeralda Kokiri', x: -66, z: 82 },
      { kind: 'goron', label: 'Rubi Goron', x: 96, z: -32 },
      { kind: 'zora', label: 'Safira Zora', x: 66, z: -82 },
    ];
    stonesSpec.forEach((sp) => {
      const mesh = createSpiritualStone(sp.kind, this.isSoftwareGl);
      const y = groundHeightAt(sp.x, sp.z);
      mesh.position.set(sp.x, y, sp.z);
      this.scene.add(mesh);
      this.stoneEntities.push({
        kind: sp.kind,
        label: sp.label,
        mesh,
        x: sp.x,
        y,
        z: sp.z,
        collected: false,
        relicPivot: mesh.getObjectByName('relicPivot'),
        sealObj: mesh.getObjectByName('stoneSeal'),
      });
    });

    // 2. 16 Treasure Chests (Swords, Tunics, Pieces of Heart, Rupees across all OoT regions)
    const chestSpecs: {
      id: string;
      x: number;
      z: number;
      rot: number;
      rewardText: string;
      rupees: number;
      heals: boolean;
      swordUpgrade?: SwordTier;
      tunicUpgrade?: TunicTier;
      heartContainer?: boolean;
    }[] = [
      {
        id: 'chest_kokiri_sword',
        x: -44,
        z: 58,
        rot: 0.4,
        rewardText:
          'Você obteve a Espada Kokiri! A lâmina dos guardiões da floresta dobra o seu poder de ataque!',
        rupees: 20,
        heals: true,
        swordUpgrade: 'kokiri',
      },
      {
        id: 'chest_kokiri_heart',
        x: -62,
        z: 90,
        rot: -0.7,
        rewardText:
          'Recipiente de Coração da Floresta encontrado! Sua vida máxima aumentou em +1 Coração!',
        rupees: 15,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_lost_woods_heart',
        x: -84,
        z: 78,
        rot: 1.0,
        rewardText:
          'Segredo dos Bosques Perdidos! +1 Coração Máximo e +30 Rupias para a aventura!',
        rupees: 30,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_lonlon',
        x: -6,
        z: 46,
        rot: 0.8,
        rewardText:
          'Tesouro do Rancho Lon Lon! +1 Coração Máximo e +25 Rupias para a jornada!',
        rupees: 25,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_field_bridge',
        x: 14,
        z: 14,
        rot: -0.6,
        rewardText: 'Baú da Ponte Real! Você guardou +30 Rupias brilhantes na bolsa!',
        rupees: 30,
        heals: false,
      },
      {
        id: 'chest_market',
        x: 6,
        z: -56,
        rot: -1.1,
        rewardText: 'Tesouro da Praça do Mercado! +40 Rupias e Corações restaurados!',
        rupees: 40,
        heals: true,
      },
      {
        id: 'chest_castle',
        x: -20,
        z: -78,
        rot: 0.5,
        rewardText:
          'Relíquia do Castelo de Hyrule! +1 Coração Máximo e +30 Rupias concedidas pela Família Real!',
        rupees: 30,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_temple_sanctuary',
        x: 8.2,
        z: -94,
        rot: -1.4,
        rewardText:
          'Oferenda Sagrada do Templo do Tempo! +1 Coração Máximo e +50 Rupias antigas!',
        rupees: 50,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_kakariko_windmill',
        x: 52,
        z: -32,
        rot: -0.4,
        rewardText:
          'Pedaço de Coração do Moinho! Sua vitalidade aumentou em +1 Coração Máximo!',
        rupees: 25,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_goron_tunic',
        x: 89,
        z: -24,
        rot: 0.4,
        rewardText:
          'Você obteve a Túnica Goron Vermelha! Ela resiste ao calor da montanha e reduz pela metade o dano dos chefões!',
        rupees: 35,
        heals: true,
        tunicUpgrade: 'goron',
      },
      {
        id: 'chest_goron_biggoron',
        x: 101,
        z: -36,
        rot: -1.4,
        rewardText:
          'Você forjou a lendária Espada Biggoron! Uma lâmina colossal com poder máximo de combate!',
        rupees: 50,
        heals: true,
        swordUpgrade: 'biggoron',
      },
      {
        id: 'chest_zora_tunic',
        x: 67,
        z: -68,
        rot: -0.6,
        rewardText:
          'Você obteve a Túnica Zora Azul! Permite atravessar rios e lagos na velocidade máxima!',
        rupees: 35,
        heals: true,
        tunicUpgrade: 'zora',
      },
      {
        id: 'chest_zora',
        x: 59,
        z: -82,
        rot: 0.9,
        rewardText:
          'Bênção do Domínio Zora! +1 Coração Máximo e +35 Rupias cristalinas!',
        rupees: 35,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_lake_hylia',
        x: -82,
        z: 20,
        rot: 1.2,
        rewardText:
          'Tesouro da Ilha do Lago Hylia! +1 Coração Máximo e +40 Rupias douradas!',
        rupees: 40,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_gerudo',
        x: -98,
        z: -62,
        rot: 0.7,
        rewardText:
          'Relíquia do Colosso do Deserto! +1 Coração Máximo e +50 Rupias do deserto!',
        rupees: 50,
        heals: true,
        heartContainer: true,
      },
      {
        id: 'chest_graveyard',
        x: 66,
        z: 62,
        rot: -0.9,
        rewardText:
          'Segredo do Mausoléu das Sombras! +1 Coração Máximo e +45 Rupias antigas!',
        rupees: 45,
        heals: true,
        heartContainer: true,
      },
    ];

    chestSpecs.forEach((cs) => {
      const mesh = createTreasureChest(this.textures);
      const y = groundHeightAt(cs.x, cs.z);
      mesh.position.set(cs.x, y, cs.z);
      mesh.rotation.y = cs.rot;
      this.scene.add(mesh);
      this.chests.push({
        id: cs.id,
        mesh,
        x: cs.x,
        y,
        z: cs.z,
        rot: cs.rot,
        opened: false,
        openProgress: 0,
        rewardText: cs.rewardText,
        rupees: cs.rupees,
        heals: cs.heals,
        swordUpgrade: cs.swordUpgrade,
        tunicUpgrade: cs.tunicUpgrade,
        heartContainer: cs.heartContainer,
        lidObj: mesh.getObjectByName('chestLid'),
      });
    });

    // 2B. 30 Gold Skulltula Tokens across all 12 regions of Hyrule
    const skulltulaSpecs: { id: string; region: string; x: number; z: number }[] = [
      { id: 'sk_1', region: 'Vila Kokiri', x: -48, z: 69 },
      { id: 'sk_2', region: 'Vila Kokiri', x: -34, z: 72 },
      { id: 'sk_3', region: 'Bosque Deku', x: -70, z: 94 },
      { id: 'sk_4', region: 'Bosque Deku', x: -83, z: 89 },
      { id: 'sk_5', region: 'Bosque Deku', x: -61, z: 74 },
      { id: 'sk_6', region: 'Rancho Lon Lon', x: 8, z: 49 },
      { id: 'sk_7', region: 'Rancho Lon Lon', x: -9, z: 38 },
      { id: 'sk_8', region: 'Campina de Hyrule', x: -22, z: 22 },
      { id: 'sk_9', region: 'Campina de Hyrule', x: 24, z: 18 },
      { id: 'sk_10', region: 'Campina de Hyrule', x: 22, z: -16 },
      { id: 'sk_11', region: 'Campina de Hyrule', x: -26, z: -12 },
      { id: 'sk_12', region: 'Mercado de Hyrule', x: -12, z: -46 },
      { id: 'sk_13', region: 'Mercado de Hyrule', x: 12, z: -52 },
      { id: 'sk_14', region: 'Castelo de Hyrule', x: -34, z: -72 },
      { id: 'sk_15', region: 'Castelo de Hyrule', x: -24, z: -84 },
      { id: 'sk_16', region: 'Templo do Tempo', x: -8.2, z: -94 },
      { id: 'sk_17', region: 'Templo do Tempo', x: 7.8, z: -104 },
      { id: 'sk_18', region: 'Vila Kakariko', x: 56, z: -18 },
      { id: 'sk_19', region: 'Vila Kakariko', x: 44, z: -33 },
      { id: 'sk_20', region: 'Cemitério das Sombras', x: 74, z: 48 },
      { id: 'sk_21', region: 'Cemitério das Sombras', x: 59, z: 60 },
      { id: 'sk_22', region: 'Montanha da Morte', x: 86, z: -38 },
      { id: 'sk_23', region: 'Montanha da Morte', x: 102, z: -26 },
      { id: 'sk_24', region: 'Montanha da Morte', x: 76, z: -24 },
      { id: 'sk_25', region: 'Domínio Zora', x: 54, z: -76 },
      { id: 'sk_26', region: 'Domínio Zora', x: 74, z: -66 },
      { id: 'sk_27', region: 'Lago Hylia', x: -88, z: 19 },
      { id: 'sk_28', region: 'Lago Hylia', x: -80, z: 13 },
      { id: 'sk_29', region: 'Vale Gerudo', x: -92, z: -62 },
      { id: 'sk_30', region: 'Vale Gerudo', x: -104, z: -48 },
    ];
    skulltulaSpecs.forEach((ss) => {
      const mesh = createGoldSkulltula();
      const y = groundHeightAt(ss.x, ss.z);
      mesh.position.set(ss.x, y, ss.z);
      this.scene.add(mesh);
      this.skulltulas.push({
        id: ss.id,
        region: ss.region,
        mesh,
        x: ss.x,
        y,
        z: ss.z,
        collected: false,
        pivotObj: mesh.getObjectByName('skulltulaPivot'),
      });
    });

    // 3. Wooden Signs across Hyrule
    const signSpecs = [
      {
        x: -32,
        z: 61,
        rot: -0.5,
        speaker: 'Placa da Vila Kokiri',
        text: 'Sudoeste: Bosque da Árvore Deku · Norte: Campina de Hyrule e Rancho Lon Lon. Pegue sua Espada Kokiri no baú próximo!',
      },
      {
        x: 3.5,
        z: 12,
        rot: -0.2,
        speaker: 'Placa da Campina de Hyrule',
        text: 'Norte: Mercado & Templo do Tempo · Noroeste: Castelo de Hyrule · Sul: Rancho Lon Lon · Leste: Vila Kakariko & Montanha da Morte.',
      },
      {
        x: -5,
        z: 34,
        rot: 0.25,
        speaker: 'Placa do Rancho Lon Lon',
        text: 'Bem-vindo ao Rancho Lon Lon! Converse com Malon e Talon perto do estábulo — e toque a Canção de Epona para correr pelos campos!',
      },
      {
        x: -5.2,
        z: -64,
        rot: 0.1,
        speaker: 'Inscrição do Templo do Tempo',
        text: 'Apenas quem portar as 3 Pedras Espirituais e entoar a Canção do Tempo abrirá o caminho da Espada Mestra.',
      },
      {
        x: 48,
        z: -22,
        rot: -0.7,
        speaker: 'Placa de Kakariko',
        text: 'Leste: Trilha da Montanha da Morte (Goron) · Norte: Domínio Zora · Sul: Cemitério das Sombras.',
      },
      {
        x: -49,
        z: -30,
        rot: 1.2,
        speaker: 'Aviso do Desfiladeiro Gerudo',
        text: 'Atravesse a ponte para o Vale Gerudo & Colosso do Deserto. Ao sul fica o cais do Lago Hylia!',
      },
    ];
    signSpecs.forEach((ss) => {
      const mesh = createWoodenSign(this.textures);
      const y = groundHeightAt(ss.x, ss.z);
      mesh.position.set(ss.x, y, ss.z);
      mesh.rotation.y = ss.rot;
      this.scene.add(mesh);
      this.signs.push({
        mesh,
        x: ss.x,
        y,
        z: ss.z,
        rot: ss.rot,
        speaker: ss.speaker,
        text: ss.text,
      });
    });

    // 4. Clay Pots & Cuttable Grass Clumps across regions
    const potCoords: [number, number][] = [
      [-34, 61],
      [-39, 60],
      [-48, 60],
      [2.5, 36],
      [-2.5, 36],
      [-6, -45],
      [6, -45],
      [52, -22],
      [53, -23.5],
      [84, -30],
      [63, -76],
      [-86, -54],
      [68, 48],
    ];
    potCoords.forEach(([px, pz]) => {
      const mesh = createClayPot();
      const y = groundHeightAt(px, pz);
      mesh.position.set(px, y, pz);
      this.scene.add(mesh);
      this.destructibles.push({
        kind: 'pot',
        mesh,
        x: px,
        y,
        z: pz,
        alive: true,
        respawnTimer: 0,
      });
    });

    const grassCoords: [number, number][] = [
      [-40, 68],
      [-42, 69],
      [-56, 75],
      [-60, 77],
      [-10, 18],
      [-11.5, 19],
      [10, 15],
      [11.5, 16],
      [8, 46],
      [-8, 41],
      [-14, -14],
      [16, -24],
      [42, -16],
      [43.5, -17.5],
      [-44, 14],
      [-45.5, 15.5],
      [-74, 21],
      [-75.5, 22],
      [62, 41],
      [64, 42.5],
    ];
    grassCoords.forEach(([gx, gz]) => {
      const mesh = createGrassClump();
      const y = groundHeightAt(gx, gz);
      mesh.position.set(gx, y, gz);
      this.scene.add(mesh);
      this.destructibles.push({
        kind: 'grass',
        mesh,
        x: gx,
        y,
        z: gz,
        alive: true,
        respawnTimer: 0,
      });
    });

    // 5. All 11 Story NPCs (Português Brasileiro!)
    const npcSpecs: {
      id: string;
      kind: NpcKind;
      name: string;
      x: number;
      z: number;
      yaw: number;
      visible?: boolean;
    }[] = [
      { id: 'npc_saria', kind: 'saria', name: 'Saria, Amiga Kokiri', x: -42, z: 66, yaw: 0.7 },
      {
        id: 'npc_kaepora',
        kind: 'kaepora',
        name: 'Kaepora Gaebora, Coruja Sábia',
        x: 6,
        z: 10,
        yaw: -0.6,
      },
      { id: 'npc_talon', kind: 'talon', name: 'Talon, Dono do Rancho', x: 4, z: 37, yaw: -0.4 },
      { id: 'npc_malon', kind: 'malon', name: 'Malon, Amazona de Hyrule', x: 1.5, z: 44, yaw: 0.3 },
      { id: 'npc_zelda', kind: 'zelda', name: 'Princesa Zelda', x: -24, z: -76, yaw: 0.6 },
      {
        id: 'npc_impa',
        kind: 'impa',
        name: 'Impa, Guardiã de Kakariko',
        x: 50,
        z: -28,
        yaw: -1.1,
      },
      {
        id: 'npc_darunia',
        kind: 'darunia',
        name: 'Darunia, Patriarca Goron',
        x: 86,
        z: -28,
        yaw: -1.4,
      },
      { id: 'npc_ruto', kind: 'ruto', name: 'Princesa Ruto dos Zoras', x: 60, z: -72, yaw: 0.9 },
      {
        id: 'npc_nabooru',
        kind: 'nabooru',
        name: 'Nabooru, Ladrã Gerudo',
        x: -88,
        z: -50,
        yaw: 1.1,
      },
      {
        id: 'npc_rauru',
        kind: 'rauru',
        name: 'Rauru, Sábio da Luz',
        x: -4.2,
        z: -96,
        yaw: 0.4,
        visible: false,
      },
      {
        id: 'npc_sheik',
        kind: 'sheik',
        name: 'Sheik, Guardião Sheikah',
        x: 4.2,
        z: -96,
        yaw: -0.4,
        visible: false,
      },
    ];

    npcSpecs.forEach((ns) => {
      const mesh = createNpcModel(ns.kind, this.textures);
      const y = groundHeightAt(ns.x, ns.z);
      mesh.position.set(ns.x, y, ns.z);
      mesh.rotation.y = ns.yaw;
      const startVisible = ns.visible ?? true;
      mesh.visible = startVisible;
      this.scene.add(mesh);
      this.npcs.push({
        id: ns.id,
        kind: ns.kind,
        name: ns.name,
        mesh,
        x: ns.x,
        y,
        z: ns.z,
        yaw: ns.yaw,
        visible: startVisible,
        headObj: mesh.getObjectByName('npcHead'),
        armLObj: mesh.getObjectByName('npcArmL'),
        armRObj: mesh.getObjectByName('npcArmR'),
      });
    });

    // 6. Enemies & Multi-Chapter Bosses
    const addEnemy = (
      id: string,
      name: string,
      kind: EnemyEntity['kind'],
      x: number,
      z: number,
      hp: number,
      damage: number,
      aggroRange: number,
      attackRange: number,
      radius: number,
      options?: {
        isBoss?: boolean;
        stoneKey?: 'kokiri' | 'goron' | 'zora';
        medallionKey?: 'forest' | 'fire' | 'water' | 'shadow' | 'spirit';
        startDead?: boolean;
      }
    ) => {
      let mesh: THREE.Group;
      if (kind === 'baba') mesh = createDekuBaba(this.textures);
      else if (kind === 'stalfos') mesh = createStalfos(this.textures);
      else if (kind === 'chuchu')
        mesh = createChuChu(
          this.textures,
          id.includes('blue') ? 0x0284c7 : 0x22c55e,
          this.isSoftwareGl
        );
      else if (kind === 'guardian') mesh = createTempleGuardian(this.textures);
      else mesh = createBossModel(kind, this.textures);

      const y = groundHeightAt(x, z);
      mesh.position.set(x, y, z);
      if (options?.startDead) {
        mesh.visible = false;
      }
      this.scene.add(mesh);
      this.enemies.push({
        id,
        name,
        kind,
        mesh,
        homeX: x,
        homeZ: z,
        x,
        y,
        z,
        vx: 0,
        vz: 0,
        yaw: Math.random() * Math.PI * 2,
        hp,
        maxHp: hp,
        radius,
        attackRange,
        aggroRange,
        damage,
        state: options?.startDead ? 'dead' : 'idle',
        timer: 0,
        hitFlash: 0,
        isBoss: options?.isBoss,
        stoneKey: options?.stoneKey,
        medallionKey: options?.medallionKey,
        armObj: mesh.getObjectByName('enemySwordArm'),
        babaHeadObj: mesh.getObjectByName('babaHead'),
      });
    };

    // Field Monsters across Hyrule (~32 respawning enemies for deep 10h campaign pacing)
    addEnemy('baba_1', 'Deku Baba', 'baba', -58, 72, 6, 1, 8.5, 2.3, 0.72);
    addEnemy('baba_2', 'Deku Baba', 'baba', -65, 79, 6, 1, 8.5, 2.3, 0.72);
    addEnemy('baba_3', 'Deku Baba', 'baba', -71, 75, 7, 1, 8.5, 2.3, 0.75);
    addEnemy('baba_4', 'Deku Baba Real', 'baba', 56, -68, 8, 2, 8.5, 2.4, 0.75);
    addEnemy('baba_5', 'Deku Baba Selvagem', 'baba', -81, 83, 8, 2, 8.5, 2.3, 0.74);
    addEnemy('baba_6', 'Deku Baba do Rio', 'baba', 46, -54, 7, 2, 8.5, 2.3, 0.74);

    addEnemy('chuchu_green_1', 'ChuChu Verde', 'chuchu', -20, 38, 6, 1, 11, 1.5, 0.65);
    addEnemy('chuchu_green_2', 'ChuChu Verde', 'chuchu', 18, 22, 6, 1, 11, 1.5, 0.65);
    addEnemy('chuchu_green_3', 'ChuChu da Campina', 'chuchu', -28, 8, 7, 1, 11, 1.5, 0.65);
    addEnemy('chuchu_blue_1', 'ChuChu Azul', 'chuchu', -42, 16, 8, 2, 11, 1.5, 0.65);
    addEnemy('chuchu_blue_2', 'ChuChu Azul', 'chuchu', 52, -52, 8, 2, 11, 1.5, 0.65);
    addEnemy('chuchu_blue_3', 'ChuChu do Lago', 'chuchu', -62, 14, 9, 2, 11, 1.5, 0.65);
    addEnemy('chuchu_blue_4', 'ChuChu Real', 'chuchu', 71, -68, 9, 2, 11, 1.5, 0.65);

    addEnemy('stalfos_1', 'Stalfos da Campina', 'stalfos', -16, -24, 10, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_2', 'Stalfos de Kakariko', 'stalfos', 38, -22, 10, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_3', 'Stalfos do Lago', 'stalfos', -54, 18, 11, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_4', 'Stalfos das Sombras', 'stalfos', 60, 40, 12, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_5', 'Stalfos do Cemitério', 'stalfos', 68, 48, 12, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_6', 'Sentinela Gerudo', 'stalfos', -76, -38, 13, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_7', 'Stalfos Veterano', 'stalfos', 24, -18, 12, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_8', 'Stalfos do Norte', 'stalfos', -26, -42, 12, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_9', 'Stalfos da Trilha Goron', 'stalfos', 73, -24, 13, 2, 12, 2.2, 0.75);
    addEnemy('stalfos_10', 'Espadachim do Deserto', 'stalfos', -94, -46, 14, 3, 12, 2.2, 0.75);

    addEnemy('guardian_1', 'Minotauro Guardião de Pedra', 'guardian', 74, -29, 16, 2, 13, 2.5, 1.05);
    addEnemy('guardian_2', 'Minotauro das Sombras', 'guardian', 64, 58, 18, 2, 13, 2.5, 1.05);
    addEnemy('guardian_3', 'Minotauro do Deserto', 'guardian', -88, -58, 20, 3, 13, 2.5, 1.05);
    addEnemy('guardian_4', 'Guardião do Mercado', 'guardian', -10, -68, 18, 2, 12, 2.5, 1.05);
    addEnemy('guardian_5', 'Colosso da Campina', 'guardian', 20, 4, 16, 2, 13, 2.5, 1.05);
    addEnemy('guardian_6', 'Guardião da Cratera', 'guardian', 98, -26, 20, 3, 13, 2.5, 1.05);
    addEnemy('guardian_7', 'Guardião do Mausoléu', 'guardian', 72, 60, 20, 3, 13, 2.5, 1.05);
    addEnemy('guardian_8', 'Guardião de Gerudo', 'guardian', -102, -52, 22, 3, 13, 2.5, 1.05);
    addEnemy('guardian_9', 'Sentinela Real', 'guardian', -32, -68, 18, 2, 13, 2.5, 1.05);

    // 3 Spiritual Stone Bosses (Child Era — scaled for 10h campaign)
    addEnemy('boss_gohma', 'Rainha Gohma', 'gohma', -68, 76, 42, 2, 14, 2.5, 1.32, {
      isBoss: true,
      stoneKey: 'kokiri',
    });
    addEnemy('boss_dodongo', 'Rei Dodongo', 'dodongo', 88, -32, 60, 2, 15, 2.7, 1.45, {
      isBoss: true,
      stoneKey: 'goron',
    });
    addEnemy('boss_barinade', 'Barinade', 'barinade', 64, -75, 75, 2, 15, 2.6, 1.38, {
      isBoss: true,
      stoneKey: 'zora',
    });

    // 5 Adult Sage Temple Bosses (Awakened after pulling Master Sword)
    addEnemy('boss_phantom_ganon', 'Phantom Ganon', 'phantom_ganon', -66, 78, 105, 3, 16, 2.7, 1.15, {
      isBoss: true,
      medallionKey: 'forest',
      startDead: true,
    });
    addEnemy('boss_volvagia', 'Volvagia, Dragão das Chamas', 'volvagia', 92, -32, 125, 3, 16, 2.8, 1.25, {
      isBoss: true,
      medallionKey: 'fire',
      startDead: true,
    });
    addEnemy('boss_morpha', 'Morpha, Terror das Águas', 'morpha', -81, 16, 140, 3, 16, 2.7, 1.25, {
      isBoss: true,
      medallionKey: 'water',
      startDead: true,
    });
    addEnemy('boss_bongo', 'Bongo Bongo, Sombra do Poço', 'bongo', 65, 56, 155, 3, 16, 2.7, 1.3, {
      isBoss: true,
      medallionKey: 'shadow',
      startDead: true,
    });
    addEnemy('boss_twinrova', 'Twinrova, Bruxas Gerudo', 'twinrova', -96, -54, 175, 3, 16, 2.7, 1.15, {
      isBoss: true,
      medallionKey: 'spirit',
      startDead: true,
    });

    // Final Bosses: Ganondorf (Phase 1) -> Beast Ganon (Phase 2) in Market Plaza before Temple Steps
    addEnemy('boss_ganondorf', 'Ganondorf, Rei do Mal', 'ganondorf', 0, -58, 210, 3, 30, 2.9, 1.05, {
      isBoss: true,
      startDead: true,
    });
    addEnemy('boss_ganon_beast', 'Ganon, Rei das Trevas', 'ganon_beast', 0, -58, 280, 4, 32, 3.3, 1.55, {
      isBoss: true,
      startDead: true,
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private clearActiveInputs(): void {
    this.keys.clear();
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
    this.isShielding = false;
    this.spinCharging = false;
    this.spinCharge = 0;
    this.cameraPointerId = null;
    this.isPointerDown = false;
  }

  private handleWindowBlur = () => {
    this.clearActiveInputs();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.clearActiveInputs();
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.webglError = 'Contexto WebGL perdido. Tentando restaurar...';
    this.emitHud(true);
  };

  private handleContextRestored = () => {
    this.webglError = null;
    this.emitHud(true);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(w * 0.5)),
        Math.max(1, Math.floor(h * 0.5))
      );
    }
  };

  public setRotated90(rotated: boolean): void {
    this.rotated90 = rotated;
    this.handleResize();
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    this.renderer.domElement.focus();
    if (this.mode !== 'playing') return;

    if (e.pointerType === 'touch' || e.button === 0) {
      if (this.cameraPointerId === null) {
        this.cameraPointerId = e.pointerId;
        this.isPointerDown = true;
        this.pointerMoved = false;
        this.pointerDownX = e.clientX;
        this.pointerDownY = e.clientY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        if (e.pointerType !== 'touch') {
          this.spinCharging = true;
          this.spinCharge = 0;
        }
      }
    } else if (e.button === 2) {
      this.isShielding = true;
    } else if (e.button === 1) {
      e.preventDefault();
      this.triggerZTarget();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isPointerDown || e.pointerId !== this.cameraPointerId || this.mode !== 'playing') {
      return;
    }
    const rawDx = e.clientX - this.lastPointerX;
    const rawDy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const dx = this.rotated90 ? rawDy : rawDx;
    const dy = this.rotated90 ? -rawDx : rawDy;

    if (Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) > 6) {
      this.pointerMoved = true;
      this.spinCharging = false;
      this.spinCharge = 0;
    }

    if (!this.lockedEnemyId) {
      const sensMode = voiceEngine.getCameraSensitivity();
      const sensMult = sensMode === 'low' ? 0.65 : sensMode === 'high' ? 1.45 : 1.0;
      const yawSens = (e.pointerType === 'touch' ? 0.0115 : 0.008) * sensMult;
      const pitchSens = (e.pointerType === 'touch' ? 0.008 : 0.0055) * sensMult;
      this.camTargetYaw -= dx * yawSens;
      this.camTargetPitch = THREE.MathUtils.clamp(
        this.camTargetPitch + dy * pitchSens,
        0.08,
        1.05
      );
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.cameraPointerId) {
      if (this.isPointerDown && this.mode === 'playing' && e.pointerType !== 'touch') {
        if (this.spinCharging && this.spinCharge >= 0.95 && this.magic >= 25) {
          this.releaseSwordHold();
        } else if (!this.pointerMoved) {
          this.spinCharging = false;
          this.spinCharge = 0;
          this.performSwordSwing();
        } else {
          this.spinCharging = false;
          this.spinCharge = 0;
        }
      }
      this.cameraPointerId = null;
      this.isPointerDown = false;
    } else if (e.button === 2) {
      this.isShielding = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }

    if (this.keys.has(code)) return;
    this.keys.add(code);
    soundEngine.unlock();

    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startAdventure();
      }
      return;
    }

    if (this.mode === 'intro') {
      if (code === 'Enter' || code === 'Space' || code === 'KeyE' || code === 'Escape') {
        this.skipIntro();
      }
      return;
    }

    if (this.mode === 'ocarina') {
      if (code === 'Escape' || code === 'KeyO' || code === 'Tab') {
        this.setMode('playing');
      }
      return;
    }

    if (this.mode === 'pause') {
      if (code === 'Escape' || code === 'KeyP') {
        this.setMode('playing');
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (this.dialogue && (code === 'KeyE' || code === 'KeyF' || code === 'Enter')) {
      this.dismissDialogue();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      this.setMode('pause');
      return;
    }

    if (code === 'KeyJ') {
      this.startSwordHoldOrSwing();
    } else if (code === 'KeyK') {
      this.isShielding = true;
    } else if (code === 'Space') {
      this.triggerJump();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyR') {
      this.triggerRoll();
    } else if (code === 'KeyQ' || code === 'KeyL') {
      this.triggerZTarget();
    } else if (code === 'KeyE' || code === 'KeyF') {
      this.triggerInteract();
    } else if (code === 'KeyO' || code === 'Tab') {
      this.setMode('ocarina');
    } else if (code === 'KeyM') {
      this.toggleMute();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const code = e.code;
    this.keys.delete(code);
    if (code === 'KeyJ') {
      this.releaseSwordHold();
    } else if (code === 'KeyK') {
      this.isShielding = false;
    }
  };

  // --- Save / Load Persistence ---

  private saveGame(): void {
    try {
      const deadBossIds = this.enemies
        .filter((e) => e.isBoss && e.state === 'dead')
        .map((e) => e.id);
      const openedChests = this.chests.filter((c) => c.opened).map((c) => c.id);
      const collectedSkulltulas = this.skulltulas.filter((s) => s.collected).map((s) => s.id);
      const payload: SavedState = {
        hp: this.hp,
        maxHp: this.maxHp,
        magic: Math.round(this.magic),
        rupees: this.rupees,
        swordTier: this.swordTier,
        unlockedSwords: [...this.unlockedSwords],
        tunicTier: this.tunicTier,
        unlockedTunics: [...this.unlockedTunics],
        collectedSkulltulas,
        stones: { ...this.stones },
        medallions: { ...this.medallions },
        hasMasterSword: this.hasMasterSword,
        talkedDeku: this.talkedDeku,
        talkedZelda: this.talkedZelda,
        talkedSaria: this.talkedSaria,
        talkedDarunia: this.talkedDarunia,
        talkedRuto: this.talkedRuto,
        talkedImpa: this.talkedImpa,
        talkedNabooru: this.talkedNabooru,
        ganondorfSpawned: this.ganondorfSpawned,
        ganondorfDefeated: this.ganondorfDefeated,
        ganonBeastSpawned: this.ganonBeastSpawned,
        ganonDefeated: this.ganonDefeated,
        enemiesDefeated: this.enemiesDefeated,
        playTimeSeconds: Math.floor(this.playTimeSeconds),
        timeOfDay: this.timeOfDay,
        isRaining: this.isRaining,
        px: this.px,
        pz: this.pz,
        pYaw: this.pYaw,
        openedChests,
        deadBossIds,
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }

  public continueAdventure(): void {
    soundEngine.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.renderer.domElement.focus();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        this.startAdventure();
        return;
      }
      const saved = JSON.parse(raw) as SavedState;
      this.hp = Math.max(4, Math.min(saved.maxHp || 12, saved.hp || 12));
      this.maxHp = saved.maxHp || 12;
      this.magic = saved.magic ?? 100;
      this.rupees = saved.rupees ?? 0;
      this.swordTier = saved.swordTier || 'training';
      this.hasMasterSword = Boolean(saved.hasMasterSword);
      const restoredSwords = new Set<SwordTier>(saved.unlockedSwords || ['training']);
      restoredSwords.add('training');
      restoredSwords.add(this.swordTier);
      if (this.hasMasterSword) restoredSwords.add('master');
      this.unlockedSwords = Array.from(restoredSwords);
      this.hero.setSwordTier(this.swordTier);

      this.tunicTier = saved.tunicTier || 'kokiri';
      const restoredTunics = new Set<TunicTier>(saved.unlockedTunics || ['kokiri']);
      restoredTunics.add('kokiri');
      restoredTunics.add(this.tunicTier);
      this.unlockedTunics = Array.from(restoredTunics);
      this.hero.setTunicTier(this.tunicTier);

      this.stones = { ...saved.stones };
      this.medallions = { ...saved.medallions };
      this.talkedDeku = Boolean(saved.talkedDeku);
      this.talkedZelda = Boolean(saved.talkedZelda);
      this.talkedSaria = Boolean(saved.talkedSaria);
      this.talkedDarunia = Boolean(saved.talkedDarunia);
      this.talkedRuto = Boolean(saved.talkedRuto);
      this.talkedImpa = Boolean(saved.talkedImpa);
      this.talkedNabooru = Boolean(saved.talkedNabooru);
      this.ganondorfSpawned = Boolean(saved.ganondorfSpawned);
      this.ganondorfDefeated = Boolean(saved.ganondorfDefeated);
      this.ganonBeastSpawned = Boolean(saved.ganonBeastSpawned);
      this.ganonDefeated = Boolean(saved.ganonDefeated);
      this.enemiesDefeated = saved.enemiesDefeated ?? 0;
      this.playTimeSeconds = saved.playTimeSeconds ?? 0;
      this.timeOfDay = saved.timeOfDay || 'day';
      this.isRaining = Boolean(saved.isRaining);
      this.talkingNpcId = null;
      this.talkingToDeku = false;

      this.px = saved.px ?? -36;
      this.pz = saved.pz ?? 64.5;
      this.py = groundHeightAt(this.px, this.pz);
      this.pYaw = saved.pYaw ?? Math.PI * 0.85;
      this.pvx = 0;
      this.pvy = 0;
      this.pvz = 0;
      this.grounded = true;
      this.hero.root.position.set(this.px, this.py, this.pz);
      this.hero.root.rotation.y = this.pYaw;

      // Sync Stones & Master Sword altar
      for (const st of this.stoneEntities) {
        st.collected = Boolean(this.stones[st.kind]);
        st.mesh.visible = !st.collected;
      }
      const altarSword = this.scene.getObjectByName('masterSwordAltar');
      if (altarSword) altarSword.visible = !this.hasMasterSword;

      // Sync Chests & Skulltulas
      const openedSet = new Set(saved.openedChests || []);
      for (const ch of this.chests) {
        if (openedSet.has(ch.id)) {
          ch.opened = true;
          ch.openProgress = 1;
          if (ch.lidObj) ch.lidObj.rotation.x = -1.85;
        }
      }
      const skullSet = new Set(saved.collectedSkulltulas || []);
      for (const sk of this.skulltulas) {
        sk.collected = skullSet.has(sk.id);
        sk.mesh.visible = !sk.collected;
      }

      // Sync NPCs
      const zeldaNpc = this.npcs.find((n) => n.id === 'npc_zelda');
      const rauruNpc = this.npcs.find((n) => n.id === 'npc_rauru');
      const sheikNpc = this.npcs.find((n) => n.id === 'npc_sheik');
      if (zeldaNpc) {
        const zeldaVis = !this.hasMasterSword || this.ganonDefeated;
        zeldaNpc.visible = zeldaVis;
        zeldaNpc.mesh.visible = zeldaVis;
      }
      if (rauruNpc) {
        rauruNpc.visible = this.hasMasterSword;
        rauruNpc.mesh.visible = this.hasMasterSword;
      }
      if (sheikNpc) {
        const sheikVis = this.hasMasterSword && !this.ganondorfSpawned;
        sheikNpc.visible = sheikVis;
        sheikNpc.mesh.visible = sheikVis;
      }

      // Sync Bosses
      const deadBosses = new Set(saved.deadBossIds || []);
      for (const en of this.enemies) {
        if (!en.isBoss) continue;
        const isStoneBoss = Boolean(en.stoneKey);
        const isSageBoss = Boolean(en.medallionKey);
        const shouldBeAlive =
          !deadBosses.has(en.id) &&
          (isStoneBoss ||
            (isSageBoss && this.hasMasterSword) ||
            (en.id === 'boss_ganondorf' && this.ganondorfSpawned && !this.ganondorfDefeated) ||
            (en.id === 'boss_ganon_beast' && this.ganonBeastSpawned && !this.ganonDefeated));

        en.state = shouldBeAlive ? 'idle' : 'dead';
        en.mesh.visible = shouldBeAlive;
        if (shouldBeAlive) {
          en.hp = en.maxHp;
          en.x = en.homeX;
          en.z = en.homeZ;
          en.y = groundHeightAt(en.x, en.z);
          en.mesh.position.set(en.x, en.y, en.z);
        }
        if (en.stoneKey && deadBosses.has(en.id)) {
          const st = this.stoneEntities.find((s) => s.kind === en.stoneKey);
          if (st?.sealObj) st.sealObj.visible = false;
        }
      }

      this.camYaw = 0;
      this.camTargetYaw = 0;
      this.camPitch = 0.34;
      this.camTargetPitch = 0.34;
      this.camFocus.set(this.px, this.py + 1.35, this.pz);
      this.mode = 'playing';
      this.reflectionRefreshTimer = 0.15;
      this.showDialogue([
        {
          speaker: 'Navi',
          text: 'Bem-vindo de volta a Hyrule, Link! Continue sua jornada pela Triforce!',
        },
      ]);
      this.emitHud(true);
    } catch {
      this.startAdventure();
    }
  }

  // --- Public Controls API ---

  public startAdventure(skipCutscene = false): void {
    soundEngine.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.renderer.domElement.focus();

    // Fresh adventure state starting outside Link's House in Kokiri Village
    this.hp = 12;
    this.maxHp = 12;
    this.magic = 100;
    this.rupees = 0;
    this.swordTier = 'training';
    this.unlockedSwords = ['training'];
    this.hero.setSwordTier('training');
    this.tunicTier = 'kokiri';
    this.unlockedTunics = ['kokiri'];
    this.hero.setTunicTier('kokiri');
    this.stones = { kokiri: false, goron: false, zora: false };
    this.medallions = {
      light: false,
      forest: false,
      fire: false,
      water: false,
      shadow: false,
      spirit: false,
    };
    this.hasMasterSword = false;
    this.talkedDeku = false;
    this.talkedZelda = false;
    this.talkedSaria = false;
    this.talkedDarunia = false;
    this.talkedRuto = false;
    this.talkedImpa = false;
    this.talkedNabooru = false;
    this.ganondorfSpawned = false;
    this.ganondorfDefeated = false;
    this.ganonBeastSpawned = false;
    this.ganonDefeated = false;
    this.enemiesDefeated = 0;
    this.playTimeSeconds = 0;
    this.speedBoostTimer = 0;
    this.timeOfDay = 'day';
    this.isRaining = false;
    this.talkingNpcId = null;
    this.talkingToDeku = false;

    this.px = -36;
    this.pz = 64.5;
    this.py = groundHeightAt(this.px, this.pz);
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.grounded = true;
    this.pYaw = Math.PI * 0.85;
    this.hero.root.position.set(this.px, this.py, this.pz);
    this.hero.root.rotation.y = this.pYaw;

    // Reset Altar, Stones, Chests, Skulltulas, NPCs & Enemies
    const altarSword = this.scene.getObjectByName('masterSwordAltar');
    if (altarSword) altarSword.visible = true;
    for (const st of this.stoneEntities) {
      st.collected = false;
      st.mesh.visible = true;
      if (st.sealObj) st.sealObj.visible = true;
    }
    for (const ch of this.chests) {
      ch.opened = false;
      ch.openProgress = 0;
      if (ch.lidObj) ch.lidObj.rotation.x = 0;
    }
    for (const sk of this.skulltulas) {
      sk.collected = false;
      sk.mesh.visible = true;
    }
    for (const npc of this.npcs) {
      const vis = npc.kind !== 'rauru' && npc.kind !== 'sheik';
      npc.visible = vis;
      npc.mesh.visible = vis;
    }
    for (const en of this.enemies) {
      const startAlive = !en.isBoss || Boolean(en.stoneKey);
      en.hp = en.maxHp;
      en.x = en.homeX;
      en.z = en.homeZ;
      en.y = groundHeightAt(en.x, en.z);
      en.vx = 0;
      en.vz = 0;
      en.respawnTimer = 0;
      en.state = startAlive ? 'idle' : 'dead';
      en.mesh.visible = startAlive;
      en.mesh.position.set(en.x, en.y, en.z);
    }

    this.lockedEnemyId = null;
    this.zReticle.visible = false;
    this.dialogue = null;
    this.dialogueQueue = [];

    if (skipCutscene) {
      this.finishIntro();
    } else {
      this.introTimer = 0;
      this.introPhase = -1;
      this.introPhaseElapsed = 0;
      this.introCaption = null;
      this.mode = 'intro';
      soundEngine.playIntroMotif();
      this.emitHud(true);
    }
  }

  public skipIntro(): void {
    if (this.mode !== 'intro') return;
    voiceEngine.stop();
    soundEngine.playDialogueAdvance();
    this.finishIntro();
  }

  private finishIntro(): void {
    this.introCaption = null;
    this.mode = 'playing';
    this.camYaw = 0.35;
    this.camTargetYaw = 0.35;
    this.camPitch = 0.34;
    this.camTargetPitch = 0.34;
    this.camFocus.set(this.px, this.py + 1.35, this.pz);
    this.showDialogue([
      {
        speaker: 'Navi',
        text: 'Bom dia, Link! A Grande Árvore Deku pediu para você vir correndo ao bosque a sudoeste!',
        localizationKey: 'navi_welcome',
      },
      {
        speaker: 'Navi',
        text: 'Dica: Abra o baú atrás das cabanas Kokiri para pegar sua Espada Kokiri antes de enfrentar os monstros da floresta!',
        localizationKey: 'navi_sword_tip',
      },
    ]);
    this.saveGame();
    this.emitHud(true);
  }

  public restartAdventure(): void {
    this.hp = this.maxHp;
    this.magic = 100;
    this.px = -36;
    this.pz = 64.5;
    this.py = groundHeightAt(this.px, this.pz);
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.pYaw = Math.PI * 0.85;
    this.camYaw = 0.35;
    this.camTargetYaw = 0.35;
    this.camPitch = 0.34;
    this.camTargetPitch = 0.34;
    this.camFocus.set(this.px, this.py + 1.35, this.pz);
    this.lockedEnemyId = null;

    if (this.hasMasterSword) {
      const sageIds = [
        { id: 'boss_phantom_ganon', done: this.medallions.forest },
        { id: 'boss_volvagia', done: this.medallions.fire },
        { id: 'boss_morpha', done: this.medallions.water },
        { id: 'boss_bongo', done: this.medallions.shadow },
        { id: 'boss_twinrova', done: this.medallions.spirit },
      ];
      sageIds.forEach((s) => {
        if (s.done) return;
        const boss = this.enemies.find((e) => e.id === s.id);
        if (boss) {
          boss.hp = boss.maxHp;
          boss.x = boss.homeX;
          boss.z = boss.homeZ;
          boss.y = groundHeightAt(boss.x, boss.z);
          boss.vx = 0;
          boss.vz = 0;
          boss.state = 'idle';
          boss.mesh.visible = true;
          boss.mesh.position.set(boss.x, boss.y, boss.z);
        }
      });
    }

    if (this.ganondorfSpawned && !this.ganondorfDefeated) {
      const g = this.enemies.find((e) => e.id === 'boss_ganondorf');
      if (g) {
        g.hp = g.maxHp;
        g.x = g.homeX;
        g.z = g.homeZ;
        g.y = groundHeightAt(g.x, g.z);
        g.vx = 0;
        g.vz = 0;
        g.state = 'idle';
        g.mesh.visible = true;
        g.mesh.position.set(g.x, g.y, g.z);
      }
    } else if (this.ganonBeastSpawned && !this.ganonDefeated) {
      const gb = this.enemies.find((e) => e.id === 'boss_ganon_beast');
      if (gb) {
        gb.hp = gb.maxHp;
        gb.x = gb.homeX;
        gb.z = gb.homeZ;
        gb.y = groundHeightAt(gb.x, gb.z);
        gb.vx = 0;
        gb.vz = 0;
        gb.state = 'idle';
        gb.mesh.visible = true;
        gb.mesh.position.set(gb.x, gb.y, gb.z);
      }
    }

    this.clearActiveInputs();
    this.mode = 'playing';
    this.dialogue = null;
    this.dialogueQueue = [];
    this.emitHud(true);
  }

  private unlockSword(tier: SwordTier): void {
    if (!this.unlockedSwords.includes(tier)) {
      this.unlockedSwords.push(tier);
    }
  }

  private unlockTunic(tier: TunicTier): void {
    if (!this.unlockedTunics.includes(tier)) {
      this.unlockedTunics.push(tier);
    }
  }

  public equipSword(tier: SwordTier): void {
    if (!this.unlockedSwords.includes(tier)) return;
    this.swordTier = tier;
    this.hero.setSwordTier(tier);
    soundEngine.playDialogueAdvance();
    this.saveGame();
    this.emitHud(true);
  }

  public equipTunic(tier: TunicTier): void {
    if (!this.unlockedTunics.includes(tier)) return;
    this.tunicTier = tier;
    this.hero.setTunicTier(tier);
    soundEngine.playDialogueAdvance();
    this.saveGame();
    this.emitHud(true);
  }

  public setDubEnabled(enabled: boolean): void {
    voiceEngine.setDubEnabled(enabled);
    this.emitHud(true);
  }

  public setDubLanguage(lang: DubLanguage): void {
    voiceEngine.setDubLanguage(lang);
    this.emitHud(true);
  }

  public testDubbing(): void {
    voiceEngine.testSample();
  }

  public setCameraSensitivity(sens: CameraSensitivity): void {
    voiceEngine.setCameraSensitivity(sens);
    this.emitHud(true);
  }

  public triggerManualSave(): void {
    this.saveGame();
    soundEngine.playChestFanfare();
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.saveGame();
    voiceEngine.stop();
    this.clearActiveInputs();
    this.talkingNpcId = null;
    this.talkingToDeku = false;
    this.dialogue = null;
    this.dialogueQueue = [];
    this.mode = 'title';
    this.emitHud(true);
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    if (mode === 'pause' || mode === 'title') {
      voiceEngine.stop();
    }
    this.clearActiveInputs();
    this.emitHud(true);
  }

  public toggleMute(): void {
    const nextMuted = !soundEngine.isMuted();
    soundEngine.setMuted(nextMuted);
    voiceEngine.setMuted(nextMuted);
    this.emitHud(true);
  }

  private showDialogue(pages: DialoguePage[]): void {
    if (pages.length === 0) return;
    this.dialogueTotalPages = pages.length;
    this.dialoguePageIdx = 1;
    const first = pages[0];
    this.dialogueQueue = pages.slice(1);
    this.dialogue = {
      speaker: first.speaker,
      text: first.text,
      page: 1,
      totalPages: this.dialogueTotalPages,
    };
    voiceEngine.speak(first.speaker, first.text, first.localizationKey);
    this.emitHud(true);
  }

  public dismissDialogue(): void {
    if (this.dialogueQueue.length > 0) {
      soundEngine.playDialogueAdvance();
      const next = this.dialogueQueue.shift()!;
      this.dialoguePageIdx += 1;
      this.dialogue = {
        speaker: next.speaker,
        text: next.text,
        page: this.dialoguePageIdx,
        totalPages: this.dialogueTotalPages,
      };
      voiceEngine.speak(next.speaker, next.text, next.localizationKey);
      this.emitHud(true);
      return;
    }
    voiceEngine.stop();
    this.dialogue = null;
    this.talkingNpcId = null;
    this.talkingToDeku = false;
    this.emitHud(true);
  }

  public setVirtualMove(x: number, z: number): void {
    this.virtualMove.x = x;
    this.virtualMove.z = z;
  }

  public triggerAttack(): void {
    soundEngine.unlock();
    if (this.mode === 'playing') {
      this.spinCharging = false;
      this.spinCharge = 0;
      this.performSwordSwing();
    }
  }

  public setShield(active: boolean): void {
    if (this.mode === 'playing') {
      this.isShielding = active;
    }
  }

  public triggerJump(): void {
    soundEngine.unlock();
    if (this.mode !== 'playing') return;
    if ((this.grounded || this.coyoteTimer > 0) && this.rollTimer <= 0) {
      this.pvy = 9.2;
      this.grounded = false;
      this.coyoteTimer = 0;
      soundEngine.playJump();
      this.spawnDustBurst(this.px, this.py + 0.1, this.pz, 0xd6d3d1, 6);
    }
  }

  public triggerRoll(): void {
    if (this.mode !== 'playing') return;
    if (this.rollTimer > 0 || !this.grounded || this.spinActiveTimer > 0) return;
    this.rollTimer = this.rollDuration;
    this.invulnTimer = Math.max(this.invulnTimer, 0.42);
    soundEngine.playRoll();
    this.spawnDustBurst(this.px, this.py + 0.1, this.pz, 0xd6d3d1, 6);
  }

  public triggerZTarget(): void {
    if (this.mode !== 'playing') return;
    if (this.lockedEnemyId) {
      this.lockedEnemyId = null;
      this.zReticle.visible = false;
      this.emitHud(true);
      return;
    }

    let best: EnemyEntity | null = null;
    let bestDist = 22;
    for (const en of this.enemies) {
      if (en.state === 'dead') continue;
      const dist = Math.hypot(en.x - this.px, en.z - this.pz);
      if (dist < bestDist) {
        bestDist = dist;
        best = en;
      }
    }
    if (best) {
      this.lockedEnemyId = best.id;
      soundEngine.playZTarget();
      this.emitHud(true);
    }
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing') return;
    if (this.dialogue) {
      this.dismissDialogue();
      return;
    }

    // 1. Check Treasure Chests
    for (const ch of this.chests) {
      if (!ch.opened && Math.hypot(ch.x - this.px, ch.z - this.pz) < 2.8) {
        ch.opened = true;
        this.rupees += ch.rupees;
        if (ch.heartContainer) {
          this.maxHp = Math.min(40, this.maxHp + 2);
          this.hp = this.maxHp;
        } else if (ch.heals) {
          this.hp = Math.min(this.maxHp, this.hp + 4);
        }
        if (ch.swordUpgrade) {
          this.unlockSword(ch.swordUpgrade);
          const rank: Record<SwordTier, number> = {
            training: 0,
            kokiri: 1,
            master: 2,
            biggoron: 3,
          };
          if (rank[ch.swordUpgrade] > rank[this.swordTier]) {
            this.swordTier = ch.swordUpgrade;
            this.hero.setSwordTier(this.swordTier);
          }
        }
        if (ch.tunicUpgrade) {
          this.unlockTunic(ch.tunicUpgrade);
          this.tunicTier = ch.tunicUpgrade;
          this.hero.setTunicTier(this.tunicTier);
        }
        soundEngine.playChestFanfare();
        this.spawnDustBurst(ch.x, ch.y + 0.9, ch.z, 0xfacc15, 16);
        this.showDialogue([{ speaker: 'Baú do Tesouro', text: ch.rewardText, localizationKey: 'chest' }]);
        this.saveGame();
        return;
      }
    }

    // 2. Check Pedestal of Time (Master Sword at (0, 4.4, -100.5))
    const distPedestal = Math.hypot(this.px - 0, this.pz + 100.5);
    if (!this.hasMasterSword && distPedestal < 3.6) {
      if (this.stones.kokiri && this.stones.goron && this.stones.zora) {
        this.hasMasterSword = true;
        this.unlockSword('master');
        this.maxHp = Math.max(this.maxHp + 4, 18);
        this.hp = this.maxHp;
        this.magic = 100;
        this.medallions.light = true;
        if (this.swordTier !== 'biggoron') {
          this.swordTier = 'master';
          this.hero.setSwordTier('master');
        }
        const altarSword = this.scene.getObjectByName('masterSwordAltar');
        if (altarSword) altarSword.visible = false;
        soundEngine.playChestFanfare();
        this.spawnDustBurst(0, 5.8, -100.5, 0x38bdf8, 32);

        // 7-Year Seal: Zelda hides as Sheik, Rauru appears, 5 Sage Temple Bosses awaken
        const zeldaNpc = this.npcs.find((n) => n.id === 'npc_zelda');
        if (zeldaNpc) {
          zeldaNpc.visible = false;
          zeldaNpc.mesh.visible = false;
        }
        const rauruNpc = this.npcs.find((n) => n.id === 'npc_rauru');
        if (rauruNpc) {
          rauruNpc.visible = true;
          rauruNpc.mesh.visible = true;
        }
        const sheikNpc = this.npcs.find((n) => n.id === 'npc_sheik');
        if (sheikNpc) {
          sheikNpc.visible = true;
          sheikNpc.mesh.visible = true;
        }

        const sageBossIds = [
          'boss_phantom_ganon',
          'boss_volvagia',
          'boss_morpha',
          'boss_bongo',
          'boss_twinrova',
        ];
        sageBossIds.forEach((bid) => {
          const boss = this.enemies.find((e) => e.id === bid);
          if (boss) {
            boss.hp = boss.maxHp;
            boss.x = boss.homeX;
            boss.z = boss.homeZ;
            boss.y = groundHeightAt(boss.x, boss.z);
            boss.vx = 0;
            boss.vz = 0;
            boss.state = 'idle';
            boss.mesh.visible = true;
            boss.mesh.position.set(boss.x, boss.y, boss.z);
          }
        });

        this.timeOfDay = 'sunset';
        this.isRaining = false;
        this.reflectionRefreshTimer = 0.15;
        this.showDialogue([
          {
            speaker: 'Rauru, Sábio da Luz',
            text: 'Desperte, Herói do Tempo! Sete anos se passaram enquanto o selo da Espada Mestra protegia seu espírito até você ter idade para empunhá-la!',
          },
          {
            speaker: 'Rauru, Sábio da Luz',
            text: 'Ganondorf invadiu o Reino Sagrado com a Triforce do Poder. Receba o Medalhão da Luz e desperte os outros 5 Sábios nos templos de Hyrule!',
          },
          {
            speaker: 'Sheik, Guardião Sheikah',
            text: 'Os templos despertaram: Floresta Kokiri, Montanha da Morte, Lago Hylia, Cemitério das Sombras e Colosso do Deserto. Estarei guiando seus passos!',
          },
        ]);
        this.saveGame();
        return;
      } else {
        const missing = [
          !this.stones.kokiri ? 'Esmeralda Kokiri' : null,
          !this.stones.goron ? 'Rubi Goron' : null,
          !this.stones.zora ? 'Safira Zora' : null,
        ].filter(Boolean);
        this.showDialogue([
          {
            speaker: 'Pedestal do Tempo',
            text: `A Espada Mestra permanece selada no altar sagrado. Reúna as 3 Pedras Espirituais — faltam: ${missing.join(', ')}.`,
          },
        ]);
        return;
      }
    }

    // 3. Check all 11 Story NPCs (with face-to-face alignment & conversation rig focus)
    for (const npc of this.npcs) {
      if (!npc.visible) continue;
      if (Math.hypot(npc.x - this.px, npc.z - this.pz) < 3.4) {
        const dx = this.px - npc.x;
        const dz = this.pz - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.95) {
          const nx = dist > 0.01 ? dx / dist : 0;
          const nz = dist > 0.01 ? dz / dist : 1;
          const spaced = this.resolveWorldCollisions(
            npc.x + nx * 2.15,
            this.py,
            npc.z + nz * 2.15,
            0.48,
            true
          );
          this.px = spaced.x;
          this.pz = spaced.z;
          this.py = groundHeightAt(this.px, this.pz);
          this.hero.root.position.set(this.px, this.py, this.pz);
        }
        this.pYaw = Math.atan2(npc.x - this.px, npc.z - this.pz);
        this.hero.root.rotation.y = this.pYaw;
        npc.yaw = Math.atan2(this.px - npc.x, this.pz - npc.z);
        npc.mesh.rotation.y = npc.yaw;
        this.talkingNpcId = npc.id;
        this.talkingToDeku = false;

        if (npc.kind === 'zelda') this.talkedZelda = true;
        else if (npc.kind === 'saria') this.talkedSaria = true;
        else if (npc.kind === 'darunia') this.talkedDarunia = true;
        else if (npc.kind === 'ruto') this.talkedRuto = true;
        else if (npc.kind === 'impa') this.talkedImpa = true;
        else if (npc.kind === 'nabooru') this.talkedNabooru = true;

        this.showDialogue(this.getNpcDialogue(npc));
        return;
      }
    }

    // 4. Check Wooden Signs
    for (const s of this.signs) {
      if (Math.hypot(s.x - this.px, s.z - this.pz) < 2.8) {
        this.talkingNpcId = null;
        this.talkingToDeku = false;
        this.showDialogue([{ speaker: s.speaker, text: s.text }]);
        return;
      }
    }

    // 5. Great Deku Tree Dialogue at (-76, 86)
    if (Math.hypot(this.px + 76, this.pz - 86) < 9.2) {
      this.talkedDeku = true;
      this.talkingNpcId = null;
      this.talkingToDeku = true;
      this.pYaw = Math.atan2(-76 - this.px, 86 - this.pz);
      this.hero.root.rotation.y = this.pYaw;
      if (this.hasMasterSword) {
        this.showDialogue([
          {
            speaker: 'Grande Árvore Deku',
            text: 'As raízes antigas sentem o peso destes sete anos sombrios, Link...',
          },
          {
            speaker: 'Grande Árvore Deku',
            text: !this.medallions.forest
              ? 'Phantom Ganon profanou nosso bosque sagrado! Derrote o espectro para despertar Saria como Sábia da Floresta!'
              : 'O Medalhão da Floresta brilha como a esperança dos Kokiri. Siga em frente, Herói do Tempo!',
          },
        ]);
      } else if (!this.stones.kokiri) {
        this.showDialogue([
          {
            speaker: 'Grande Árvore Deku',
            text: 'Finalmente você chegou, jovem Link... Um homem perverso do deserto jogou uma terrível maldição sobre minhas raízes.',
          },
          {
            speaker: 'Grande Árvore Deku',
            text: 'Rainha Gohma esconde-se aqui no bosque guardando a Esmeralda Kokiri. Use sua espada e Mira-Z (Q) para derrotá-la!',
          },
        ]);
      } else {
        this.showDialogue([
          {
            speaker: 'Grande Árvore Deku',
            text: 'Você libertou a Esmeralda Kokiri! Agora parta para o Castelo de Hyrule falar com a Princesa Zelda e conquiste o Rubi Goron e a Safira Zora!',
          },
        ]);
      }
      this.saveGame();
    }
  }

  private getNpcDialogue(npc: NpcEntity): DialoguePage[] {
    const { kind, name } = npc;

    if (kind === 'saria') {
      if (this.hasMasterSword) {
        return !this.medallions.forest
          ? [
              {
                speaker: name,
                text: 'Link, você voltou diferente... mais alto e corajoso! Phantom Ganon está corrompendo o Bosque da Árvore Deku.',
              },
              {
                speaker: name,
                text: 'Vença-o no bosque para eu despertar o Medalhão da Floresta ao seu lado! Sempre seremos amigos.',
              },
            ]
          : [
              {
                speaker: name,
                text: 'Agora despertei como Sábia da Floresta! Sempre que quiser ouvir minha voz, toque a Canção de Saria na sua Ocarina!',
              },
            ];
      }
      return [
        {
          speaker: name,
          text: 'Ei, Link! Finalmente a Navi conseguiu te acordar! Pegue a Espada Kokiri no baú aqui perto antes de entrar no Bosque Deku!',
        },
        {
          speaker: name,
          text: 'Quando estiver pronto para explorar Hyrule além da Vila Kokiri, leve minha música no coração — jamais esquecerei nossa amizade!',
        },
      ];
    }

    if (kind === 'kaepora') {
      if (!this.stones.kokiri) {
        return [
          {
            speaker: name,
            text: 'Hoo hoo! Jovem Link, o caminho pelo reino de Hyrule é vasto e cheio de segredos.',
          },
          {
            speaker: name,
            text: 'Primeiro, vá ao Bosque da Árvore Deku ao sudoeste e derrote Rainha Gohma. Procure também baús com Pedaços de Coração!',
          },
        ];
      }
      if (!this.hasMasterSword) {
        return [
          {
            speaker: name,
            text: 'Hoo hoo! Você cresce em sabedoria! Visite o Castelo de Hyrule a noroeste do Mercado, escale a Montanha da Morte a leste e nade até o Domínio Zora!',
          },
        ];
      }
      return [
        {
          speaker: name,
          text: 'Hoo hoo! Como Herói do Tempo, os cinco grandes templos aguardam sua lâmina. Que a sabedoria guie seus passos!',
        },
      ];
    }

    if (kind === 'talon') {
      return [
        {
          speaker: name,
          text: 'Ôpa, garoto! Bem-vindo ao Rancho Lon Lon! O leite daqui dá mais energia que dez poções!',
        },
        {
          speaker: name,
          text: 'Malon está bem ali no cercado treinando a égua Epona. Que tal trocar uma palavra com ela e abrir o baú do rancho?',
        },
      ];
    }

    if (kind === 'malon') {
      return [
        {
          speaker: name,
          text: 'Oi, garoto da floresta! Essa aqui é a Epona — ela só confia em quem entoa a nossa melodia do rancho!',
        },
        {
          speaker: name,
          text: 'Toque a Canção de Epona na sua Ocarina (▲ ◀ ▶ · ▲ ◀ ▶) para ganhar velocidade heroica e cruzar Hyrule muito mais rápido!',
        },
      ];
    }

    if (kind === 'impa') {
      if (this.hasMasterSword && !this.medallions.shadow) {
        return [
          {
            speaker: name,
            text: 'Link, sou Impa da tribo Sheikah. O terrível Bongo Bongo despertou no Cemitério das Sombras ao sul de Kakariko!',
          },
          {
            speaker: name,
            text: 'Enfrente o terror do poço com a Mira-Z e seu escudo para despertar meu Medalhão das Sombras!',
          },
        ];
      }
      return [
        {
          speaker: name,
          text: 'Eu sou Impa, guardiã da Princesa Zelda e fundadora da Vila Kakariko. Fico feliz em ver você forte.',
        },
        {
          speaker: name,
          text: 'Suba a trilha leste para chegar à Montanha da Morte dos Gorons, ou desça ao sul para visitar o antigo Cemitério das Sombras.',
        },
      ];
    }

    if (kind === 'nabooru') {
      if (this.hasMasterSword && !this.medallions.spirit) {
        return [
          {
            speaker: name,
            text: 'Ei, garoto! Sou Nabooru das Gerudo. Aquelas bruxas Twinrova estão lavando a mente do nosso povo junto ao Colosso do Deserto!',
          },
          {
            speaker: name,
            text: 'Derrote Twinrova aqui no deserto e eu despertarei o Medalhão do Espírito para ajudá-lo contra Ganondorf!',
          },
        ];
      }
      return [
        {
          speaker: name,
          text: 'Você teve coragem de cruzar a ponte do Vale Gerudo! Poucos hylianos chegam até o Colosso do Deserto.',
        },
        {
          speaker: name,
          text: 'Ganondorf também nasceu entre nós, mas sua ambição trouxe trevas. Não confie nele — fortaleça-se com a Espada Biggoron e os Corações!',
        },
      ];
    }

    if (kind === 'rauru') {
      return [
        {
          speaker: name,
          text: 'Como Sábio da Luz, confiei a você o primeiro Medalhão. Cada templo purificado enfraquece a barreira de Ganondorf.',
        },
        {
          speaker: name,
          text: 'Quando os seis Sábios estiverem reunidos, o confronto final diante do Templo do Tempo terá início!',
        },
      ];
    }

    if (kind === 'sheik') {
      const remaining = [
        !this.medallions.forest ? 'Phantom Ganon (Bosque Deku)' : null,
        !this.medallions.fire ? 'Volvagia (Montanha da Morte)' : null,
        !this.medallions.water ? 'Morpha (Ilha do Lago Hylia)' : null,
        !this.medallions.shadow ? 'Bongo Bongo (Cemitério das Sombras)' : null,
        !this.medallions.spirit ? 'Twinrova (Deserto Gerudo)' : null,
      ].filter(Boolean);
      if (remaining.length > 0) {
        return [
          {
            speaker: name,
            text: 'O fluxo do tempo é implacável... Enquanto o passado e o futuro se cruzam, os cinco templos seguem corrompidos.',
          },
          {
            speaker: name,
            text: `Faltam despertar os Sábios derrotando: ${remaining.join(', ')}.`,
          },
        ];
      }
      return [
        {
          speaker: name,
          text: 'Os Seis Sábios estão finalmente reunidos... A hora de revelar a verdade chegou!',
        },
      ];
    }

    if (kind === 'zelda') {
      if (this.ganonDefeated) {
        return [
          {
            speaker: name,
            text: 'Com a ajuda dos Seis Sábios e da Espada Mestra, você selou Ganon no Reino Sagrado!',
          },
          {
            speaker: name,
            text: 'Obrigada, Herói do Tempo. A luz dourada da Triforce e a paz eterna voltaram a brilhar sobre Hyrule!',
          },
        ];
      }
      if (this.stones.kokiri && this.stones.goron && this.stones.zora) {
        return [
          {
            speaker: name,
            text: 'Você conseguiu reunir todas as 3 Pedras Espirituais, Link! Corra até o Templo do Tempo a leste do castelo!',
          },
          {
            speaker: name,
            text: 'Toque a Canção do Tempo ou aproxime-se do Pedestal para erguer a Espada Mestra!',
          },
        ];
      }
      return [
        {
          speaker: name,
          text: 'Link! Eu tive um sonho sombrio — um homem maligno do deserto chamado Ganondorf pretende invadir o Reino Sagrado!',
        },
        {
          speaker: name,
          text: 'Precisamos reunir as 3 Pedras Espirituais antes dele: Esmeralda Kokiri, Rubi Goron (Montanha da Morte) e Safira Zora (Domínio Zora)!',
        },
      ];
    }

    if (kind === 'darunia') {
      if (this.hasMasterSword) {
        return !this.medallions.fire
          ? [
              {
                speaker: name,
                text: 'Irmão!! Ganondorf ressuscitou o dragão antigo Volvagia aqui na cratera da Montanha da Morte!',
              },
              {
                speaker: name,
                text: 'Derrube Volvagia agora para eu despertar como Sábio do Fogo e lutar ao seu lado!',
              },
            ]
          : [
              {
                speaker: name,
                text: 'O Medalhão do Fogo arde com o calor da nossa irmandade, irmão! Procure a Espada Biggoron no alto da montanha se ainda não pegou!',
              },
            ];
      }
      const dodongoAlive = this.enemies.some((e) => e.id === 'boss_dodongo' && e.state !== 'dead');
      if (!this.stones.goron && dodongoAlive) {
        return [
          {
            speaker: name,
            text: 'Grrr! Sou Darunia, líder dos Gorons! Ganondorf bloqueou nossa caverna com o monstro Rei Dodongo!',
          },
          {
            speaker: name,
            text: 'Se você derrotar Rei Dodongo aqui na cratera, o selo cairá e o Rubi Goron será seu, irmão!',
          },
        ];
      }
      if (!this.stones.goron) {
        return [
          {
            speaker: name,
            text: 'Incrível, irmão! Você venceu Rei Dodongo! Pegue o Rubi Goron ali na cratera!',
          },
        ];
      }
      return [
        {
          speaker: name,
          text: 'O Rubi Goron é a prova da nossa aliança! Leve as Pedras ao Templo do Tempo!',
        },
      ];
    }

    // Princess Ruto
    if (this.hasMasterSword) {
      return !this.medallions.water
        ? [
            {
              speaker: name,
              text: 'Hmph! Demorou sete anos para aparecer, meu noivo! Morpha aprisionou o Lago Hylia e congelou nossas águas!',
            },
            {
              speaker: name,
              text: 'Atravesse a ponte de madeira até a Ilha Central do Lago Hylia e destrua Morpha para despertar o Medalhão da Água!',
            },
          ]
        : [
            {
              speaker: name,
              text: 'O Medalhão da Água brilha como a Safira Zora! Os Zoras estão livres graças a você, Link!',
            },
          ];
    }
    const barinadeAlive = this.enemies.some((e) => e.id === 'boss_barinade' && e.state !== 'dead');
    if (!this.stones.zora && barinadeAlive) {
      return [
        {
          speaker: name,
          text: 'Ei, garoto hyliano! Sou a Princesa Ruto! Um monstro elétrico chamado Barinade tomou nossa lagoa e selou a Safira Zora!',
        },
        {
          speaker: name,
          text: 'Se você derrotar Barinade ali perto da cachoeira, entregarei nossa joia real para você!',
        },
      ];
    }
    if (!this.stones.zora) {
      return [
        {
          speaker: name,
          text: 'Você acabou com Barinade! A Safira Zora já pode ser recolhida junto à cachoeira!',
        },
      ];
    }
    return [
      {
        speaker: name,
        text: 'Guarde bem a Safira Zora, meu cavaleiro — ela simboliza o pacto eterno com o povo Zora!',
      },
    ];
  }

  public playOcarinaNote(note: OcarinaNoteId): void {
    soundEngine.playOcarinaNote(note);
    this.ocarinaNoteTimer = 0.42;
    this.ocarinaNoteTilt =
      note === 'A'
        ? -0.14
        : note === 'C_DOWN'
          ? -0.06
          : note === 'C_RIGHT'
            ? 0.02
            : note === 'C_LEFT'
              ? 0.09
              : 0.16;
    const sparkColor = note === 'A' ? 0x38bdf8 : 0xfacc15;
    this.spawnDustBurst(
      this.px + Math.sin(this.pYaw) * 0.35,
      this.py + 1.58,
      this.pz + Math.cos(this.pYaw) * 0.35,
      sparkColor,
      5
    );
  }

  public applyOcarinaSong(songId: OcarinaSongId): void {
    soundEngine.playSongSuccess();
    if (songId === 'sun') {
      this.timeOfDay =
        this.timeOfDay === 'day' ? 'sunset' : this.timeOfDay === 'sunset' ? 'night' : 'day';
      const label =
        this.timeOfDay === 'day'
          ? 'Amanhecer Radiante'
          : this.timeOfDay === 'sunset'
            ? 'Entardecer Dourado'
            : 'Noite Estrelada';
      this.showDialogue([
        {
          speaker: 'Canção do Sol',
          text: `O poder da Ocarina transformou o céu de Hyrule em: ${label}!`,
        },
      ]);
    } else if (songId === 'zelda') {
      this.hp = this.maxHp;
      this.magic = 100;
      this.spawnDustBurst(this.px, this.py + 1.2, this.pz, 0x38bdf8, 18);
      this.showDialogue([
        {
          speaker: 'Canção de Zelda',
          text: 'Uma melodia serena da Família Real envolve você — todos os seus Corações e Energia Mágica foram restaurados!',
        },
      ]);
    } else if (songId === 'storms') {
      this.isRaining = !this.isRaining;
      this.showDialogue([
        {
          speaker: 'Canção das Tempestades',
          text: this.isRaining
            ? 'Nuvens sagradas cobrem Hyrule e a chuva mística começa a cair!'
            : 'A tempestade se dissipa e a brisa calma retorna ao vale.',
        },
      ]);
    } else if (songId === 'epona') {
      this.speedBoostTimer = 45;
      this.spawnDustBurst(this.px, this.py + 0.8, this.pz, 0xf59e0b, 16);
      this.showDialogue([
        {
          speaker: 'Canção de Epona',
          text: 'O espírito veloz de Epona abençoa seus passos! Sua velocidade de corrida aumentou por 45 segundos!',
        },
      ]);
    } else if (songId === 'saria') {
      const story = this.computeStoryState();
      this.spawnDustBurst(this.px, this.py + 1.4, this.pz, 0x22c55e, 14);
      this.showDialogue([
        {
          speaker: 'Saria (Canção de Saria)',
          text: `Link! Estou aqui se precisar de direção: "${story.storyObjective}"`,
        },
      ]);
    } else if (songId === 'time') {
      this.hp = Math.min(this.maxHp, this.hp + 4);
      this.magic = 100;
      this.spawnDustBurst(this.px, this.py + 1.5, this.pz, 0x818cf8, 20);
      const nearTemple = Math.abs(this.px) < 12 && this.pz < -85;
      if (nearTemple && !this.hasMasterSword && this.stones.kokiri && this.stones.goron && this.stones.zora) {
        this.showDialogue([
          {
            speaker: 'Canção do Tempo',
            text: 'O Altar do Tempo ressoa com as Três Pedras Espirituais! Aproxime-se do Pedestal e pressione E para erguer a Espada Mestra!',
          },
        ]);
      } else {
        this.showDialogue([
          {
            speaker: 'Canção do Tempo',
            text: 'Os sinos do Templo do Tempo ecoam pelos séculos, restaurando sua magia e +2 Corações!',
          },
        ]);
      }
    }
    this.mode = 'playing';
    this.reflectionRefreshTimer = 0.85;
    this.emitHud(true);
  }

  // --- Combat Helpers ---

  private getCollectedSkulltulaCount(): number {
    let count = 0;
    for (const sk of this.skulltulas) {
      if (sk.collected) count++;
    }
    return count;
  }

  private getSwordDamage(isSpin = false): number {
    const base =
      this.swordTier === 'biggoron'
        ? 4
        : this.swordTier === 'master'
          ? 3
          : this.swordTier === 'kokiri'
            ? 2
            : 1;
    const skCount = this.getCollectedSkulltulaCount();
    const courageBonus = skCount >= 30 ? 2 : skCount >= 15 ? 1 : 0;
    return (isSpin ? base + 2 : base) + courageBonus;
  }

  private startSwordHoldOrSwing(): void {
    if (this.rollTimer > 0 || this.spinActiveTimer > 0) return;
    this.performSwordSwing();
    this.spinCharging = true;
    this.spinCharge = 0;
  }

  private releaseSwordHold(): void {
    if (this.spinCharging && this.spinCharge >= 0.95 && this.magic >= 25) {
      this.magic = Math.max(0, this.magic - 25);
      this.spinActiveTimer = 0.44;
      this.hitIdsThisSwing.clear();
      soundEngine.playSpinAttack();
      this.spawnDustBurst(this.px, this.py + 0.8, this.pz, 0x60a5fa, 14);
    }
    this.spinCharging = false;
    this.spinCharge = 0;
  }

  private performSwordSwing(): void {
    if (this.attackTimer > 0.05) return;
    this.attackTimer = this.attackDuration;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 0.65;
    this.hitIdsThisSwing.clear();
    soundEngine.playSwordSlash(this.comboStep);

    // Slight forward lunge when swinging
    this.pvx += Math.sin(this.pYaw) * 3.1;
    this.pvz += Math.cos(this.pYaw) * 3.1;
  }

  private spawnDustBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 3.8;
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 1.5 + Math.random() * 3.2,
        vz: Math.sin(angle) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  private spawnDrop(x: number, y: number, z: number, forceHeart = false): void {
    const isHeart = forceHeart || (this.hp < this.maxHp && Math.random() < 0.35);
    const value = Math.random() < 0.25 ? 5 : 1;
    const mesh = isHeart
      ? createHeartPickup()
      : createRupee(value === 5 ? 0x3b82f6 : 0x22c55e);
    mesh.position.set(x, y + 0.2, z);
    this.scene.add(mesh);
    this.pickups.push({
      kind: isHeart ? 'heart' : 'rupee',
      value: isHeart ? 2 : value,
      mesh,
      x,
      y: y + 0.2,
      z,
      vy: 4.5,
      age: 0,
    });
  }

  // --- Main Loop ---

  private tick = (): void => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += delta;

    let weatherX = this.px;
    let weatherY = this.py;
    let weatherZ = this.pz;
    if (this.mode === 'title') {
      weatherX = this.camera.position.x * 0.45;
      weatherY = 4.5;
      weatherZ = -22;
    } else if (this.mode === 'intro') {
      if (this.introPhase === 0) {
        weatherX = -16;
        weatherY = 5.0;
        weatherZ = -74;
      } else if (this.introPhase === 1 || this.introPhase === 2) {
        weatherX = this.hero.navi.position.x;
        weatherY = this.hero.navi.position.y;
        weatherZ = this.hero.navi.position.z;
      }
    }
    const weatherZone = getZoneNameAt(weatherX, weatherZ);
    this.world.setAtmosphere(
      this.timeOfDay,
      this.isRaining,
      this.elapsed,
      delta,
      weatherX,
      weatherY,
      weatherZ,
      weatherZone
    );

    if (this.mode === 'title') {
      this.updateTitleCamera(delta);
    } else if (this.mode === 'intro') {
      this.updateIntroCutscene(delta);
      this.updateParticles(delta);
    } else if (this.mode === 'playing' || this.mode === 'victory') {
      if (this.mode === 'playing') {
        this.playTimeSeconds += delta;
        this.autoSaveTimer += delta;
        if (this.autoSaveTimer >= 15) {
          this.autoSaveTimer = 0;
          this.saveGame();
        }
      }
      this.updatePlayer(delta);
      this.updateEnemies(delta);
      const settled = this.resolveWorldCollisions(this.px, this.py, this.pz, 0.48, true);
      if (groundHeightAt(settled.x, settled.z) - this.py <= 0.55) {
        this.px = settled.x;
        this.pz = settled.z;
        const floorAfter = groundHeightAt(this.px, this.pz);
        if (this.py < floorAfter) this.py = floorAfter;
        this.hero.root.position.set(this.px, this.py, this.pz);
      }
      this.updatePickupsAndChests(delta);
      this.updateParticles(delta);
      this.updateGameplayCamera(delta);
    } else if (this.mode === 'ocarina') {
      this.updateParticles(delta);
      this.updateGameplayCamera(delta);
    }

    if (this.mode !== 'intro') {
      this.animateHeroAndNavi(delta);
    }

    if (!this.isSoftwareGl && this.composer) {
      if (this.reflectionRefreshTimer > 0) {
        this.reflectionRefreshTimer -= delta;
        if (this.reflectionRefreshTimer <= 0) {
          this.world.updateReflections(this.renderer, this.scene, this.px, this.py, this.pz);
        }
      }
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.elapsed - this.lastHudEmit > 0.12) {
      this.emitHud(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleCamera(_delta: number): void {
    // Classic Ocarina of Time scenic flyover across expanded Hyrule Field, Castle, Ranch & Kokiri
    const t = this.elapsed * 0.11;
    const rad = 52;
    this.camera.position.set(
      Math.sin(t) * rad,
      19 + Math.sin(this.elapsed * 0.22) * 3.0,
      -12 + Math.cos(t) * rad
    );
    this.camera.lookAt(Math.sin(t * 0.5) * 14, 4.5, -24);
  }

  private updateIntroCutscene(delta: number): void {
    this.introTimer += delta;
    this.introPhaseElapsed += delta;
    const t = this.introTimer;

    // Subtle Navi wing animation throughout intro
    const flap = Math.sin(this.elapsed * 30) * 0.6;
    this.hero.naviWingL.rotation.z = 0.5 + flap;
    this.hero.naviWingR.rotation.z = -0.5 - flap;

    if (this.introPhase < 0) {
      this.introPhase = 0;
      this.introPhaseElapsed = 0;
      this.introCaption = {
        speaker: 'Lenda de Hyrule',
        text: 'Há eras antigas, as Três Deusas Douradas forjaram a sagrada Triforce sobre as terras de Hyrule...',
      };
      voiceEngine.speak(this.introCaption.speaker, this.introCaption.text, 'intro_0');
      this.emitHud(true);
    }

    if (this.introPhase === 0) {
      // Phase 0: Hyrule Castle & Temple of Time panoramic descent
      const p = Math.min(1, this.introPhaseElapsed / 5.2);
      this.camera.position.set(
        THREE.MathUtils.lerp(-18, -32, p),
        THREE.MathUtils.lerp(24, 14, p),
        THREE.MathUtils.lerp(-35, -62, p)
      );
      this.camera.lookAt(-12, 4, -84);
      this.hero.navi.position.set(-72, 10, 82);

      if (
        this.introPhaseElapsed >= 5.2 &&
        (!voiceEngine.isSpeaking() || this.introPhaseElapsed >= 13.5)
      ) {
        this.introPhase = 1;
        this.introPhaseElapsed = 0;
        soundEngine.playFairyChime();
        this.introCaption = {
          speaker: 'Grande Árvore Deku',
          text: 'Uma sombra maligna avança do deserto, Navi... Voe depressa até o menino sem fada na Vila Kokiri!',
        };
        voiceEngine.speak(this.introCaption.speaker, this.introCaption.text, 'intro_1');
        this.emitHud(true);
      }
    } else if (this.introPhase === 1) {
      // Phase 1: Great Deku Tree calls Navi inside Kokiri Woods
      const p = Math.min(1, this.introPhaseElapsed / 5.2);
      this.camera.position.set(
        THREE.MathUtils.lerp(-60, -64, p),
        THREE.MathUtils.lerp(9.5, 6.2, p),
        THREE.MathUtils.lerp(72, 74, p)
      );
      this.camera.lookAt(-76, 5.2, 86);
      this.hero.navi.position.set(
        THREE.MathUtils.lerp(-71, -60, p),
        THREE.MathUtils.lerp(6.4, 4.8, p) + Math.sin(t * 7) * 0.2,
        THREE.MathUtils.lerp(81, 74, p)
      );

      if (
        this.introPhaseElapsed >= 5.2 &&
        (!voiceEngine.isSpeaking() || this.introPhaseElapsed >= 13.5)
      ) {
        this.introPhase = 2;
        this.introPhaseElapsed = 0;
        soundEngine.playFairyChime();
        this.introCaption = {
          speaker: 'Navi, a Fada',
          text: 'Ei! Acorde, Link!! O destino de toda Hyrule começa hoje — saia já da sua cabana!',
        };
        voiceEngine.speak(this.introCaption.speaker, this.introCaption.text, 'intro_2');
        this.emitHud(true);
      }
    } else if (this.introPhase === 2) {
      // Phase 2: Navi sweeps over Kokiri Village houses to Link's House
      const p = Math.min(1, this.introPhaseElapsed / 5.0);
      const nx = THREE.MathUtils.lerp(-58, -36.5, p);
      const nz = THREE.MathUtils.lerp(74, 65.2, p);
      const ny = groundHeightAt(nx, nz) + 2.2 + Math.sin(t * 8) * 0.22;
      this.hero.navi.position.set(nx, ny, nz);
      this.camera.position.set(nx + 5.5, ny + 2.5, nz + 6.5);
      this.camera.lookAt(nx, ny - 0.3, nz);

      if (
        this.introPhaseElapsed >= 5.0 &&
        (!voiceEngine.isSpeaking() || this.introPhaseElapsed >= 13.0)
      ) {
        this.introPhase = 3;
        this.introPhaseElapsed = 0;
        this.introCaption = {
          speaker: 'Narrador',
          text: 'E assim desperta o jovem escolhido que um dia será conhecido como o Herói do Tempo...',
        };
        voiceEngine.speak(this.introCaption.speaker, this.introCaption.text, 'intro_3');
        this.emitHud(true);
      }
    } else if (this.introPhase === 3) {
      // Phase 3: Settling behind Link outside Casa do Link — waits for final words to finish cleanly!
      const p = Math.min(1, this.introPhaseElapsed / 4.2);
      this.hero.navi.position.set(
        this.px + Math.cos(t * 3) * 0.8,
        this.py + 2.1 + Math.sin(t * 4) * 0.16,
        this.pz + Math.sin(t * 3) * 0.8
      );
      this.camera.position.set(
        THREE.MathUtils.lerp(-31, this.px + Math.sin(0.35) * 6.8, p),
        THREE.MathUtils.lerp(this.py + 4.8, this.py + 4.1, p),
        THREE.MathUtils.lerp(71.5, this.pz + Math.cos(0.35) * 6.8, p)
      );
      this.camera.lookAt(this.px, this.py + 1.35, this.pz);

      if (
        this.introPhaseElapsed >= 4.2 &&
        (!voiceEngine.isSpeaking() || this.introPhaseElapsed >= 12.0)
      ) {
        this.finishIntro();
      }
    } else {
      this.finishIntro();
    }
  }

  private resolveWorldCollisions(
    x: number,
    _y: number,
    z: number,
    radius: number,
    includeDynamic: boolean,
    ignoreEnemyId?: string
  ): { x: number; z: number } {
    let rx = x;
    let rz = z;

    const pushCircle = (cx: number, cz: number, cr: number) => {
      const dx = rx - cx;
      const dz = rz - cz;
      const minD = cr + radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minD * minD) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const s = minD / dist;
          rx = cx + dx * s;
          rz = cz + dz * s;
        } else {
          rz = cz + minD;
        }
      }
    };

    const pushBoxLocal = (
      lx: number,
      lz: number,
      minX: number,
      maxX: number,
      minZ: number,
      maxZ: number
    ): { x: number; z: number } => {
      let outX = lx;
      let outZ = lz;
      const clampedX = Math.max(minX, Math.min(maxX, outX));
      const clampedZ = Math.max(minZ, Math.min(maxZ, outZ));
      const dx = outX - clampedX;
      const dz = outZ - clampedZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= radius * radius) return { x: outX, z: outZ };

      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const pen = radius - dist;
        outX += (dx / dist) * pen;
        outZ += (dz / dist) * pen;
      } else {
        const dLeft = Math.abs(outX - minX);
        const dRight = Math.abs(maxX - outX);
        const dTop = Math.abs(outZ - minZ);
        const dBot = Math.abs(maxZ - outZ);
        const m = Math.min(dLeft, dRight, dTop, dBot);
        if (m === dLeft) outX = minX - radius;
        else if (m === dRight) outX = maxX + radius;
        else if (m === dTop) outZ = minZ - radius;
        else outZ = maxZ + radius;
      }
      return { x: outX, z: outZ };
    };

    const pushBox = (minX: number, maxX: number, minZ: number, maxZ: number) => {
      const res = pushBoxLocal(rx, rz, minX, maxX, minZ, maxZ);
      rx = res.x;
      rz = res.z;
    };

    const pushOrientedBox = (
      bx: number,
      bz: number,
      halfX: number,
      halfZ: number,
      rotY: number
    ) => {
      const dx = rx - bx;
      const dz = rz - bz;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const res = pushBoxLocal(lx, lz, -halfX, halfX, -halfZ, halfZ);
      rx = bx + res.x * cos + res.z * sin;
      rz = bz - res.x * sin + res.z * cos;
    };

    const maxPlayR = WORLD_PLAYABLE_RADIUS - radius;

    for (let pass = 0; pass < 3; pass++) {
      for (const col of this.world.colliders) {
        if (col.type === 'circle') {
          pushCircle(col.x, col.z, col.r);
        } else {
          pushBox(col.minX, col.maxX, col.minZ, col.maxZ);
        }
      }

      for (const ch of this.chests) {
        pushOrientedBox(ch.x, ch.z, 0.68, 0.48, ch.rot);
      }
      for (const sg of this.signs) {
        pushOrientedBox(sg.x, sg.z, 0.58, 0.16, sg.rot);
      }
      for (const d of this.destructibles) {
        if (d.alive && d.kind === 'pot') {
          pushCircle(d.x, d.z, 0.42);
        }
      }
      for (const st of this.stoneEntities) {
        if (!st.collected) {
          pushCircle(st.x, st.z, 0.72);
        }
      }

      if (includeDynamic) {
        for (const npc of this.npcs) {
          if (npc.visible) {
            const npcR =
              npc.kind === 'darunia'
                ? 0.96
                : npc.kind === 'rauru' || npc.kind === 'kaepora'
                  ? 0.68
                  : 0.58;
            pushCircle(npc.x, npc.z, npcR);
          }
        }
        for (const en of this.enemies) {
          if (en.state !== 'dead' && en.id !== ignoreEnemyId) {
            pushCircle(en.x, en.z, en.radius);
          }
        }
      }

      const rad = Math.hypot(rx, rz);
      if (rad > maxPlayR) {
        const s = maxPlayR / rad;
        rx *= s;
        rz *= s;
      }
    }

    return { x: rx, z: rz };
  }

  private updatePlayer(delta: number): void {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - delta);
    if (this.stoneWarnTimer > 0) this.stoneWarnTimer = Math.max(0, this.stoneWarnTimer - delta);
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer = Math.max(0, this.speedBoostTimer - delta);
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= delta;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.grounded) {
      this.coyoteTimer = 0.1;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    this.magic = Math.min(100, this.magic + delta * 6);

    if (this.spinCharging && this.magic >= 25) {
      this.spinCharge = Math.min(1, this.spinCharge + delta * 1.25);
    }
    if (this.spinActiveTimer > 0) {
      this.spinActiveTimer -= delta;
      this.checkSwordHits(3.15, this.getSwordDamage(true), true);
    }
    if (this.attackTimer > 0) {
      this.attackTimer -= delta;
      if (this.attackTimer > 0.06 && this.attackTimer < this.attackDuration * 0.85) {
        this.checkSwordHits(2.55, this.getSwordDamage(false), false);
      }
    }

    // Gather movement input relative to camera yaw
    let ix = this.virtualMove.x;
    let iz = this.virtualMove.z;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    let inputLen = Math.hypot(ix, iz);
    if (inputLen < 0.08) {
      ix = 0;
      iz = 0;
      inputLen = 0;
    } else if (inputLen > 1) {
      ix /= inputLen;
      iz /= inputLen;
      inputLen = 1;
    }

    const forwardX = -Math.sin(this.camYaw);
    const forwardZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    const moveWorldX = rightX * ix - forwardX * iz;
    const moveWorldZ = rightZ * ix - forwardZ * iz;

    if (this.rollTimer > 0) {
      this.rollTimer -= delta;
      const t = THREE.MathUtils.clamp(1 - this.rollTimer / this.rollDuration, 0, 1);
      const curve = 0.68 + 0.68 * Math.sin(t * Math.PI);
      const rollSpeed = (this.speedBoostTimer > 0 ? 15.6 : 13.0) * curve;
      this.pvx = Math.sin(this.pYaw) * rollSpeed;
      this.pvz = Math.cos(this.pYaw) * rollSpeed;
      this.checkPotRollSmash();
      if (this.rollTimer <= 0) {
        this.rollTimer = 0;
        this.spawnDustBurst(this.px, this.py + 0.08, this.pz, 0xd6d3d1, 5);
      }
    } else {
      // Brisk, responsive movement across Hyrule (9.2 normal, 13.2 with Canção de Epona, 4.8 shield)
      const baseSpeed = this.isShielding
        ? 4.8
        : this.speedBoostTimer > 0
          ? 13.2
          : 9.2;
      const targetVx = moveWorldX * baseSpeed;
      const targetVz = moveWorldZ * baseSpeed;
      this.pvx = THREE.MathUtils.damp(this.pvx, targetVx, 14, delta);
      this.pvz = THREE.MathUtils.damp(this.pvz, targetVz, 14, delta);

      const locked = this.getLockedEnemy();
      if (locked && (this.isShielding || inputLen > 0.05 || this.attackTimer > 0)) {
        const targetAngle = Math.atan2(locked.x - this.px, locked.z - this.pz);
        this.pYaw = this.dampAngle(this.pYaw, targetAngle, 14, delta);
      } else if (inputLen > 0.08 && this.attackTimer <= 0) {
        const targetAngle = Math.atan2(moveWorldX, moveWorldZ);
        this.pYaw = this.dampAngle(this.pYaw, targetAngle, 14, delta);
      }
    }

    const prevGround = groundHeightAt(this.px, this.pz);
    const totalDx = this.pvx * delta;
    const totalDz = this.pvz * delta;
    const steps = Math.max(1, Math.min(8, Math.ceil(Math.hypot(totalDx, totalDz) / 0.12)));
    const stepDx = totalDx / steps;
    const stepDz = totalDz / steps;
    const maxStepUp = 0.52;

    let curX = this.px;
    let curZ = this.pz;

    for (let s = 0; s < steps; s++) {
      let nextX = curX + stepDx;
      let nextZ = curZ + stepDz;

      const resolved = this.resolveWorldCollisions(nextX, this.py, nextZ, 0.48, true);
      nextX = resolved.x;
      nextZ = resolved.z;

      const nextGround = groundHeightAt(nextX, nextZ);
      if (nextGround - this.py > maxStepUp) {
        const slideX = this.resolveWorldCollisions(nextX, this.py, curZ, 0.48, true);
        const slideZ = this.resolveWorldCollisions(curX, this.py, nextZ, 0.48, true);
        if (groundHeightAt(slideX.x, slideX.z) - this.py <= maxStepUp) {
          nextX = slideX.x;
          nextZ = slideX.z;
        } else if (groundHeightAt(slideZ.x, slideZ.z) - this.py <= maxStepUp) {
          nextX = slideZ.x;
          nextZ = slideZ.z;
        } else {
          nextX = curX;
          nextZ = curZ;
        }
      }
      curX = nextX;
      curZ = nextZ;
    }

    this.px = curX;
    this.pz = curZ;
    const floorY = groundHeightAt(this.px, this.pz);

    // Classic OoT auto-jump when running off a ledge drop
    if (this.grounded && prevGround - floorY > 0.65 && Math.hypot(this.pvx, this.pvz) > 4.0) {
      this.pvy = 5.0;
      this.grounded = false;
      soundEngine.playRoll();
    }

    if (!this.grounded || this.py > floorY + 0.05) {
      this.pvy -= 22 * delta;
      this.py += this.pvy * delta;
      if (this.py <= floorY) {
        this.py = floorY;
        this.pvy = 0;
        this.grounded = true;
      }
    } else {
      this.py = THREE.MathUtils.damp(this.py, floorY, 22, delta);
    }

    // Shallow wading slowdown in water (negated by Zora Blue Tunic!)
    if (isWaterAt(this.px, this.pz) && this.py < WATER_LEVEL) {
      this.py = Math.max(this.py, WATER_LEVEL - 0.55);
      if (this.tunicTier !== 'zora') {
        this.pvx *= 0.92;
        this.pvz *= 0.92;
      }
    }

    this.hero.root.position.set(this.px, this.py, this.pz);
    this.hero.root.rotation.y = this.pYaw;

    // Keep shadow frustum centered around player
    this.world.sunLight.position.set(this.px + 26, this.py + 38, this.pz + 16);
    this.world.sunLight.target.position.set(this.px, this.py, this.pz);
    this.world.sunLight.target.updateMatrixWorld();

    // Check Spiritual Stone collection (gated by guardian boss)
    for (const st of this.stoneEntities) {
      if (st.collected) continue;
      if (Math.hypot(st.x - this.px, st.z - this.pz) < 2.35) {
        const boss = this.enemies.find((e) => e.stoneKey === st.kind && e.state !== 'dead');
        if (boss) {
          if (this.stoneWarnTimer <= 0 && !this.dialogue) {
            this.stoneWarnTimer = 4.0;
            this.showDialogue([
              {
                speaker: 'Selo Mágico',
                text: `A ${st.label} está protegida pelo selo de ${boss.name}! Derrote o guardião primeiro para libertar a pedra.`,
              },
            ]);
          }
        } else {
          st.collected = true;
          st.mesh.visible = false;
          this.stones[st.kind] = true;
          soundEngine.playChestFanfare();
          this.spawnDustBurst(st.x, st.y + 1.1, st.z, 0xfacc15, 20);
          const remaining =
            (this.stones.kokiri ? 0 : 1) +
            (this.stones.goron ? 0 : 1) +
            (this.stones.zora ? 0 : 1);
          this.showDialogue([
            {
              speaker: st.label,
              text:
                remaining === 0
                  ? `Você conquistou a ${st.label}! Todas as 3 Pedras Espirituais foram reunidas — parta para o Templo do Tempo ao norte!`
                  : `Você obteve a ${st.label}! Ainda faltam ${remaining} Pedra(s) Espiritual(is) para abrir a Porta do Tempo.`,
            },
          ]);
          this.saveGame();
        }
      }
    }
  }

  private checkPotRollSmash(): void {
    for (const d of this.destructibles) {
      if (!d.alive || d.kind !== 'pot') continue;
      if (Math.hypot(d.x - this.px, d.z - this.pz) < 1.2) {
        this.destroyProp(d);
      }
    }
  }

  private checkSwordHits(range: number, damage: number, is360: boolean): void {
    const fwdX = Math.sin(this.pYaw);
    const fwdZ = Math.cos(this.pYaw);

    for (const d of this.destructibles) {
      if (!d.alive) continue;
      const dx = d.x - this.px;
      const dz = d.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < range) {
        if (!is360 && dist > 0.2) {
          const dot = (dx * fwdX + dz * fwdZ) / dist;
          if (dot < 0.15) continue;
        }
        this.destroyProp(d);
      }
    }

    for (const en of this.enemies) {
      if (en.state === 'dead' || this.hitIdsThisSwing.has(en.id)) continue;
      const dx = en.x - this.px;
      const dz = en.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < range + en.radius) {
        if (!is360 && dist > 0.2) {
          const dot = (dx * fwdX + dz * fwdZ) / dist;
          if (dot < 0.1) continue;
        }
        this.hitIdsThisSwing.add(en.id);
        en.hp -= damage;
        en.hitFlash = 0.22;
        en.state = 'stun';
        en.timer = 0.28;

        const nx = dist > 0.01 ? dx / dist : fwdX;
        const nz = dist > 0.01 ? dz / dist : fwdZ;
        en.vx = nx * 8.5;
        en.vz = nz * 8.5;

        soundEngine.playEnemyHit();
        this.spawnDustBurst(en.x, en.y + 1.0, en.z, 0xfef08a, 8);

        if (en.hp <= 0) {
          en.state = 'dead';
          en.mesh.visible = false;
          if (!en.isBoss) {
            en.respawnTimer = 48;
          }
          this.enemiesDefeated++;
          if (this.lockedEnemyId === en.id) {
            this.lockedEnemyId = null;
            this.zReticle.visible = false;
          }
          this.spawnDustBurst(en.x, en.y + 0.9, en.z, 0xa855f7, 22);
          this.spawnDrop(en.x, en.y, en.z, en.kind === 'guardian' || Boolean(en.isBoss));

          if (en.stoneKey) {
            const st = this.stoneEntities.find((s) => s.kind === en.stoneKey);
            if (st) {
              if (st.sealObj) st.sealObj.visible = false;
              this.spawnDustBurst(st.x, st.y + 1.2, st.z, 0xfacc15, 18);
              this.showDialogue([
                {
                  speaker: 'Navi',
                  text: `Você derrotou ${en.name}! O selo da ${st.label} foi quebrado — aproxime-se da joia para recolhê-la!`,
                },
              ]);
            }
          } else if (en.medallionKey) {
            let rewardMsg = '';
            if (en.medallionKey === 'forest') {
              this.medallions.forest = true;
              rewardMsg = 'Phantom Ganon caiu! Saria despertou e concedeu o Medalhão da Floresta!';
            } else if (en.medallionKey === 'fire') {
              this.medallions.fire = true;
              rewardMsg = 'Volvagia foi derrotado! Darunia despertou e concedeu o Medalhão do Fogo!';
            } else if (en.medallionKey === 'water') {
              this.medallions.water = true;
              rewardMsg = 'Morpha foi destruída! Princesa Ruto concedeu o Medalhão da Água!';
            } else if (en.medallionKey === 'shadow') {
              this.medallions.shadow = true;
              rewardMsg = 'Bongo Bongo foi vencido! Impa despertou e concedeu o Medalhão das Sombras!';
            } else if (en.medallionKey === 'spirit') {
              this.medallions.spirit = true;
              rewardMsg = 'Twinrova caiu diante de você! Nabooru concedeu o Medalhão do Espírito!';
            }
            this.hp = Math.min(this.maxHp, this.hp + 6);
            soundEngine.playChestFanfare();
            this.spawnDustBurst(en.x, en.y + 1.4, en.z, 0x38bdf8, 22);

            const allSixMedallions =
              this.medallions.light &&
              this.medallions.forest &&
              this.medallions.fire &&
              this.medallions.water &&
              this.medallions.shadow &&
              this.medallions.spirit;

            if (allSixMedallions && !this.ganondorfSpawned) {
              const sheikNpc = this.npcs.find((n) => n.id === 'npc_sheik');
              if (sheikNpc) {
                sheikNpc.visible = false;
                sheikNpc.mesh.visible = false;
              }
              const ganon = this.enemies.find((e) => e.id === 'boss_ganondorf');
              if (ganon) {
                ganon.hp = ganon.maxHp;
                ganon.x = ganon.homeX;
                ganon.z = ganon.homeZ;
                ganon.y = groundHeightAt(ganon.x, ganon.z);
                ganon.vx = 0;
                ganon.vz = 0;
                ganon.state = 'chase';
                ganon.mesh.visible = true;
                ganon.mesh.position.set(ganon.x, ganon.y, ganon.z);
                this.ganondorfSpawned = true;
              }
              this.timeOfDay = 'night';
              this.isRaining = true;
              this.reflectionRefreshTimer = 0.15;
              this.showDialogue([
                { speaker: 'Despertar dos Sábios', text: rewardMsg },
                {
                  speaker: 'Ganondorf, Rei do Mal',
                  text: 'Hahaha! Sheik revelou ser a Princesa Zelda — e agora a Triforce da Sabedoria está em minhas mãos! Venha me enfrentar diante do Templo do Tempo!',
                },
              ]);
            } else {
              this.showDialogue([{ speaker: 'Despertar dos Sábios', text: rewardMsg }]);
            }
          } else if (en.id === 'boss_ganondorf') {
            this.ganondorfDefeated = true;
            this.spawnDustBurst(en.x, en.y + 1.5, en.z, 0xef4444, 34);
            const beast = this.enemies.find((e) => e.id === 'boss_ganon_beast');
            if (beast) {
              const bx = Math.abs(en.x) < 16 ? en.x : 0;
              const bz = en.z > -70 && en.z < -42 ? en.z : -58;
              beast.hp = beast.maxHp;
              beast.x = bx;
              beast.z = bz;
              beast.y = groundHeightAt(bx, bz);
              beast.vx = 0;
              beast.vz = 0;
              beast.state = 'chase';
              beast.mesh.visible = true;
              beast.mesh.position.set(beast.x, beast.y, beast.z);
              this.ganonBeastSpawned = true;
              this.lockedEnemyId = beast.id;
            }
            this.showDialogue([
              {
                speaker: 'Ganon, Rei das Trevas',
                text: 'Aaaargh!! Com o poder sombrio da Triforce, abandonarei minha forma humana! Contemple Ganon, o Rei das Trevas!!',
              },
            ]);
          } else if (en.id === 'boss_ganon_beast') {
            this.ganonDefeated = true;
            this.timeOfDay = 'day';
            this.isRaining = false;
            this.reflectionRefreshTimer = 0.15;
            const zeldaNpc = this.npcs.find((n) => n.id === 'npc_zelda');
            if (zeldaNpc) {
              zeldaNpc.visible = true;
              zeldaNpc.mesh.visible = true;
            }
            soundEngine.playChestFanfare();
            this.spawnDustBurst(en.x, en.y + 1.8, en.z, 0xfacc15, 38);
            this.mode = 'victory';
            this.showDialogue([
              {
                speaker: 'Princesa Zelda & os Seis Sábios',
                text: 'O golpe final da sua lâmina selou Ganon no Reino Sagrado! A paz e a luz da Triforce retornaram para sempre a Hyrule!',
              },
            ]);
          }

          if (en.isBoss) {
            this.saveGame();
          }
          this.emitHud(true);
        }
      }
    }
  }

  private destroyProp(d: PropDestructible): void {
    d.alive = false;
    d.mesh.visible = false;
    d.respawnTimer = 25;
    if (d.kind === 'pot') {
      soundEngine.playPotBreak();
      this.spawnDustBurst(d.x, d.y + 0.4, d.z, 0xc26d43, 9);
      if (Math.random() < 0.78) this.spawnDrop(d.x, d.y, d.z, false);
    } else {
      soundEngine.playSwordSlash(0);
      this.spawnDustBurst(d.x, d.y + 0.3, d.z, 0x4ade80, 7);
      if (Math.random() < 0.48) this.spawnDrop(d.x, d.y, d.z, false);
    }
  }

  private updateEnemies(delta: number): void {
    for (const en of this.enemies) {
      if (en.state === 'dead') {
        if (!en.isBoss && en.respawnTimer !== undefined && en.respawnTimer > 0) {
          en.respawnTimer -= delta;
          if (en.respawnTimer <= 0) {
            en.hp = en.maxHp;
            en.x = en.homeX;
            en.z = en.homeZ;
            en.y = groundHeightAt(en.x, en.z);
            en.vx = 0;
            en.vz = 0;
            en.state = 'idle';
            en.mesh.position.set(en.x, en.y, en.z);
            en.mesh.visible = true;
          }
        }
        continue;
      }

      if (en.hitFlash > 0) {
        en.hitFlash -= delta;
        en.mesh.scale.setScalar(1 + Math.sin(en.hitFlash * 40) * 0.08);
      } else {
        en.mesh.scale.setScalar(1);
      }

      const dx = this.px - en.x;
      const dz = this.pz - en.z;
      const dist = Math.hypot(dx, dz);

      if (en.state === 'stun') {
        en.timer -= delta;
        en.vx = THREE.MathUtils.damp(en.vx, 0, 8, delta);
        en.vz = THREE.MathUtils.damp(en.vz, 0, 8, delta);
        if (en.timer <= 0) en.state = 'chase';
      } else if (en.state === 'idle') {
        if (dist < en.aggroRange) {
          en.state = 'chase';
        } else if (en.kind === 'baba') {
          en.yaw += delta * 0.6;
        } else {
          const hx = en.homeX - en.x;
          const hz = en.homeZ - en.z;
          if (Math.hypot(hx, hz) > 1.5) {
            en.yaw = this.dampAngle(en.yaw, Math.atan2(hx, hz), 4, delta);
            en.vx = Math.sin(en.yaw) * 1.4;
            en.vz = Math.cos(en.yaw) * 1.4;
          } else {
            en.vx = 0;
            en.vz = 0;
          }
        }
      } else if (en.state === 'chase') {
        if (dist > en.aggroRange * 1.7) {
          en.state = 'idle';
        } else {
          en.yaw = this.dampAngle(en.yaw, Math.atan2(dx, dz), 7, delta);
          if (dist < en.attackRange) {
            en.state = 'windup';
            en.timer = en.kind === 'guardian' || en.isBoss ? 0.56 : 0.45;
            en.vx = 0;
            en.vz = 0;
          } else if (en.kind !== 'baba') {
            const spd =
              en.kind === 'chuchu'
                ? 2.8
                : en.kind === 'ganondorf'
                  ? 4.1
                  : en.kind === 'ganon_beast'
                    ? 3.8
                    : en.kind === 'phantom_ganon' || en.kind === 'twinrova' || en.kind === 'bongo'
                      ? 3.6
                      : en.kind === 'volvagia' || en.kind === 'morpha'
                        ? 3.4
                        : en.kind === 'dodongo'
                          ? 3.1
                          : en.kind === 'gohma' || en.kind === 'barinade'
                            ? 3.3
                            : en.kind === 'guardian'
                              ? 2.6
                              : 3.3;
            en.vx = Math.sin(en.yaw) * spd;
            en.vz = Math.cos(en.yaw) * spd;
          }
        }
      } else if (en.state === 'windup') {
        en.timer -= delta;
        en.yaw = this.dampAngle(en.yaw, Math.atan2(dx, dz), 8, delta);
        if (en.armObj) {
          en.armObj.rotation.x = THREE.MathUtils.damp(en.armObj.rotation.x, -1.35, 12, delta);
        }
        if (en.babaHeadObj) {
          en.babaHeadObj.position.z = THREE.MathUtils.damp(
            en.babaHeadObj.position.z,
            -0.25,
            12,
            delta
          );
        }

        if (en.timer <= 0) {
          en.state = 'attack';
          en.timer = 0.25;
          if (dist < en.attackRange + 0.85) {
            this.damagePlayer(en.damage, en.x, en.z);
          }
        }
      } else if (en.state === 'attack') {
        en.timer -= delta;
        if (en.armObj) {
          en.armObj.rotation.x = THREE.MathUtils.damp(en.armObj.rotation.x, 0.9, 18, delta);
        }
        if (en.babaHeadObj) {
          en.babaHeadObj.position.z = THREE.MathUtils.damp(
            en.babaHeadObj.position.z,
            0.55,
            18,
            delta
          );
        }

        if (en.timer <= 0) {
          en.state = 'chase';
          if (en.armObj) en.armObj.rotation.x = 0;
          if (en.babaHeadObj) en.babaHeadObj.position.z = 0.05;
        }
      }

      if (en.kind !== 'baba') {
        const nextEx = en.x + en.vx * delta;
        const nextEz = en.z + en.vz * delta;
        const res = this.resolveWorldCollisions(nextEx, en.y, nextEz, en.radius, true, en.id);
        if (groundHeightAt(res.x, res.z) - en.y <= 0.75) {
          en.x = res.x;
          en.z = res.z;
        }
        const pdx = en.x - this.px;
        const pdz = en.z - this.pz;
        const minP = en.radius + 0.48;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist < minP) {
          if (pdist > 0.001) {
            en.x = this.px + (pdx / pdist) * minP;
            en.z = this.pz + (pdz / pdist) * minP;
          } else {
            en.z = this.pz + minP;
          }
          const clamped = this.resolveWorldCollisions(en.x, en.y, en.z, en.radius, true, en.id);
          en.x = clamped.x;
          en.z = clamped.z;
        }
      }
      en.y = groundHeightAt(en.x, en.z);
      const hop =
        en.kind === 'chuchu' && en.state === 'chase'
          ? Math.abs(Math.sin(this.elapsed * 6)) * 0.45
          : en.kind === 'barinade' ||
              en.kind === 'phantom_ganon' ||
              en.kind === 'twinrova' ||
              en.kind === 'bongo' ||
              en.kind === 'volvagia'
            ? Math.sin(this.elapsed * 3.8 + en.homeX) * 0.24
            : 0;
      en.mesh.position.set(en.x, en.y + hop, en.z);
      en.mesh.rotation.y = en.yaw;
    }
  }

  private damagePlayer(amount: number, fromX: number, fromZ: number): void {
    if (this.invulnTimer > 0) return;

    if (this.isShielding) {
      const toEnemyX = fromX - this.px;
      const toEnemyZ = fromZ - this.pz;
      const len = Math.hypot(toEnemyX, toEnemyZ) || 1;
      const fwdX = Math.sin(this.pYaw);
      const fwdZ = Math.cos(this.pYaw);
      const dot = (toEnemyX / len) * fwdX + (toEnemyZ / len) * fwdZ;
      if (dot > 0.15) {
        soundEngine.playShieldParry();
        this.spawnDustBurst(
          this.px + fwdX * 0.6,
          this.py + 1.0,
          this.pz + fwdZ * 0.6,
          0x93c5fd,
          10
        );
        this.invulnTimer = 0.25;
        return;
      }
    }

    // Goron Tunic halves incoming enemy/boss damage
    const finalDamage =
      this.tunicTier === 'goron' ? Math.max(1, Math.floor(amount * 0.5)) : amount;
    this.hp = Math.max(0, this.hp - finalDamage);
    this.invulnTimer = 0.85;
    soundEngine.playPlayerHurt();
    this.spawnDustBurst(this.px, this.py + 1.0, this.pz, 0xef4444, 10);

    const kdx = this.px - fromX;
    const kdz = this.pz - fromZ;
    const klen = Math.hypot(kdx, kdz) || 1;
    this.pvx = (kdx / klen) * 7.5;
    this.pvz = (kdz / klen) * 7.5;

    if (this.hp <= 0) {
      this.mode = 'gameover';
    }
    this.emitHud(true);
  }

  private updatePickupsAndChests(delta: number): void {
    for (const d of this.destructibles) {
      if (!d.alive) {
        d.respawnTimer -= delta;
        if (d.respawnTimer <= 0) {
          d.alive = true;
          d.mesh.visible = true;
        }
      }
    }

    for (const ch of this.chests) {
      if (ch.opened && ch.openProgress < 1) {
        ch.openProgress = Math.min(1, ch.openProgress + delta * 3.2);
        if (ch.lidObj) {
          ch.lidObj.rotation.x = -ch.openProgress * 1.85;
        }
      }
    }

    for (const st of this.stoneEntities) {
      if (!st.collected) {
        if (st.relicPivot) {
          st.relicPivot.rotation.y += delta * 1.5;
          st.relicPivot.position.y = 1.15 + Math.sin(this.elapsed * 2.5) * 0.08;
        }
        if (st.sealObj && st.sealObj.visible) {
          st.sealObj.rotation.y -= delta * 1.2;
          st.sealObj.rotation.x += delta * 0.7;
        }
      }
    }

    for (const sk of this.skulltulas) {
      if (sk.collected) continue;
      if (sk.pivotObj) {
        sk.pivotObj.rotation.y += delta * 2.3;
        sk.pivotObj.position.y = 0.45 + Math.sin(this.elapsed * 3.1 + sk.x) * 0.12;
      }
      if (Math.hypot(sk.x - this.px, sk.z - this.pz) < 1.55) {
        sk.collected = true;
        sk.mesh.visible = false;
        this.rupees += 15;
        const count = this.getCollectedSkulltulaCount();
        this.spawnDustBurst(sk.x, sk.y + 0.75, sk.z, 0xfacc15, 18);

        if (count % 5 === 0 || count === 1) {
          soundEngine.playChestFanfare();
          let rewardMsg = '';
          if (count === 1) {
            rewardMsg =
              'Você coletou o 1º Medalhão de Skulltula Dourada (1/30)! Reúna os 30 espalhados pelas 12 regiões de Hyrule para ganhar Corações e poder heroico!';
          } else if (count === 5) {
            this.maxHp = Math.min(40, this.maxHp + 2);
            this.hp = this.maxHp;
            rewardMsg =
              '5/30 Skulltulas Douradas coletadas! A Bênção da Casa das Skulltulas concedeu +1 Coração Máximo!';
          } else if (count === 10) {
            this.maxHp = Math.min(40, this.maxHp + 2);
            this.hp = this.maxHp;
            this.rupees += 50;
            rewardMsg =
              '10/30 Skulltulas Douradas coletadas! Você recebeu +1 Coração Máximo e +50 Rupias!';
          } else if (count === 15) {
            rewardMsg =
              '15/30 Skulltulas Douradas coletadas! O poder da Coragem aumentou o dano de todas as suas espadas em +1!';
          } else if (count === 20) {
            this.maxHp = Math.min(40, this.maxHp + 2);
            this.hp = this.maxHp;
            this.unlockTunic('goron');
            rewardMsg =
              '20/30 Skulltulas Douradas! +1 Coração Máximo e Túnica Goron desbloqueada nos Equipamentos!';
          } else if (count === 25) {
            this.maxHp = Math.min(40, this.maxHp + 2);
            this.hp = this.maxHp;
            this.unlockTunic('zora');
            rewardMsg =
              '25/30 Skulltulas Douradas! +1 Coração Máximo e Túnica Zora desbloqueada nos Equipamentos!';
          } else if (count === 30) {
            this.maxHp = Math.min(40, this.maxHp + 4);
            this.hp = this.maxHp;
            this.rupees += 100;
            rewardMsg =
              'Lenda das 30/30 Skulltulas Douradas! +2 Corações Máximos, +100 Rupias e +2 de Dano Heroico Supremo!';
          }
          if (!this.dialogue) {
            this.showDialogue([{ speaker: 'Skulltula Dourada', text: rewardMsg }]);
          }
        } else {
          soundEngine.playRupee();
        }
        this.saveGame();
        this.emitHud(true);
      }
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.age += delta;
      p.vy -= 18 * delta;
      p.y += p.vy * delta;
      const floor = groundHeightAt(p.x, p.z);
      if (p.y < floor) {
        p.y = floor;
        p.vy = 0;
      }
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y += delta * 2.4;

      if (p.age > 0.22 && Math.hypot(p.x - this.px, p.z - this.pz) < 1.35) {
        if (p.kind === 'rupee') {
          this.rupees += p.value;
          soundEngine.playRupee();
        } else {
          this.hp = Math.min(this.maxHp, this.hp + p.value);
          soundEngine.playHeart();
        }
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
        this.emitHud(true);
      } else if (p.age > 24) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateParticles(delta: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= delta;
      pt.vy -= 10 * delta;
      pt.mesh.position.x += pt.vx * delta;
      pt.mesh.position.y += pt.vy * delta;
      pt.mesh.position.z += pt.vz * delta;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      (pt.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
      pt.mesh.scale.setScalar(0.4 + alpha * 0.7);
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  private updateGameplayCamera(delta: number): void {
    if (this.mode === 'ocarina') {
      this.zReticle.visible = false;
      const frontAngle = this.pYaw + 0.42;
      _camDesired.set(
        this.px + Math.sin(frontAngle) * 3.05,
        this.py + 1.62,
        this.pz + Math.cos(frontAngle) * 3.05
      );
      const camFloor = groundHeightAt(_camDesired.x, _camDesired.z) + 0.6;
      if (_camDesired.y < camFloor) _camDesired.y = camFloor;

      _camTarget.set(this.px, this.py + 0.96, this.pz);
      const ocaLerp = 1 - Math.exp(-8 * delta);
      this.camera.position.lerp(_camDesired, ocaLerp);
      this.camFocus.lerp(_camTarget, ocaLerp);
      this.camera.lookAt(this.camFocus);
      return;
    }

    // Two-shot Zelda conversation framing when talking to an NPC or Great Deku Tree
    if (this.dialogue && (this.talkingNpcId || this.talkingToDeku)) {
      this.zReticle.visible = false;
      const talkingNpc = this.talkingNpcId
        ? this.npcs.find((n) => n.id === this.talkingNpcId && n.visible)
        : null;
      const partnerX = talkingNpc ? talkingNpc.x : -76;
      const partnerZ = talkingNpc ? talkingNpc.z : 86;
      const partnerY = talkingNpc ? talkingNpc.y + 1.15 : groundHeightAt(-76, 86) + 2.4;

      const dx = partnerX - this.px;
      const dz = partnerZ - this.pz;
      const len = Math.hypot(dx, dz) || 1;
      const rightX = -dz / len;
      const rightZ = dx / len;
      const midX = (this.px + partnerX) * 0.5;
      const midZ = (this.pz + partnerZ) * 0.5;
      const midY = (this.py + 1.15 + partnerY) * 0.5;

      const camSideDist = talkingNpc ? 3.55 : 5.4;
      const camBackOffset = talkingNpc ? -1.45 : -2.6;
      _camDesired.set(
        midX + rightX * camSideDist + (dx / len) * camBackOffset,
        midY + (talkingNpc ? 0.55 : 1.15),
        midZ + rightZ * camSideDist + (dz / len) * camBackOffset
      );
      const camFloor = groundHeightAt(_camDesired.x, _camDesired.z) + 0.65;
      if (_camDesired.y < camFloor) _camDesired.y = camFloor;

      // Aim slightly below eye midpoint so both characters sit above bottom dialogue box
      _camTarget.set(midX, midY - 0.12, midZ);
      const talkLerp = 1 - Math.exp(-7.5 * delta);
      this.camera.position.lerp(_camDesired, talkLerp);
      this.camFocus.lerp(_camTarget, talkLerp);
      this.camera.lookAt(this.camFocus);
      return;
    }

    const locked = this.getLockedEnemy();

    if (locked) {
      const dx = locked.x - this.px;
      const dz = locked.z - this.pz;
      const targetYaw = Math.atan2(-dx, -dz);
      this.camTargetYaw = targetYaw;
      this.camYaw = this.dampAngle(this.camYaw, targetYaw, 10, delta);

      const distBack = 6.2;
      _camDesired.set(
        this.px + Math.sin(this.camYaw) * distBack,
        this.py + 3.2,
        this.pz + Math.cos(this.camYaw) * distBack
      );
      _camTarget.set(
        (this.px + locked.x) * 0.5,
        (this.py + locked.y) * 0.5 + 1.2,
        (this.pz + locked.z) * 0.5
      );

      this.zReticle.visible = true;
      this.zReticle.position.set(locked.x, locked.y + 1.15, locked.z);
      this.zReticle.rotation.y += delta * 3.5;

      const camFloor = groundHeightAt(_camDesired.x, _camDesired.z) + 0.8;
      if (_camDesired.y < camFloor) _camDesired.y = camFloor;

      const camLerp = 1 - Math.exp(-14 * delta);
      this.camera.position.lerp(_camDesired, camLerp);
      this.camFocus.lerp(_camTarget, camLerp);
      this.camera.lookAt(this.camFocus);
    } else {
      this.zReticle.visible = false;
      this.camYaw = this.dampAngle(this.camYaw, this.camTargetYaw, 26, delta);
      this.camPitch = THREE.MathUtils.damp(this.camPitch, this.camTargetPitch, 26, delta);

      const focusLerp = 1 - Math.exp(-16 * delta);
      _camTarget.set(this.px, this.py + 1.35, this.pz);
      this.camFocus.lerp(_camTarget, focusLerp);

      const camDist = 7.4;
      const horiz = Math.cos(this.camPitch) * camDist;
      const vert = Math.sin(this.camPitch) * camDist + 0.45;
      _camDesired.set(
        this.camFocus.x + Math.sin(this.camYaw) * horiz,
        this.camFocus.y + vert,
        this.camFocus.z + Math.cos(this.camYaw) * horiz
      );

      const camFloor = groundHeightAt(_camDesired.x, _camDesired.z) + 0.85;
      if (_camDesired.y < camFloor) _camDesired.y = camFloor;

      this.camera.position.copy(_camDesired);
      this.camera.lookAt(this.camFocus);
    }
  }

  private animateHeroAndNavi(delta: number): void {
    const speed = Math.hypot(this.pvx, this.pvz);
    if (this.ocarinaNoteTimer > 0) {
      this.ocarinaNoteTimer = Math.max(0, this.ocarinaNoteTimer - delta);
    }

    this.hero.bodyPivot.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    // Reset NPC limbs smoothly unless currently engaged in dialogue
    const isConversing =
      Boolean(this.dialogue) &&
      this.mode === 'playing' &&
      (this.talkingNpcId !== null || this.talkingToDeku);

    for (const npc of this.npcs) {
      if (!npc.visible) continue;
      if (isConversing && npc.id === this.talkingNpcId) {
        const talkPhase = this.elapsed;
        if (npc.headObj) {
          npc.headObj.rotation.x = THREE.MathUtils.damp(
            npc.headObj.rotation.x,
            Math.sin(talkPhase * 5.2) * 0.11 + 0.04,
            12,
            delta
          );
          npc.headObj.rotation.y = THREE.MathUtils.damp(
            npc.headObj.rotation.y,
            Math.sin(talkPhase * 2.7) * 0.1,
            10,
            delta
          );
        }
        if (npc.armLObj) {
          npc.armLObj.rotation.x = THREE.MathUtils.damp(
            npc.armLObj.rotation.x,
            -0.55 + Math.sin(talkPhase * 4.6) * 0.34,
            10,
            delta
          );
          npc.armLObj.rotation.z = THREE.MathUtils.damp(
            npc.armLObj.rotation.z,
            0.18 + Math.sin(talkPhase * 3.4) * 0.1,
            10,
            delta
          );
        }
        if (npc.armRObj) {
          npc.armRObj.rotation.x = THREE.MathUtils.damp(
            npc.armRObj.rotation.x,
            -0.62 + Math.cos(talkPhase * 5.0) * 0.38,
            10,
            delta
          );
          npc.armRObj.rotation.z = THREE.MathUtils.damp(
            npc.armRObj.rotation.z,
            -0.18 - Math.cos(talkPhase * 3.4) * 0.1,
            10,
            delta
          );
        }
      } else {
        if (npc.headObj) {
          npc.headObj.rotation.x = THREE.MathUtils.damp(npc.headObj.rotation.x, 0, 10, delta);
          npc.headObj.rotation.y = THREE.MathUtils.damp(npc.headObj.rotation.y, 0, 10, delta);
        }
        if (npc.armLObj) {
          npc.armLObj.rotation.x = THREE.MathUtils.damp(npc.armLObj.rotation.x, 0, 10, delta);
          npc.armLObj.rotation.z = THREE.MathUtils.damp(npc.armLObj.rotation.z, 0, 10, delta);
        }
        if (npc.armRObj) {
          npc.armRObj.rotation.x = THREE.MathUtils.damp(npc.armRObj.rotation.x, 0, 10, delta);
          npc.armRObj.rotation.z = THREE.MathUtils.damp(npc.armRObj.rotation.z, 0, 10, delta);
        }
      }
    }

    if (this.mode === 'ocarina') {
      this.hero.ocarina.visible = true;
      this.hero.swordGroup.visible = false;
      this.hero.shieldGroup.visible = false;
      (this.hero.slashArc.material as THREE.MeshBasicMaterial).opacity = 0;

      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, 0, 14, delta);
      this.hero.bodyPivot.rotation.y = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.y, 0, 14, delta);
      this.hero.bodyPivot.rotation.z = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.z, 0, 14, delta);
      this.hero.bodyPivot.position.y = THREE.MathUtils.damp(this.hero.bodyPivot.position.y, 0, 14, delta);
      this.hero.bodyPivot.position.z = THREE.MathUtils.damp(this.hero.bodyPivot.position.z, 0, 14, delta);

      this.hero.leftLeg.rotation.x = THREE.MathUtils.damp(this.hero.leftLeg.rotation.x, 0, 12, delta);
      this.hero.rightLeg.rotation.x = THREE.MathUtils.damp(this.hero.rightLeg.rotation.x, 0, 12, delta);
      this.hero.torso.position.y = 0.78 + Math.sin(this.elapsed * 3.0) * 0.018;
      this.hero.torso.rotation.x = THREE.MathUtils.damp(this.hero.torso.rotation.x, 0.04, 10, delta);
      this.hero.mouthLine.scale.y = THREE.MathUtils.damp(this.hero.mouthLine.scale.y, 1, 12, delta);

      const noteActive = this.ocarinaNoteTimer > 0;
      const targetHeadPitch = noteActive
        ? -this.ocarinaNoteTilt * 0.85
        : Math.sin(this.elapsed * 2.2) * 0.04;
      const targetHeadTilt =
        Math.sin(this.elapsed * 2.1) * 0.045 +
        (noteActive ? Math.sin(this.ocarinaNoteTimer * 18) * 0.05 : 0);
      this.hero.head.rotation.x = THREE.MathUtils.damp(this.hero.head.rotation.x, targetHeadPitch, 14, delta);
      this.hero.head.rotation.y = THREE.MathUtils.damp(this.hero.head.rotation.y, 0, 14, delta);
      this.hero.head.rotation.z = THREE.MathUtils.damp(this.hero.head.rotation.z, targetHeadTilt, 14, delta);
      this.hero.hatTip.rotation.x = Math.sin(this.elapsed * 2.0) * 0.07;

      const flutterL = noteActive ? Math.sin(this.ocarinaNoteTimer * 26) * 0.04 : 0;
      const flutterR = noteActive ? Math.cos(this.ocarinaNoteTimer * 26) * 0.04 : 0;
      this.hero.leftShoulder.rotation.x = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.x, -2.08, 14, delta);
      this.hero.leftShoulder.rotation.y = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.y, 0, 14, delta);
      this.hero.leftShoulder.rotation.z = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.z, 0.52 + flutterL, 14, delta);

      this.hero.rightShoulder.rotation.x = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.x, -2.08, 14, delta);
      this.hero.rightShoulder.rotation.y = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.y, 0, 14, delta);
      this.hero.rightShoulder.rotation.z = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.z, -0.52 - flutterR, 14, delta);

      _vec3.set(
        this.px - Math.cos(this.pYaw) * 0.72,
        this.py + 1.88 + Math.sin(this.elapsed * 3.8) * 0.14,
        this.pz + Math.sin(this.pYaw) * 0.72
      );
      this.hero.navi.position.lerp(_vec3, 1 - Math.exp(-8 * delta));
      const flap = Math.sin(this.elapsed * 28) * 0.55;
      this.hero.naviWingL.rotation.z = 0.5 + flap;
      this.hero.naviWingR.rotation.z = -0.5 - flap;
      return;
    }

    this.hero.ocarina.visible = false;
    this.hero.swordGroup.visible = true;
    this.hero.shieldGroup.visible = true;

    const slashMat = this.hero.slashArc.material as THREE.MeshBasicMaterial;

    // 1. Tucked Somersault Roll Animation (torso-center pivot keeps Link cleanly above floor)
    if (this.rollTimer > 0) {
      const t = THREE.MathUtils.clamp(1 - this.rollTimer / this.rollDuration, 0, 1);
      const tuck = Math.sin(t * Math.PI);
      const rotX = t * Math.PI * 2;
      const c = 0.72;
      const centerH = c - tuck * 0.16 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.24;

      this.hero.bodyPivot.rotation.x = rotX;
      this.hero.bodyPivot.rotation.y = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.y, 0, 18, delta);
      this.hero.bodyPivot.rotation.z = Math.sin(t * Math.PI * 2) * 0.06;
      this.hero.bodyPivot.position.y = centerH - c * Math.cos(rotX);
      this.hero.bodyPivot.position.z = -c * Math.sin(rotX);

      this.hero.leftLeg.rotation.x = -1.25 * tuck;
      this.hero.rightLeg.rotation.x = -1.25 * tuck;
      this.hero.torso.position.y = 0.74;
      this.hero.torso.rotation.x = 0.48 * tuck;
      this.hero.head.rotation.x = 0.56 * tuck;
      this.hero.head.rotation.y = 0;
      this.hero.head.rotation.z = 0;
      this.hero.hatTip.rotation.x = -0.75 * tuck;
      this.hero.mouthLine.scale.y = 1;

      this.hero.leftShoulder.rotation.x = -1.05 * tuck;
      this.hero.leftShoulder.rotation.y = 0;
      this.hero.leftShoulder.rotation.z = 0.35 * tuck;
      this.hero.rightShoulder.rotation.x = -1.05 * tuck;
      this.hero.rightShoulder.rotation.y = 0;
      this.hero.rightShoulder.rotation.z = -0.35 * tuck;
      slashMat.opacity = 0;
    } else if (isConversing) {
      // 2. Expressive Hero Conversation Pose & Lip/Gesture Animation
      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, 0, 16, delta);
      this.hero.bodyPivot.rotation.y = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.y, 0, 16, delta);
      this.hero.bodyPivot.rotation.z = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.z, 0, 16, delta);
      this.hero.bodyPivot.position.y = THREE.MathUtils.damp(this.hero.bodyPivot.position.y, 0, 16, delta);
      this.hero.bodyPivot.position.z = THREE.MathUtils.damp(this.hero.bodyPivot.position.z, 0, 16, delta);

      this.hero.leftLeg.rotation.x = THREE.MathUtils.damp(this.hero.leftLeg.rotation.x, 0, 12, delta);
      this.hero.rightLeg.rotation.x = THREE.MathUtils.damp(this.hero.rightLeg.rotation.x, 0, 12, delta);
      this.hero.torso.position.y = 0.75 + Math.sin(this.elapsed * 3.1) * 0.02;
      this.hero.torso.rotation.x = THREE.MathUtils.damp(this.hero.torso.rotation.x, 0.05, 10, delta);
      this.hero.hatTip.rotation.x = Math.sin(this.elapsed * 2.3) * 0.07;

      const t = this.elapsed;
      this.hero.head.rotation.x = THREE.MathUtils.damp(
        this.hero.head.rotation.x,
        Math.sin(t * 4.4) * 0.09 + 0.03,
        12,
        delta
      );
      this.hero.head.rotation.y = THREE.MathUtils.damp(
        this.hero.head.rotation.y,
        Math.sin(t * 2.1) * 0.08,
        10,
        delta
      );
      this.hero.head.rotation.z = THREE.MathUtils.damp(
        this.hero.head.rotation.z,
        Math.sin(t * 1.9) * 0.04,
        10,
        delta
      );
      this.hero.mouthLine.scale.y = 1 + Math.abs(Math.sin(t * 13)) * 1.8;

      this.hero.leftShoulder.rotation.x = THREE.MathUtils.damp(
        this.hero.leftShoulder.rotation.x,
        -0.42 + Math.sin(t * 4.5) * 0.22,
        10,
        delta
      );
      this.hero.leftShoulder.rotation.y = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.y, 0, 10, delta);
      this.hero.leftShoulder.rotation.z = THREE.MathUtils.damp(
        this.hero.leftShoulder.rotation.z,
        0.16 + Math.sin(t * 3.2) * 0.08,
        10,
        delta
      );

      this.hero.rightShoulder.rotation.x = THREE.MathUtils.damp(
        this.hero.rightShoulder.rotation.x,
        -0.55 + Math.cos(t * 4.1) * 0.24,
        10,
        delta
      );
      this.hero.rightShoulder.rotation.y = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.y, 0, 10, delta);
      this.hero.rightShoulder.rotation.z = THREE.MathUtils.damp(
        this.hero.rightShoulder.rotation.z,
        -0.18 - Math.cos(t * 3.2) * 0.08,
        10,
        delta
      );
      slashMat.opacity = 0;
    } else {
      // 3. Standard Exploration & Combat Animation
      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, 0, 18, delta);
      this.hero.bodyPivot.rotation.z = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.z, 0, 18, delta);
      this.hero.bodyPivot.position.y = THREE.MathUtils.damp(this.hero.bodyPivot.position.y, 0, 18, delta);
      this.hero.bodyPivot.position.z = THREE.MathUtils.damp(this.hero.bodyPivot.position.z, 0, 18, delta);

      this.hero.head.rotation.x = THREE.MathUtils.damp(this.hero.head.rotation.x, 0, 12, delta);
      this.hero.head.rotation.y = THREE.MathUtils.damp(this.hero.head.rotation.y, 0, 12, delta);
      this.hero.head.rotation.z = THREE.MathUtils.damp(this.hero.head.rotation.z, 0, 12, delta);
      this.hero.mouthLine.scale.y = THREE.MathUtils.damp(this.hero.mouthLine.scale.y, 1, 14, delta);
      this.hero.leftShoulder.rotation.z = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.z, 0, 12, delta);

      if (!this.grounded) {
        this.hero.leftLeg.rotation.x = THREE.MathUtils.damp(this.hero.leftLeg.rotation.x, 0.55, 14, delta);
        this.hero.rightLeg.rotation.x = THREE.MathUtils.damp(this.hero.rightLeg.rotation.x, -0.45, 14, delta);
        this.hero.torso.position.y = THREE.MathUtils.damp(this.hero.torso.position.y, 0.78, 14, delta);
        this.hero.torso.rotation.x = THREE.MathUtils.damp(this.hero.torso.rotation.x, 0.16, 12, delta);
        this.hero.hatTip.rotation.x = THREE.MathUtils.damp(this.hero.hatTip.rotation.x, -0.45, 12, delta);
      } else if (speed > 0.45) {
        this.walkCycle += delta * Math.min(speed, 11.5) * 1.25;
        const swing = Math.sin(this.walkCycle) * 0.65;
        this.hero.leftLeg.rotation.x = swing;
        this.hero.rightLeg.rotation.x = -swing;
        this.hero.torso.position.y = 0.74 + Math.abs(Math.cos(this.walkCycle)) * 0.06;
        this.hero.torso.rotation.x = 0.12;
        this.hero.hatTip.rotation.x = -0.25 + Math.sin(this.walkCycle * 2) * 0.14;
      } else {
        this.hero.leftLeg.rotation.x = THREE.MathUtils.damp(this.hero.leftLeg.rotation.x, 0, 12, delta);
        this.hero.rightLeg.rotation.x = THREE.MathUtils.damp(this.hero.rightLeg.rotation.x, 0, 12, delta);
        this.hero.torso.position.y = 0.74 + Math.sin(this.elapsed * 2.4) * 0.025;
        this.hero.torso.rotation.x = THREE.MathUtils.damp(this.hero.torso.rotation.x, 0, 10, delta);
        this.hero.hatTip.rotation.x = Math.sin(this.elapsed * 1.8) * 0.06;
      }

      if (this.isShielding) {
        this.hero.leftShoulder.rotation.x = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.x, -1.15, 16, delta);
        this.hero.leftShoulder.rotation.y = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.y, -0.55, 16, delta);
      } else {
        const idleSwing = speed > 0.45 ? -Math.sin(this.walkCycle) * 0.45 : 0;
        this.hero.leftShoulder.rotation.x = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.x, idleSwing, 12, delta);
        this.hero.leftShoulder.rotation.y = THREE.MathUtils.damp(this.hero.leftShoulder.rotation.y, 0, 12, delta);
      }

      if (this.spinActiveTimer > 0) {
        const st = 1 - this.spinActiveTimer / 0.44;
        this.hero.bodyPivot.rotation.y = st * Math.PI * 4;
        this.hero.rightShoulder.rotation.x = -Math.PI / 2;
        this.hero.rightShoulder.rotation.z = -1.2;
        slashMat.opacity = 0.85 * (1 - st * 0.5);
        this.hero.slashArc.rotation.z = st * Math.PI * 4;
        this.hero.slashArc.scale.setScalar(1.35);
      } else if (this.attackTimer > 0) {
        this.hero.bodyPivot.rotation.y = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.y, 0, 16, delta);
        const t = 1 - this.attackTimer / this.attackDuration;
        const swingAngle = (t - 0.45) * 2.4;
        this.hero.rightShoulder.rotation.x = -1.35;
        this.hero.rightShoulder.rotation.y = this.comboStep === 1 ? -swingAngle : swingAngle;
        this.hero.rightShoulder.rotation.z = this.comboStep === 2 ? 0.2 : -0.8;
        slashMat.opacity = Math.sin(t * Math.PI) * 0.85;
        this.hero.slashArc.rotation.z = this.pYaw + (this.comboStep === 1 ? -swingAngle : swingAngle);
        this.hero.slashArc.scale.setScalar(1.0);
      } else if (this.spinCharging && this.spinCharge > 0.1) {
        this.hero.rightShoulder.rotation.x = -0.8;
        this.hero.rightShoulder.rotation.y = -0.9;
        slashMat.opacity = this.spinCharge * 0.3;
        this.hero.slashArc.scale.setScalar(0.6 + this.spinCharge * 0.4);
      } else {
        this.hero.bodyPivot.rotation.y = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.y, 0, 14, delta);
        const armSwing = speed > 0.45 ? Math.sin(this.walkCycle) * 0.45 : 0;
        this.hero.rightShoulder.rotation.x = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.x, armSwing, 12, delta);
        this.hero.rightShoulder.rotation.y = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.y, 0, 12, delta);
        this.hero.rightShoulder.rotation.z = THREE.MathUtils.damp(this.hero.rightShoulder.rotation.z, 0, 12, delta);
        slashMat.opacity = 0;
      }
    }

    const locked = this.getLockedEnemy();
    if (locked) {
      _vec3.set(locked.x, locked.y + 2.2 + Math.sin(this.elapsed * 5) * 0.15, locked.z);
    } else {
      _vec3.set(
        this.px + Math.cos(this.elapsed * 1.9) * 0.95,
        this.py + 2.05 + Math.sin(this.elapsed * 3.4) * 0.22,
        this.pz + Math.sin(this.elapsed * 1.9) * 0.95
      );
    }
    this.hero.navi.position.lerp(_vec3, 1 - Math.exp(-8 * delta));
    const flap = Math.sin(this.elapsed * 28) * 0.55;
    this.hero.naviWingL.rotation.z = 0.5 + flap;
    this.hero.naviWingR.rotation.z = -0.5 - flap;
  }

  private getLockedEnemy(): EnemyEntity | null {
    if (!this.lockedEnemyId) return null;
    const found = this.enemies.find((e) => e.id === this.lockedEnemyId && e.state !== 'dead');
    if (!found || Math.hypot(found.x - this.px, found.z - this.pz) > 25) {
      this.lockedEnemyId = null;
      return null;
    }
    return found;
  }

  private computeActionPrompt(): string | null {
    if (this.dialogue) {
      return this.dialogueQueue.length > 0 ? 'Continuar (E)' : 'Fechar (E)';
    }
    for (const ch of this.chests) {
      if (!ch.opened && Math.hypot(ch.x - this.px, ch.z - this.pz) < 2.8) {
        return 'Abrir Baú (E)';
      }
    }
    if (!this.hasMasterSword && Math.hypot(this.px, this.pz + 100.5) < 3.6) {
      return 'Puxar Espada Mestra (E)';
    }
    for (const npc of this.npcs) {
      if (npc.visible && Math.hypot(npc.x - this.px, npc.z - this.pz) < 3.2) {
        return `Falar com ${npc.name.split(',')[0]} (E)`;
      }
    }
    for (const s of this.signs) {
      if (Math.hypot(s.x - this.px, s.z - this.pz) < 2.8) {
        return 'Ler Placa (E)';
      }
    }
    if (Math.hypot(this.px + 76, this.pz - 86) < 9.2) {
      return 'Falar com Árvore Deku (E)';
    }
    return null;
  }

  private computeStoryState(): {
    storyChapter: number;
    storyTitle: string;
    storyObjective: string;
  } {
    if (this.ganonDefeated) {
      return {
        storyChapter: 24,
        storyTitle: 'A Lenda de Hyrule Cumprida',
        storyObjective: 'Ganon foi selado! Complete 30/30 Skulltulas e todos os baús de Hyrule.',
      };
    }
    if (this.ganonBeastSpawned) {
      return {
        storyChapter: 23,
        storyTitle: 'Ganon, o Rei das Trevas',
        storyObjective: 'Derrube a forma monstruosa final de Ganon na Praça do Mercado!',
      };
    }
    if (this.ganondorfSpawned) {
      return {
        storyChapter: 22,
        storyTitle: 'Confronto contra Ganondorf',
        storyObjective: 'Enfrente Ganondorf diante do Templo do Tempo para libertar Zelda!',
      };
    }
    if (this.hasMasterSword) {
      const medalCount =
        (this.medallions.light ? 1 : 0) +
        (this.medallions.forest ? 1 : 0) +
        (this.medallions.fire ? 1 : 0) +
        (this.medallions.water ? 1 : 0) +
        (this.medallions.shadow ? 1 : 0) +
        (this.medallions.spirit ? 1 : 0);

      if (medalCount >= 6) {
        return {
          storyChapter: 21,
          storyTitle: 'O Chamado dos Seis Sábios',
          storyObjective: 'Prepare-se diante do Templo do Tempo para a batalha decisiva!',
        };
      }
      if (!this.medallions.forest) {
        if (!this.talkedSaria) {
          return {
            storyChapter: 12,
            storyTitle: 'Sete Anos Depois — O Despertar',
            storyObjective: `Fale com Saria na Vila Kokiri sobre a ameaça no Bosque Deku (${medalCount}/6 Medalhões).`,
          };
        }
        return {
          storyChapter: 13,
          storyTitle: 'O Templo da Floresta',
          storyObjective: `Retorne ao Bosque Deku e derrote Phantom Ganon (${medalCount}/6 Medalhões).`,
        };
      }
      if (!this.medallions.fire) {
        if (!this.talkedDarunia) {
          return {
            storyChapter: 14,
            storyTitle: 'O Rugido da Montanha da Morte',
            storyObjective: `Suba a Montanha da Morte e fale com Darunia sobre Volvagia (${medalCount}/6 Medalhões).`,
          };
        }
        return {
          storyChapter: 15,
          storyTitle: 'A Cratera de Volvagia',
          storyObjective: `Derrote o dragão Volvagia na Montanha da Morte (${medalCount}/6 Medalhões).`,
        };
      }
      if (!this.medallions.water) {
        if (!this.talkedRuto) {
          return {
            storyChapter: 16,
            storyTitle: 'Águas Congeladas dos Zoras',
            storyObjective: `Converse com a Princesa Ruto no Domínio Zora antes de ir ao Lago Hylia (${medalCount}/6).`,
          };
        }
        return {
          storyChapter: 17,
          storyTitle: 'O Templo da Água',
          storyObjective: `Atravesse a ponte do Lago Hylia e derrote Morpha (${medalCount}/6 Medalhões).`,
        };
      }
      if (!this.medallions.shadow) {
        if (!this.talkedImpa) {
          return {
            storyChapter: 18,
            storyTitle: 'Vila Kakariko em Perigo',
            storyObjective: `Encontre Impa na Vila Kakariko para saber do mal no Cemitério (${medalCount}/6).`,
          };
        }
        return {
          storyChapter: 19,
          storyTitle: 'A Sombra do Poço — Bongo Bongo',
          storyObjective: `Enfrente Bongo Bongo no Cemitério das Sombras (${medalCount}/6 Medalhões).`,
        };
      }
      if (!this.talkedNabooru) {
        return {
          storyChapter: 20,
          storyTitle: 'O Colosso do Deserto Gerudo',
          storyObjective: `Atravesse a ponte Gerudo, fale com Nabooru e vença Twinrova (${medalCount}/6).`,
        };
      }
      return {
        storyChapter: 20,
        storyTitle: 'O Templo do Espírito — Twinrova',
        storyObjective: `Derrote as bruxas Twinrova no Colosso do Deserto (${medalCount}/6 Medalhões).`,
      };
    }

    if (this.stones.kokiri && this.stones.goron && this.stones.zora) {
      return {
        storyChapter: 11,
        storyTitle: 'O Pedestal do Tempo',
        storyObjective: 'Leve as 3 Pedras ao Pedestal do Templo do Tempo e erga a Espada Mestra!',
      };
    }
    if (this.stones.kokiri && this.stones.goron) {
      const barinadeAlive = this.enemies.some((e) => e.id === 'boss_barinade' && e.state !== 'dead');
      if (!barinadeAlive) {
        return {
          storyChapter: 10,
          storyTitle: 'A Safira Real dos Zoras',
          storyObjective: 'Recolha a Safira Zora junto à cachoeira do Domínio Zora!',
        };
      }
      if (this.talkedRuto) {
        return {
          storyChapter: 9,
          storyTitle: 'Nas Entranhas de Barinade',
          storyObjective: 'Derrote o guardião elétrico Barinade na lagoa do Domínio Zora!',
        };
      }
      return {
        storyChapter: 8,
        storyTitle: 'Jornada ao Domínio Zora',
        storyObjective: 'Vá ao nordeste até o Domínio Zora e fale com a Princesa Ruto.',
      };
    }
    if (this.stones.kokiri) {
      const dodongoAlive = this.enemies.some((e) => e.id === 'boss_dodongo' && e.state !== 'dead');
      if (!dodongoAlive) {
        return {
          storyChapter: 7,
          storyTitle: 'O Rubi da Irmandade Goron',
          storyObjective: 'Recolha o Rubi Goron liberado na cratera da Montanha da Morte!',
        };
      }
      if (this.talkedDarunia) {
        return {
          storyChapter: 6,
          storyTitle: 'A Caverna de Rei Dodongo',
          storyObjective: 'Enfrente Rei Dodongo na Montanha da Morte para ganhar o Rubi Goron!',
        };
      }
      if (this.talkedZelda) {
        return {
          storyChapter: 5,
          storyTitle: 'Rumo à Montanha da Morte',
          storyObjective: 'Suba a Montanha da Morte a leste de Kakariko e fale com Darunia.',
        };
      }
      return {
        storyChapter: 4,
        storyTitle: 'Audiência no Castelo de Hyrule',
        storyObjective: 'Fale com a Princesa Zelda nos jardins do Castelo a noroeste do Mercado.',
      };
    }

    const gohmaAlive = this.enemies.some((e) => e.id === 'boss_gohma' && e.state !== 'dead');
    if (!gohmaAlive) {
      return {
        storyChapter: 3,
        storyTitle: 'A Esmeralda Kokiri Libertada',
        storyObjective: 'Aproxime-se da Esmeralda Kokiri no Bosque Deku para recolhê-la!',
      };
    }
    if (this.talkedDeku) {
      return {
        storyChapter: 2,
        storyTitle: 'A Maldição da Rainha Gohma',
        storyObjective: 'Derrote Rainha Gohma no Bosque da Árvore Deku usando sua espada e Mira-Z!',
      };
    }
    return {
      storyChapter: 1,
      storyTitle: 'O Despertar Kokiri',
      storyObjective: 'Pegue sua Espada Kokiri no baú próximo e fale com a Grande Árvore Deku!',
    };
  }

  private dampAngle(current: number, target: number, lambda: number, delta: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * delta));
  }

  private emitHud(force: boolean): void {
    if (!force && this.elapsed - this.lastHudEmit < 0.12) return;
    this.lastHudEmit = this.elapsed;

    const locked = this.getLockedEnemy();
    const minimapEntities: MinimapEntity[] = [
      { x: 0, z: -98, type: 'temple' },
      { x: -76, z: 86, type: 'deku' },
    ];
    for (const npc of this.npcs) {
      if (npc.visible) minimapEntities.push({ x: npc.x, z: npc.z, type: 'npc' });
    }
    for (const st of this.stoneEntities) {
      if (!st.collected) minimapEntities.push({ x: st.x, z: st.z, type: 'stone' });
    }
    for (const ch of this.chests) {
      if (!ch.opened) minimapEntities.push({ x: ch.x, z: ch.z, type: 'chest' });
    }
    for (const en of this.enemies) {
      if (en.state !== 'dead') {
        minimapEntities.push({ x: en.x, z: en.z, type: en.isBoss ? 'boss' : 'enemy' });
      }
    }

    const story = this.computeStoryState();
    const chestsOpened = this.chests.filter((c) => c.opened).length;

    this.onHudUpdate({
      mode: this.mode,
      hp: this.hp,
      maxHp: this.maxHp,
      magic: Math.round(this.magic),
      rupees: this.rupees,
      stones: { ...this.stones },
      medallions: { ...this.medallions },
      hasMasterSword: this.hasMasterSword,
      swordTier: this.swordTier,
      unlockedSwords: [...this.unlockedSwords],
      tunicTier: this.tunicTier,
      unlockedTunics: [...this.unlockedTunics],
      skulltulas: this.getCollectedSkulltulaCount(),
      totalSkulltulas: this.skulltulas.length,
      chestsOpened,
      totalChests: this.chests.length,
      enemiesDefeated: this.enemiesDefeated,
      playTimeSeconds: Math.floor(this.playTimeSeconds),
      hasSpeedBoost: this.speedBoostTimer > 0,
      introCaption: this.introCaption,
      zoneName: getZoneNameAt(this.px, this.pz),
      timeOfDay: this.timeOfDay,
      isRaining: this.isRaining,
      storyChapter: story.storyChapter,
      totalChapters: 24,
      storyTitle: story.storyTitle,
      storyObjective: story.storyObjective,
      actionPrompt: this.computeActionPrompt(),
      targetInfo: locked
        ? {
            name: locked.name,
            hp: locked.hp,
            maxHp: locked.maxHp,
            kind: locked.isBoss ? 'boss' : 'enemy',
          }
        : null,
      dialogue: this.dialogue,
      playerPos: { x: this.px, z: this.pz, yaw: this.pYaw },
      minimapEntities,
      spinCharge: this.spinCharge,
      isShielding: this.isShielding,
      muted: soundEngine.isMuted(),
      dubEnabled: voiceEngine.isDubEnabled(),
      dubLanguage: voiceEngine.getDubLanguage(),
      cameraSensitivity: voiceEngine.getCameraSensitivity(),
      webglError: this.webglError,
    });
  }

  public dispose(): void {
    this.disposed = true;
    voiceEngine.stop();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.particleGeo.dispose();
    this.composer?.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
