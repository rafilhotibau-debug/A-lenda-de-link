export type GameMode = 'title' | 'intro' | 'playing' | 'pause' | 'ocarina' | 'victory' | 'gameover';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type OcarinaNoteId = 'A' | 'C_DOWN' | 'C_RIGHT' | 'C_LEFT' | 'C_UP';

export type OcarinaSongId = 'sun' | 'zelda' | 'storms' | 'time' | 'saria' | 'epona';

export type SwordTier = 'training' | 'kokiri' | 'master' | 'biggoron';

export type TunicTier = 'kokiri' | 'goron' | 'zora';

export type DubLanguage = 'pt-BR' | 'en-US' | 'es-ES' | 'ja-JP' | 'fr-FR' | 'it-IT' | 'de-DE';

export type CameraSensitivity = 'low' | 'normal' | 'high';

export type PauseTab = 'quest' | 'items' | 'equip' | 'settings';

export interface DubLanguageOption {
  code: DubLanguage;
  label: string;
  nativeName: string;
  sampleLine: string;
}

export const DUB_LANGUAGES: DubLanguageOption[] = [
  {
    code: 'pt-BR',
    label: 'Português (Brasil)',
    nativeName: 'Português BR',
    sampleLine: 'Ei, Link! Ouça o chamado da Grande Árvore Deku para salvar Hyrule!',
  },
  {
    code: 'en-US',
    label: 'Inglês (EUA)',
    nativeName: 'English',
    sampleLine: 'Hey, Link! Listen to the Great Deku Tree and save the kingdom of Hyrule!',
  },
  {
    code: 'es-ES',
    label: 'Espanhol',
    nativeName: 'Español',
    sampleLine: '¡Oye, Link! ¡Escucha el llamado del Gran Árbol Deku para salvar Hyrule!',
  },
  {
    code: 'ja-JP',
    label: 'Japonês',
    nativeName: '日本語',
    sampleLine: 'リンク！ハイラルを救うため、デクの樹サマの声を聞くのです！',
  },
  {
    code: 'fr-FR',
    label: 'Francês',
    nativeName: 'Français',
    sampleLine: 'Hé, Link ! Écoute l’appel du Vénérable Arbre Mojo pour sauver Hyrule !',
  },
  {
    code: 'it-IT',
    label: 'Italiano',
    nativeName: 'Italiano',
    sampleLine: 'Ehi, Link! Ascolta il richiamo del Grande Albero Deku per salvare Hyrule!',
  },
  {
    code: 'de-DE',
    label: 'Alemão',
    nativeName: 'Deutsch',
    sampleLine: 'Hey, Link! Höre den Ruf des Deku-Baums und rette das Königreich Hyrule!',
  },
];

export interface OcarinaSong {
  id: OcarinaSongId;
  name: string;
  subtitle: string;
  notes: OcarinaNoteId[];
  description: string;
}

export interface MinimapEntity {
  x: number;
  z: number;
  type: 'enemy' | 'boss' | 'npc' | 'stone' | 'chest' | 'temple' | 'deku';
}

export interface TargetInfo {
  name: string;
  hp: number;
  maxHp: number;
  kind: 'enemy' | 'boss' | 'object';
}

export interface DialogueState {
  speaker: string;
  text: string;
  page?: number;
  totalPages?: number;
}

export interface GameHudSnapshot {
  mode: GameMode;
  hp: number; // each full heart = 2 hp (6..20 hearts)
  maxHp: number;
  magic: number; // 0..100
  rupees: number;
  stones: {
    kokiri: boolean;
    goron: boolean;
    zora: boolean;
  };
  medallions: {
    light: boolean;
    forest: boolean;
    fire: boolean;
    water: boolean;
    shadow: boolean;
    spirit: boolean;
  };
  hasMasterSword: boolean;
  swordTier: SwordTier;
  unlockedSwords: SwordTier[];
  tunicTier: TunicTier;
  unlockedTunics: TunicTier[];
  skulltulas: number;
  totalSkulltulas: number;
  chestsOpened: number;
  totalChests: number;
  enemiesDefeated: number;
  playTimeSeconds: number;
  hasSpeedBoost: boolean;
  introCaption: { speaker: string; text: string } | null;
  storyChapter: number;
  totalChapters: number;
  storyTitle: string;
  storyObjective: string;
  zoneName: string;
  timeOfDay: TimeOfDay;
  isRaining: boolean;
  actionPrompt: string | null;
  targetInfo: TargetInfo | null;
  dialogue: DialogueState | null;
  playerPos: { x: number; z: number; yaw: number };
  minimapEntities: MinimapEntity[];
  spinCharge: number; // 0..1
  isShielding: boolean;
  muted: boolean;
  dubEnabled: boolean;
  dubLanguage: DubLanguage;
  cameraSensitivity: CameraSensitivity;
  webglError: string | null;
}

export const OCARINA_SONGS: OcarinaSong[] = [
  {
    id: 'zelda',
    name: 'Canção de Zelda',
    subtitle: 'Restaura Corações e Energia',
    notes: ['C_LEFT', 'C_UP', 'C_RIGHT', 'C_LEFT', 'C_UP', 'C_RIGHT'],
    description: 'Si← Lá↑ Dó→ · Si← Lá↑ Dó→',
  },
  {
    id: 'epona',
    name: 'Canção de Epona',
    subtitle: 'Concede velocidade heroica pelos campos',
    notes: ['C_UP', 'C_LEFT', 'C_RIGHT', 'C_UP', 'C_LEFT', 'C_RIGHT'],
    description: 'Lá↑ Si← Dó→ · Lá↑ Si← Dó→',
  },
  {
    id: 'saria',
    name: 'Canção de Saria',
    subtitle: 'Desperta coragem e aponta o próximo Sábio',
    notes: ['C_DOWN', 'C_RIGHT', 'C_LEFT', 'C_DOWN', 'C_RIGHT', 'C_LEFT'],
    description: 'Ré↓ Dó→ Si← · Ré↓ Dó→ Si←',
  },
  {
    id: 'sun',
    name: 'Canção do Sol',
    subtitle: 'Altera Dia, Entardecer e Noite',
    notes: ['C_RIGHT', 'C_DOWN', 'C_UP', 'C_RIGHT', 'C_DOWN', 'C_UP'],
    description: 'Dó→ Ré↓ Lá↑ · Dó→ Ré↓ Lá↑',
  },
  {
    id: 'time',
    name: 'Canção do Tempo',
    subtitle: 'Ecoa a chave do Templo do Tempo',
    notes: ['C_RIGHT', 'A', 'C_DOWN', 'C_RIGHT', 'A', 'C_DOWN'],
    description: 'Dó→ Fá Ré↓ · Dó→ Fá Ré↓',
  },
  {
    id: 'storms',
    name: 'Canção das Tempestades',
    subtitle: 'Invoca ou dissipa a chuva sagrada',
    notes: ['A', 'C_DOWN', 'C_UP', 'A', 'C_DOWN', 'C_UP'],
    description: 'Fá Ré↓ Lá↑ · Fá Ré↓ Lá↑',
  },
];

export const OCARINA_NOTE_META: Record<
  OcarinaNoteId,
  { label: string; keyHint: string; freq: number; color: string }
> = {
  A: { label: 'A', keyHint: '1', freq: 349.23, color: '#3b82f6' }, // F4
  C_DOWN: { label: '▼', keyHint: '2', freq: 440.0, color: '#eab308' }, // A4
  C_RIGHT: { label: '▶', keyHint: '3', freq: 493.88, color: '#eab308' }, // B4
  C_LEFT: { label: '◀', keyHint: '4', freq: 587.33, color: '#eab308' }, // D5
  C_UP: { label: '▲', keyHint: '5', freq: 659.25, color: '#eab308' }, // E5
};
