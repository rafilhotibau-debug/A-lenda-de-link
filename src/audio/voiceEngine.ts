import { CameraSensitivity, DUB_LANGUAGES, DubLanguage } from '../types/game';
import { CharacterVoiceCue, soundEngine } from './soundEngine';

const SETTINGS_KEY = 'hyrule_oot_settings_v1';

interface StoredSettings {
  dubEnabled: boolean;
  dubLanguage: DubLanguage;
  cameraSensitivity: CameraSensitivity;
}

interface VoiceProfile {
  pitch: number;
  rate: number;
  preferFemale?: boolean;
  voiceSlot: number;
  cue: CharacterVoiceCue;
}

const DEFAULT_SETTINGS: StoredSettings = {
  dubEnabled: true,
  dubLanguage: 'pt-BR',
  cameraSensitivity: 'normal',
};

// Localization snippets for key story/cutscene & system lines when switching dubbing language
const MULTILINGUAL_LINES: Record<Exclude<DubLanguage, 'pt-BR'>, Record<string, string>> = {
  'en-US': {
    intro_0:
      'Long ago, the Three Golden Goddesses forged the sacred Triforce upon the land of Hyrule.',
    intro_1:
      'A dark shadow rises from the desert, Navi. Fly at once to the boy without a fairy in Kokiri Village!',
    intro_2:
      'Hey! Wake up, Link! The destiny of all Hyrule begins today. Step outside your house!',
    intro_3:
      'And so awakens the young hero who will one day be known as the Hero of Time.',
    navi_welcome:
      'Good morning, Link! The Great Deku Tree asked you to hurry to the southwest woods!',
    navi_sword_tip:
      'Tip: Open the chest near the Kokiri huts to get the Kokiri Sword before facing forest monsters!',
    chest: 'You opened a treasure chest in Hyrule!',
    stone: 'You obtained a Sacred Spiritual Stone! Carry all three to the Temple of Time!',
    master_sword:
      'Seven years have passed! Receive the Light Medallion and awaken the Sages across Hyrule!',
    ganon_spawn:
      'The Six Sages are united, yet Zelda is captured! Face Ganondorf before the Temple of Time!',
    ganon_beast:
      'With the dark Triforce of Power, behold Ganon, King of Darkness!',
    victory:
      'The final blow sealed Ganon forever! Peace and the light of the Triforce return to Hyrule!',
  },
  'es-ES': {
    intro_0:
      'Hace eras antiguas, las Tres Diosas Doradas forjaron la sagrada Trifuerza sobre la tierra de Hyrule.',
    intro_1:
      'Una sombra maligna avanza desde el desierto, Navi. ¡Vuela deprisa hacia el niño sin hada en la Aldea Kokiri!',
    intro_2:
      '¡Oye! ¡Despierta, Link! El destino de todo Hyrule comienza hoy. ¡Sal de tu casa!',
    intro_3:
      'Y así despierta el joven elegido que un día será conocido como el Héroe del Tiempo.',
    navi_welcome:
      '¡Buenos días, Link! ¡El Gran Árbol Deku te pide que vayas al bosque del suroeste!',
    navi_sword_tip:
      'Consejo: ¡Abre el cofre cerca de las cabañas Kokiri para conseguir la Espada Kokiri!',
    chest: '¡Has encontrado un tesoro legendario en Hyrule!',
    stone: '¡Has obtenido una Piedra Espiritual Sagrada! ¡Llévalas al Templo del Tiempo!',
    master_sword:
      '¡Han pasado siete años! ¡Recibe el Medallón de la Luz y despierta a los Sabios!',
    ganon_spawn:
      '¡Los Seis Sabios están reunidos! ¡Enfrenta a Ganondorf frente al Templo del Tiempo!',
    ganon_beast:
      '¡Contempla a Ganon, el Rey de las Tinieblas!',
    victory:
      '¡El golpe final selló a Ganon para siempre! ¡La paz ha vuelto a Hyrule!',
  },
  'ja-JP': {
    intro_0:
      'はるか昔、三人の黄金の女神がハイラルの地に聖なるトライフォースを創りました。',
    intro_1:
      '砂漠から邪悪な影が迫っています、ナビィ。コキリの森の妖精を持たぬ少年のもとへ飛びなさい！',
    intro_2:
      'ねえ、起きてリンク！ハイラルの運命が今日始まるわ！家の外へ出て！',
    intro_3:
      'こうして、のちに時の勇者と呼ばれる少年が目覚めたのです。',
    navi_welcome:
      'おはよう、リンク！デクの樹サマが南西の森で呼んでいるわ！',
    navi_sword_tip:
      'ヒント：コキリの小屋の近くにある宝箱からコキリの剣を手に入れよう！',
    chest: '宝箱を開けて、伝説のアイテムを手に入れた！',
    stone: '聖なる精霊石を手に入れた！時の神殿を目指そう！',
    master_sword:
      '七年の時が経ちました！光のメダルを受け取り、賢者たちを目覚めさせなさい！',
    ganon_spawn:
      '六賢者が集まったぞ！時の神殿の前でガノンドロフと決着をつけよう！',
    ganon_beast:
      '力のトライフォースの闇よ！魔王ガノンの真の姿を見るがいい！',
    victory:
      'マスターソードの一撃でガノンは封印された！ハイラルに平和が戻ったのです！',
  },
  'fr-FR': {
    intro_0:
      'Il y a bien longtemps, les Trois Déesses d’Or forgèrent la sainte Triforce sur les terres d’Hyrule.',
    intro_1:
      'Une ombre maléfique approche du désert, Navi. Vole vite vers le garçon sans fée au village Kokiri !',
    intro_2:
      'Hé ! Réveille-toi, Link ! Le destin d’Hyrule commence aujourd’hui. Sors de ta maison !',
    intro_3:
      'Ainsi s’éveille le jeune héros qui sera un jour connu comme le Héros du Temps.',
    navi_welcome:
      'Bonjour Link ! Le Vénérable Arbre Mojo t’appelle dans les bois au sud-ouest !',
    navi_sword_tip:
      'Astuce : Ouvre le coffre près des cabanes Kokiri pour obtenir l’Épée Kokiri !',
    chest: 'Tu as découvert un trésor légendaire d’Hyrule !',
    stone: 'Tu as obtenu une Pierre Ancestrale ! Porte-les au Temple du Temps !',
    master_sword:
      'Sept années se sont écoulées ! Reçois le Médaillon de la Lumière et éveille les Sages !',
    ganon_spawn:
      'Les Six Sages sont unis ! Affronte Ganondorf devant le Temple du Temps !',
    ganon_beast:
      'Contemple Ganon, le Seigneur des Ténèbres !',
    victory:
      'Le coup final a scellé Ganon à jamais ! La paix rayonne de nouveau sur Hyrule !',
  },
  'it-IT': {
    intro_0:
      'Tanto tempo fa, le Tre Dee Dorate forgiarono la sacra Triforza sulla terra di Hyrule.',
    intro_1:
      'Un’ombra oscura avanza dal deserto, Navi. Vola subito dal ragazzo senza fata al Villaggio Kokiri!',
    intro_2:
      'Ehi! Svegliati, Link! Il destino di tutta Hyrule inizia oggi. Esci dalla tua casa!',
    intro_3:
      'E così si risveglia il giovane prescelto noto come l’Eroe del Tempo.',
    navi_welcome:
      'Buongiorno, Link! Il Grande Albero Deku ti chiama nel bosco a sud-ovest!',
    navi_sword_tip:
      'Consiglio: Apri il baule vicino alle capanne Kokiri per prendere la Spada Kokiri!',
    chest: 'Hai trovato un tesoro leggendario a Hyrule!',
    stone: 'Hai ottenuto una Pietra Spirituale! Portale al Tempio del Tempo!',
    master_sword:
      'Sono passati sette anni! Ricevi il Medaglione della Luce e risveglia i Saggi!',
    ganon_spawn:
      'I Sei Saggi sono riuniti! Affronta Ganondorf davanti al Tempio del Tempo!',
    ganon_beast:
      'Ammira Ganon, il Re delle Tenebre!',
    victory:
      'Il colpo finale ha sigillato Ganon per sempre! La pace torna su Hyrule!',
  },
  'de-DE': {
    intro_0:
      'Vor langer Zeit schufen die Drei Goldenen Göttinnen das heilige Triforce über dem Land Hyrule.',
    intro_1:
      'Ein finsterer Schatten steigt aus der Wüste auf, Navi. Fliege schnell zum Jungen ohne Fee im Kokiri-Dorf!',
    intro_2:
      'Hey! Wach auf, Link! Das Schicksal von ganz Hyrule beginnt heute. Komm aus deinem Haus!',
    intro_3:
      'So erwacht der junge Auserwählte, den man einst als Helden der Zeit kennen wird.',
    navi_welcome:
      'Guten Morgen, Link! Der Deku-Baum ruft dich in den Wald im Südwesten!',
    navi_sword_tip:
      'Tipp: Öffne die Truhe bei den Kokiri-Hütten für das Kokiri-Schwert!',
    chest: 'Du hast eine legendäre Schatztruhe in Hyrule geöffnet!',
    stone: 'Du hast einen Heiligen Geiststein erhalten! Bringe sie zum Tempel der Zeit!',
    master_sword:
      'Sieben Jahre sind vergangen! Empfange das Medaillon des Lichts und erwecke die Weisen!',
    ganon_spawn:
      'Die Sechs Weisen sind vereint! Stelle dich Ganondorf vor dem Tempel der Zeit!',
    ganon_beast:
      'Erblicke Ganon, den König der Finsternis!',
    victory:
      'Der finale Schlag hat Ganon für immer verbannt! Frieden kehrt nach Hyrule zurück!',
  },
};

const SPEAKER_TITLES: Record<Exclude<DubLanguage, 'pt-BR'>, Record<string, string>> = {
  'en-US': {
    Navi: 'Navi',
    'Grande Árvore Deku': 'Great Deku Tree',
    'Princesa Zelda': 'Princess Zelda',
    Darunia: 'Darunia',
    'Princesa Ruto': 'Princess Ruto',
    Saria: 'Saria',
    Malon: 'Malon',
    Talon: 'Talon',
    Impa: 'Impa',
    Nabooru: 'Nabooru',
    Rauru: 'Rauru',
    Sheik: 'Sheik',
    'Kaepora Gaebora': 'Kaepora Gaebora',
    Ganondorf: 'Ganondorf',
    Ganon: 'Ganon',
  },
  'es-ES': {
    Navi: 'Navi',
    'Grande Árvore Deku': 'Gran Árbol Deku',
    'Princesa Zelda': 'Princesa Zelda',
    Darunia: 'Darunia',
    'Princesa Ruto': 'Princesa Ruto',
    Saria: 'Saria',
    Malon: 'Malon',
    Talon: 'Talon',
    Impa: 'Impa',
    Nabooru: 'Nabooru',
    Rauru: 'Rauru',
    Sheik: 'Sheik',
    'Kaepora Gaebora': 'Kaepora Gaebora',
    Ganondorf: 'Ganondorf',
    Ganon: 'Ganon',
  },
  'ja-JP': {
    Navi: 'ナビィ',
    'Grande Árvore Deku': 'デクの樹サマ',
    'Princesa Zelda': 'ゼルダ姫',
    Darunia: 'ダルニア',
    'Princesa Ruto': 'ルト姫',
    Saria: 'サリア',
    Malon: 'マロン',
    Talon: 'タロン',
    Impa: 'インパ',
    Nabooru: 'ナボール',
    Rauru: 'ラウル',
    Sheik: 'シーク',
    'Kaepora Gaebora': 'ケポラ・ゲボラ',
    Ganondorf: 'ガノンドロフ',
    Ganon: 'ガノン',
  },
  'fr-FR': {
    Navi: 'Navi',
    'Grande Árvore Deku': 'Vénérable Arbre Mojo',
    'Princesa Zelda': 'Princesse Zelda',
    Darunia: 'Darunia',
    'Princesa Ruto': 'Princesse Ruto',
    Saria: 'Saria',
    Malon: 'Malon',
    Talon: 'Talon',
    Impa: 'Impa',
    Nabooru: 'Nabooru',
    Rauru: 'Rauru',
    Sheik: 'Sheik',
    'Kaepora Gaebora': 'Kaepora Gaebora',
    Ganondorf: 'Ganondorf',
    Ganon: 'Ganon',
  },
  'it-IT': {
    Navi: 'Navi',
    'Grande Árvore Deku': 'Grande Albero Deku',
    'Princesa Zelda': 'Principessa Zelda',
    Darunia: 'Darunia',
    'Princesa Ruto': 'Principessa Ruto',
    Saria: 'Saria',
    Malon: 'Malon',
    Talon: 'Talon',
    Impa: 'Impa',
    Nabooru: 'Nabooru',
    Rauru: 'Rauru',
    Sheik: 'Sheik',
    'Kaepora Gaebora': 'Kaepora Gaebora',
    Ganondorf: 'Ganondorf',
    Ganon: 'Ganon',
  },
  'de-DE': {
    Navi: 'Navi',
    'Grande Árvore Deku': 'Deku-Baum',
    'Princesa Zelda': 'Prinzessin Zelda',
    Darunia: 'Darunia',
    'Princesa Ruto': 'Prinzessin Ruto',
    Saria: 'Saria',
    Malon: 'Malon',
    Talon: 'Talon',
    Impa: 'Impa',
    Nabooru: 'Nabooru',
    Rauru: 'Rauru',
    Sheik: 'Shiek',
    'Kaepora Gaebora': 'Methusa',
    Ganondorf: 'Ganondorf',
    Ganon: 'Ganon',
  },
};

class VoiceEngine {
  private settings: StoredSettings;
  private voices: SpeechSynthesisVoice[] = [];
  private muted = false;
  private speaking = false;
  private activeSpeakToken = 0;
  private safetyTimeoutId: number | null = null;

  constructor() {
    this.settings = this.loadSettings();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', this.refreshVoices);
    }
  }

  private loadSettings(): StoredSettings {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSettings>;
        return {
          dubEnabled: parsed.dubEnabled ?? true,
          dubLanguage: parsed.dubLanguage ?? 'pt-BR',
          cameraSensitivity: parsed.cameraSensitivity ?? 'normal',
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { ...DEFAULT_SETTINGS };
  }

  private saveSettings(): void {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
  }

  private refreshVoices = (): void => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.voices = window.speechSynthesis.getVoices() || [];
  };

  public isDubEnabled(): boolean {
    return this.settings.dubEnabled;
  }

  public getDubLanguage(): DubLanguage {
    return this.settings.dubLanguage;
  }

  public getCameraSensitivity(): CameraSensitivity {
    return this.settings.cameraSensitivity;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) this.stop();
  }

  public setDubEnabled(enabled: boolean): void {
    this.settings.dubEnabled = enabled;
    this.saveSettings();
    if (!enabled) this.stop();
  }

  public setDubLanguage(lang: DubLanguage): void {
    this.settings.dubLanguage = lang;
    this.saveSettings();
  }

  public setCameraSensitivity(sens: CameraSensitivity): void {
    this.settings.cameraSensitivity = sens;
    this.saveSettings();
  }

  private hashSpeaker(speaker: string): number {
    let h = 2166136261;
    for (let i = 0; i < speaker.length; i++) {
      h ^= speaker.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  private getProfile(speaker: string): VoiceProfile {
    const s = speaker.toLowerCase();

    // Distinct per-character vocal identities:
    // Women stay clearly in feminine register (>= 1.02); Men stay clearly in masculine register (<= 0.88).
    if (s.includes('navi')) {
      return { pitch: 1.44, rate: 1.12, preferFemale: true, voiceSlot: 0, cue: 'navi' };
    }
    if (s.includes('saria')) {
      return { pitch: 1.3, rate: 1.06, preferFemale: true, voiceSlot: 1, cue: 'saria' };
    }
    if (s.includes('ruto')) {
      return { pitch: 1.24, rate: 0.96, preferFemale: true, voiceSlot: 2, cue: 'ruto' };
    }
    if (s.includes('malon')) {
      return { pitch: 1.2, rate: 1.08, preferFemale: true, voiceSlot: 3, cue: 'malon' };
    }
    if (s.includes('zelda')) {
      return { pitch: 1.14, rate: 0.96, preferFemale: true, voiceSlot: 4, cue: 'zelda' };
    }
    if (s.includes('lenda')) {
      return { pitch: 1.1, rate: 0.93, preferFemale: true, voiceSlot: 5, cue: 'legend' };
    }
    if (s.includes('impa')) {
      return { pitch: 1.05, rate: 0.96, preferFemale: true, voiceSlot: 6, cue: 'impa' };
    }
    if (s.includes('nabooru')) {
      return { pitch: 1.02, rate: 1.05, preferFemale: true, voiceSlot: 7, cue: 'nabooru' };
    }

    // Male characters
    if (s.includes('sheik')) {
      return { pitch: 0.88, rate: 0.94, preferFemale: false, voiceSlot: 0, cue: 'sheik' };
    }
    if (s.includes('narrador')) {
      return { pitch: 0.82, rate: 0.95, preferFemale: false, voiceSlot: 1, cue: 'narrator' };
    }
    if (s.includes('talon')) {
      return { pitch: 0.78, rate: 0.88, preferFemale: false, voiceSlot: 2, cue: 'talon' };
    }
    if (s.includes('kaepora')) {
      return { pitch: 0.72, rate: 0.9, preferFemale: false, voiceSlot: 3, cue: 'kaepora' };
    }
    if (s.includes('rauru')) {
      return { pitch: 0.67, rate: 0.87, preferFemale: false, voiceSlot: 4, cue: 'rauru' };
    }
    if (s.includes('darunia')) {
      return { pitch: 0.63, rate: 1.02, preferFemale: false, voiceSlot: 5, cue: 'darunia' };
    }
    if (s.includes('ganondorf')) {
      return { pitch: 0.58, rate: 0.88, preferFemale: false, voiceSlot: 6, cue: 'ganondorf' };
    }
    if (s.includes('árvore') || s.includes('deku')) {
      return { pitch: 0.54, rate: 0.83, preferFemale: false, voiceSlot: 7, cue: 'deku' };
    }
    if (s.includes('ganon')) {
      return { pitch: 0.48, rate: 0.8, preferFemale: false, voiceSlot: 8, cue: 'ganon' };
    }

    // Distinct voices for songs, sacred relics, chests, and world inscriptions
    if (s.includes('canção de epona')) {
      return { pitch: 1.2, rate: 1.08, preferFemale: true, voiceSlot: 3, cue: 'malon' };
    }
    if (s.includes('canção do sol')) {
      return { pitch: 0.84, rate: 0.96, preferFemale: false, voiceSlot: 4, cue: 'rauru' };
    }
    if (s.includes('canção das tempestades')) {
      return { pitch: 0.76, rate: 1.02, preferFemale: false, voiceSlot: 2, cue: 'talon' };
    }
    if (s.includes('baú')) {
      return { pitch: 1.12, rate: 1.04, preferFemale: true, voiceSlot: 8, cue: 'sacred' };
    }
    if (s.includes('pedestal') || s.includes('canção do tempo') || s.includes('despertar')) {
      return { pitch: 0.8, rate: 0.91, preferFemale: false, voiceSlot: 9, cue: 'sacred' };
    }
    if (s.includes('skulltula') || s.includes('selo')) {
      return { pitch: 0.68, rate: 1.0, preferFemale: false, voiceSlot: 10, cue: 'ganondorf' };
    }

    // Deterministic gender-safe fallback for signs, stones, or minor speakers
    const h = this.hashSpeaker(s);
    const preferFemale = (h & 1) === 0;
    const pitch = preferFemale
      ? Number((1.04 + ((h >> 2) % 24) * 0.012).toFixed(2))
      : Number((0.68 + ((h >> 2) % 20) * 0.01).toFixed(2));
    const rate = Number((0.92 + ((h >> 8) % 14) * 0.01).toFixed(2));
    return {
      pitch,
      rate,
      preferFemale,
      voiceSlot: (h >> 12) % 12,
      cue: 'neutral',
    };
  }

  private pickVoice(
    lang: DubLanguage,
    preferFemale?: boolean,
    voiceSlot = 0
  ): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) this.refreshVoices();
    const prefix = lang.split('-')[0].toLowerCase();
    const exact = this.voices.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
    const family = this.voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    const pool = exact.length > 0 ? exact : family;
    if (pool.length === 0) return null;

    const femaleRegex =
      /maria|francisca|thalita|brenda|elza|giovanna|leila|leticia|letícia|manuela|raquel|joana|catarina|ines|inês|luciana|vitoria|vitória|camila|fernanda|helena|sabina|kyoko|haruka|nanami|sayaka|amelie|amélie|denise|celine|céline|alice|elsa|isabella|anna|katja|hedda|samantha|victoria|karen|zira|aria|jenny|ava|emma|female|woman|google português|google español|google italiano|google français|google deutsch|google us english/i;
    const maleRegex =
      /daniel|antonio|antônio|donato|fabio|fábio|humberto|julio|júlio|nicolau|valerio|valério|duarte|tiago|cristiano|pedro|rafael|lucas|ricardo|felipe|jorge|pablo|alvaro|álvaro|otoya|keita|ichiro|thomas|henri|luca|diego|hans|stefan|conrad|alex|david|mark|guy|andrew|brian|male|man/i;

    const sortLocalFirst = (list: SpeechSynthesisVoice[]) =>
      [...list].sort((a, b) => Number(b.localService) - Number(a.localService));

    if (preferFemale !== undefined) {
      const femalePool = sortLocalFirst(pool.filter((v) => femaleRegex.test(v.name)));
      const malePool = sortLocalFirst(pool.filter((v) => maleRegex.test(v.name)));

      if (preferFemale) {
        if (femalePool.length > 0) return femalePool[voiceSlot % femalePool.length];
        const nonMale = sortLocalFirst(pool.filter((v) => !maleRegex.test(v.name)));
        if (nonMale.length > 0) return nonMale[voiceSlot % nonMale.length];
        const familyFemales = sortLocalFirst(family.filter((v) => femaleRegex.test(v.name)));
        if (familyFemales.length > 0) return familyFemales[voiceSlot % familyFemales.length];
      } else {
        if (malePool.length > 0) return malePool[voiceSlot % malePool.length];
        // Check same-language family (e.g., pt-PT male voice) before falling back to a female voice
        const familyMales = sortLocalFirst(family.filter((v) => maleRegex.test(v.name)));
        if (familyMales.length > 0) return familyMales[voiceSlot % familyMales.length];
        const nonFemale = sortLocalFirst(pool.filter((v) => !femaleRegex.test(v.name)));
        if (nonFemale.length > 0) return nonFemale[voiceSlot % nonFemale.length];
      }
    }
    return sortLocalFirst(pool)[voiceSlot % pool.length];
  }

  private resolveTextForLanguage(speaker: string, ptText: string, key?: string): string {
    const lang = this.settings.dubLanguage;
    if (lang === 'pt-BR') return ptText;

    const dict = MULTILINGUAL_LINES[lang];
    if (key && dict[key]) {
      return dict[key];
    }

    // Dynamic smart phrase adaptation for non-pt-BR dubs on general NPC/gameplay lines
    const baseSpeaker = speaker.split(',')[0].trim();
    const spMap = SPEAKER_TITLES[lang];
    const locSpeaker = spMap[baseSpeaker] || baseSpeaker;
    const lower = ptText.toLowerCase();

    if (lower.includes('baú') || lower.includes('espada kokiri') || lower.includes('biggoron') || lower.includes('coração')) {
      return dict.chest;
    }
    if (lower.includes('pedra espiritual') || lower.includes('esmeralda') || lower.includes('rubi') || lower.includes('safira')) {
      return dict.stone;
    }
    if (lower.includes('sete anos') || lower.includes('espada mestra')) {
      return dict.master_sword;
    }
    if (lower.includes('ganondorf')) {
      return dict.ganon_spawn;
    }
    if (lower.includes('ganon')) {
      return dict.victory;
    }

    if (lang === 'en-US') {
      return `${locSpeaker} speaks to Link about the sacred quest in Hyrule.`;
    }
    if (lang === 'es-ES') {
      return `${locSpeaker} habla con Link sobre su misión sagrada en Hyrule.`;
    }
    if (lang === 'ja-JP') {
      return `${locSpeaker}がハイラルの使命についてリンクに語りかけています。`;
    }
    if (lang === 'fr-FR') {
      return `${locSpeaker} parle à Link de sa quête sacrée à travers Hyrule.`;
    }
    if (lang === 'it-IT') {
      return `${locSpeaker} parla a Link della sua missione sacra ad Hyrule.`;
    }
    return `${locSpeaker} spricht mit Link über seine heilige Aufgabe in Hyrule.`;
  }

  private splitIntoChunks(text: string): string[] {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    if (clean.length <= 130) return [clean];

    const sentences = clean.split(/(?<=[.!?…])\s+/);
    const chunks: string[] = [];
    for (const sentence of sentences) {
      if (sentence.length <= 130) {
        if (chunks.length > 0 && chunks[chunks.length - 1].length + sentence.length + 1 <= 130) {
          chunks[chunks.length - 1] += ` ${sentence}`;
        } else {
          chunks.push(sentence);
        }
      } else {
        const clauses = sentence.split(/(?<=[,;—:])\s+/);
        let buf = '';
        for (const cl of clauses) {
          if (!buf) {
            buf = cl;
          } else if (buf.length + cl.length + 1 <= 130) {
            buf += ` ${cl}`;
          } else {
            chunks.push(buf);
            buf = cl;
          }
        }
        if (buf) chunks.push(buf);
      }
    }
    return chunks.length > 0 ? chunks : [clean];
  }

  public isSpeaking(): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    return this.speaking || window.speechSynthesis.speaking || window.speechSynthesis.pending;
  }

  public speak(speaker: string, text: string, localizationKey?: string): void {
    if (this.muted || !this.settings.dubEnabled) return;

    const profile = this.getProfile(speaker);
    soundEngine.playCharacterVoiceCue(profile.cue);

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      this.activeSpeakToken += 1;
      const token = this.activeSpeakToken;
      if (this.safetyTimeoutId !== null) {
        window.clearTimeout(this.safetyTimeoutId);
        this.safetyTimeoutId = null;
      }

      window.speechSynthesis.cancel();
      const spoken = this.resolveTextForLanguage(speaker, text, localizationKey);
      const chunks = this.splitIntoChunks(spoken);
      if (chunks.length === 0) {
        this.speaking = false;
        return;
      }

      const voice = this.pickVoice(
        this.settings.dubLanguage,
        profile.preferFemale,
        profile.voiceSlot
      );

      this.speaking = true;
      const maxEstimatedMs = Math.max(8000, Math.min(28000, spoken.length * 115 + 3500));
      this.safetyTimeoutId = window.setTimeout(() => {
        if (token === this.activeSpeakToken) {
          this.speaking = false;
          this.safetyTimeoutId = null;
        }
      }, maxEstimatedMs);

      let chunkIdx = 0;
      const speakNextChunk = () => {
        if (token !== this.activeSpeakToken || this.muted || !this.settings.dubEnabled) {
          return;
        }
        if (chunkIdx >= chunks.length) {
          this.speaking = false;
          if (this.safetyTimeoutId !== null) {
            window.clearTimeout(this.safetyTimeoutId);
            this.safetyTimeoutId = null;
          }
          return;
        }

        const utter = new SpeechSynthesisUtterance(chunks[chunkIdx]);
        chunkIdx += 1;
        utter.lang = this.settings.dubLanguage;
        if (voice) {
          utter.voice = voice;
        }
        utter.pitch = profile.pitch;
        utter.rate = profile.rate;
        utter.volume = 0.92;
        utter.onend = () => {
          if (token !== this.activeSpeakToken) return;
          speakNextChunk();
        };
        utter.onerror = () => {
          if (token !== this.activeSpeakToken) return;
          this.speaking = false;
          if (this.safetyTimeoutId !== null) {
            window.clearTimeout(this.safetyTimeoutId);
            this.safetyTimeoutId = null;
          }
        };
        window.speechSynthesis.speak(utter);
      };

      speakNextChunk();
    } catch {
      this.speaking = false;
    }
  }

  public testSample(): void {
    const opt =
      DUB_LANGUAGES.find((l) => l.code === this.settings.dubLanguage) || DUB_LANGUAGES[0];
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.activeSpeakToken += 1;
      this.speaking = false;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(opt.sampleLine);
      const voice = this.pickVoice(opt.code, true, 0);
      utter.lang = opt.code;
      if (voice) utter.voice = voice;
      utter.pitch = 1.18;
      utter.rate = 1.0;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore
    }
  }

  public stop(): void {
    this.activeSpeakToken += 1;
    this.speaking = false;
    if (typeof window === 'undefined') return;
    if (this.safetyTimeoutId !== null) {
      window.clearTimeout(this.safetyTimeoutId);
      this.safetyTimeoutId = null;
    }
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export const voiceEngine = new VoiceEngine();
