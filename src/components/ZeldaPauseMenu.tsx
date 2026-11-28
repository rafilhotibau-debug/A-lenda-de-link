import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  Music,
  Play,
  RotateCcw,
  Save,
  Shield,
  Sword,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CameraSensitivity,
  DUB_LANGUAGES,
  DubLanguage,
  GameHudSnapshot,
  OCARINA_NOTE_META,
  OCARINA_SONGS,
  PauseTab,
  SwordTier,
  TunicTier,
} from '../types/game';

interface ZeldaPauseMenuProps {
  hud: GameHudSnapshot;
  initialTab?: PauseTab;
  fromTitle?: boolean;
  onClose: () => void;
  onReturnToTitle: () => void;
  onOpenOcarina: () => void;
  onEquipSword: (tier: SwordTier) => void;
  onEquipTunic: (tier: TunicTier) => void;
  onToggleDub: (enabled: boolean) => void;
  onChangeDubLanguage: (lang: DubLanguage) => void;
  onTestDub: () => void;
  onToggleMute: () => void;
  onChangeSensitivity: (sens: CameraSensitivity) => void;
  onSaveGame: () => void;
}

const TABS: { id: PauseTab; title: string }[] = [
  { id: 'quest', title: 'Status da Aventura' },
  { id: 'items', title: 'Selecionar Item' },
  { id: 'equip', title: 'Equipamentos' },
  { id: 'settings', title: 'Mapa & Configurações' },
];

interface ItemSlot {
  id: string;
  name: string;
  desc: string;
  owned: boolean;
  accent: string;
  kind: 'ocarina' | 'kokiri' | 'master' | 'biggoron' | 'shield' | 'epona' | 'map' | 'compass';
}

export const ZeldaPauseMenu: React.FC<ZeldaPauseMenuProps> = ({
  hud,
  initialTab = 'quest',
  fromTitle = false,
  onClose,
  onReturnToTitle,
  onOpenOcarina,
  onEquipSword,
  onEquipTunic,
  onToggleDub,
  onChangeDubLanguage,
  onTestDub,
  onToggleMute,
  onChangeSensitivity,
  onSaveGame,
}) => {
  const [activeTab, setActiveTab] = useState<PauseTab>(initialTab);
  const [selectedItemId, setSelectedItemId] = useState<string>('ocarina');
  const [savedNotice, setSavedNotice] = useState(false);

  const cycleTab = (dir: -1 | 1) => {
    const idx = TABS.findIndex((t) => t.id === activeTab);
    const nextIdx = (idx + dir + TABS.length) % TABS.length;
    setActiveTab(TABS[nextIdx].id);
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyQ') {
        e.preventDefault();
        cycleTab(-1);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        cycleTab(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const currentTabMeta = TABS.find((t) => t.id === activeTab)!;

  const itemSlots: ItemSlot[] = [
    {
      id: 'ocarina',
      name: 'Ocarina do Tempo',
      desc: 'Instrumento sagrado da Família Real. Toque melodias para mudar o clima, curar corações ou chamar o espírito de Epona.',
      owned: true,
      accent: 'text-sky-300 border-sky-400/50',
      kind: 'ocarina',
    },
    {
      id: 'shield',
      name: 'Escudo Hylian',
      desc: 'Escudo de aço forjado para cavaleiros de Hyrule. Bloqueia investidas de monstros e chefões.',
      owned: true,
      accent: 'text-blue-300 border-blue-400/50',
      kind: 'shield',
    },
    {
      id: 'epona',
      name: 'Bênção de Epona',
      desc: 'Toque a Canção de Epona na Ocarina para correr em velocidade heroica pelas campinas de Hyrule.',
      owned: true,
      accent: 'text-amber-300 border-amber-400/50',
      kind: 'epona',
    },
    {
      id: 'kokiri',
      name: 'Espada Kokiri',
      desc: 'Lâmina oculta dos Kokiri. Dobra o poder de ataque em relação à espada de treino.',
      owned: hud.unlockedSwords.includes('kokiri'),
      accent: 'text-emerald-300 border-emerald-400/50',
      kind: 'kokiri',
    },
    {
      id: 'master',
      name: 'Espada Mestra',
      desc: 'A Lâmina que Bane o Mal, selada no Templo do Tempo. Só pode ser erguida após reunir as 3 Pedras Espirituais.',
      owned: hud.unlockedSwords.includes('master'),
      accent: 'text-indigo-300 border-indigo-400/60',
      kind: 'master',
    },
    {
      id: 'biggoron',
      name: 'Espada Biggoron',
      desc: 'Espada colossal forjada na Montanha da Morte. Possui o maior alcance e dano de toda Hyrule.',
      owned: hud.unlockedSwords.includes('biggoron'),
      accent: 'text-amber-300 border-amber-400/60',
      kind: 'biggoron',
    },
    {
      id: 'map',
      name: 'Mapa de Hyrule',
      desc: 'Revela todas as 12 regiões de Hyrule, da Vila Kokiri ao Colosso do Deserto Gerudo.',
      owned: true,
      accent: 'text-lime-300 border-lime-400/40',
      kind: 'map',
    },
    {
      id: 'compass',
      name: 'Bússola dos Sábios',
      desc: `Capítulo ${hud.storyChapter}/${hud.totalChapters}: ${hud.storyObjective}`,
      owned: true,
      accent: 'text-yellow-300 border-yellow-400/40',
      kind: 'compass',
    },
  ];

  const selectedItem = itemSlots.find((i) => i.id === selectedItemId) || itemSlots[0];

  const formatTime = (sec: number): string => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleSave = () => {
    onSaveGame();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  // Classic Zelda OoT 6-Medallion Hexagon Geometry
  const medallionNodes = [
    { key: 'light' as const, label: 'Luz', color: '#fde047', x: 100, y: 26 },
    { key: 'forest' as const, label: 'Floresta', color: '#4ade80', x: 162, y: 62 },
    { key: 'fire' as const, label: 'Fogo', color: '#fb7185', x: 162, y: 132 },
    { key: 'water' as const, label: 'Água', color: '#38bdf8', x: 100, y: 168 },
    { key: 'shadow' as const, label: 'Sombras', color: '#c084fc', x: 38, y: 132 },
    { key: 'spirit' as const, label: 'Espírito', color: '#fb923c', x: 38, y: 62 },
  ];

  const swordInfo: { tier: SwordTier; name: string; dmg: string }[] = [
    { tier: 'training', name: 'Espada de Treino', dmg: 'Dano 1' },
    { tier: 'kokiri', name: 'Espada Kokiri', dmg: 'Dano 2' },
    { tier: 'master', name: 'Espada Mestra', dmg: 'Dano 3' },
    { tier: 'biggoron', name: 'Espada Biggoron', dmg: 'Dano 4' },
  ];

  const tunicInfo: { tier: TunicTier; name: string; perk: string; swatch: string }[] = [
    { tier: 'kokiri', name: 'Túnica Kokiri Verde', perk: 'Padrão do Herói', swatch: 'bg-emerald-500' },
    { tier: 'goron', name: 'Túnica Goron Vermelha', perk: '-50% Dano Recebido', swatch: 'bg-rose-600' },
    { tier: 'zora', name: 'Túnica Zora Azul', perk: 'Nado & Corrida na Água', swatch: 'bg-sky-500' },
  ];

  const selectedLangMeta =
    DUB_LANGUAGES.find((l) => l.code === hud.dubLanguage) || DUB_LANGUAGES[0];

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-2 md:p-4 bg-[#050b08]/88 select-none pointer-events-auto">
      {/* Classic Ocarina of Time Golden-Trimmed Stone Subscreen Frame */}
      <div className="relative w-full max-w-3xl max-h-full flex flex-col rounded-lg bg-gradient-to-b from-[#131d19] via-[#0d1613] to-[#0a110e] border-2 border-[#d4af37]/80 shadow-[0_0_40px_rgba(0,0,0,0.85)] overflow-hidden text-slate-100">
        {/* Top OoT L / Title / R Subscreen Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#08100d] border-b border-[#d4af37]/45 shrink-0">
          <button
            onClick={() => cycleTab(-1)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a2923] hover:bg-[#243830] border border-[#d4af37]/50 text-amber-200 text-xs font-bold cursor-pointer"
            title="Aba anterior (Q)"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>L</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 py-1 rounded text-[11px] sm:text-xs font-display font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-[#d4af37] text-[#09120d] shadow'
                    : 'text-amber-200/75 hover:text-amber-100 hover:bg-white/5'
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => cycleTab(1)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a2923] hover:bg-[#243830] border border-[#d4af37]/50 text-amber-200 text-xs font-bold cursor-pointer"
              title="Próxima aba (E)"
            >
              <span>R</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              aria-label="Fechar menu"
              className="w-7 h-7 rounded bg-white/8 hover:bg-rose-500/30 border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Subscreen Content Area */}
        <div className="flex-1 overflow-y-auto p-3 md:p-4">
          {/* TAB 1: QUEST STATUS (EXACT OOT LAYOUT) */}
          {activeTab === 'quest' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-center">
              {/* Left Column: Ocarina Songs + Hero Progress */}
              <div className="flex flex-col gap-2.5">
                <div className="rounded border border-[#d4af37]/35 bg-[#09120f]/90 p-2.5">
                  <div className="font-display text-xs font-bold text-amber-300 mb-1.5">
                    Melodias da Ocarina
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {OCARINA_SONGS.map((song) => (
                      <div
                        key={song.id}
                        className="px-2 py-1 rounded bg-[#111e19] border border-white/10"
                      >
                        <div className="text-[11px] font-semibold text-amber-100 truncate">
                          {song.name}
                        </div>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {song.notes.map((n, idx) => (
                            <span
                              key={idx}
                              style={{ backgroundColor: OCARINA_NOTE_META[n].color }}
                              className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[8px] font-bold text-slate-950"
                            >
                              {OCARINA_NOTE_META[n].label}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded border border-[#d4af37]/35 bg-[#09120f]/90 p-2.5">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-display font-bold text-amber-300">
                      Cap. {hud.storyChapter}/{hud.totalChapters} · {hud.storyTitle}
                    </span>
                    <span className="font-mono-nums text-emerald-300 font-bold">
                      {hud.rupees} Rupias
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {hud.storyObjective}
                  </p>
                  <div className="mt-1.5 pt-1.5 border-t border-white/10 grid grid-cols-2 gap-1 text-[10.5px] text-slate-400">
                    <span>Corações: <strong className="text-rose-300">{hud.hp / 2}/{hud.maxHp / 2}</strong></span>
                    <span>Tempo: <strong className="font-mono-nums text-sky-300">{formatTime(hud.playTimeSeconds)}</strong></span>
                    <span>Skulltulas: <strong className="font-mono-nums text-yellow-300">{hud.skulltulas}/{hud.totalSkulltulas}</strong></span>
                    <span>Baús: <strong className="font-mono-nums text-amber-300">{hud.chestsOpened}/{hud.totalChests}</strong></span>
                  </div>
                </div>
              </div>

              {/* Right Column: Iconic 6 Sage Medallions Circle + 3 Spiritual Stones */}
              <div className="flex flex-col items-center justify-between rounded border border-[#d4af37]/40 bg-[#09120f]/90 p-3">
                <div className="font-display text-xs font-bold text-amber-300 mb-1">
                  Medalhões dos Seis Sábios
                </div>
                <svg viewBox="0 0 200 194" className="w-40 h-40">
                  <circle
                    cx="100"
                    cy="97"
                    r="72"
                    fill="none"
                    stroke="#d4af37"
                    strokeOpacity="0.28"
                    strokeWidth="2"
                  />
                  <polygon
                    points="100,26 162,132 38,132"
                    fill="none"
                    stroke="#d4af37"
                    strokeOpacity="0.3"
                    strokeWidth="1.4"
                  />
                  <polygon
                    points="100,168 162,62 38,62"
                    fill="none"
                    stroke="#d4af37"
                    strokeOpacity="0.3"
                    strokeWidth="1.4"
                  />
                  {/* Center Triforce Seal */}
                  <polygon
                    points="100,82 91,98 109,98"
                    fill="#facc15"
                    opacity={hud.hasMasterSword ? '0.9' : '0.25'}
                  />
                  <polygon
                    points="91,99 82,115 100,115"
                    fill="#eab308"
                    opacity={hud.hasMasterSword ? '0.9' : '0.25'}
                  />
                  <polygon
                    points="109,99 100,115 118,115"
                    fill="#eab308"
                    opacity={hud.hasMasterSword ? '0.9' : '0.25'}
                  />
                  {medallionNodes.map((m) => {
                    const active = hud.medallions[m.key];
                    return (
                      <g key={m.key}>
                        <circle
                          cx={m.x}
                          cy={m.y}
                          r="19"
                          fill={active ? m.color : '#111917'}
                          fillOpacity={active ? 0.92 : 0.95}
                          stroke={active ? '#fef08a' : '#334155'}
                          strokeWidth="2.2"
                        />
                        <text
                          x={m.x}
                          y={m.y + 3}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontWeight="bold"
                          fill={active ? '#09120d' : '#64748b'}
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* 3 Spiritual Stones Row */}
                <div className="w-full grid grid-cols-3 gap-2 mt-1 pt-2 border-t border-white/10">
                  {[
                    { key: 'kokiri' as const, label: 'Esmeralda Kokiri', color: 'bg-emerald-400 border-emerald-200 text-slate-950' },
                    { key: 'goron' as const, label: 'Rubi Goron', color: 'bg-rose-500 border-rose-200 text-white' },
                    { key: 'zora' as const, label: 'Safira Zora', color: 'bg-sky-400 border-sky-200 text-slate-950' },
                  ].map((st) => {
                    const owned = hud.stones[st.key];
                    return (
                      <div
                        key={st.key}
                        className={`px-1.5 py-1.5 rounded border text-center text-[10px] font-semibold ${
                          owned
                            ? st.color
                            : 'bg-[#101916] border-slate-700 text-slate-500'
                        }`}
                      >
                        {st.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SELECT ITEM (4x2 ZELDA GRID + DESCRIPTION BOX) */}
          {activeTab === 'items' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-4 gap-2">
                {itemSlots.map((slot) => {
                  const selected = selectedItem.id === slot.id;
                  return (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedItemId(slot.id)}
                      className={`relative flex flex-col items-center justify-center py-2.5 px-1.5 rounded bg-[#0c1612] border transition-colors cursor-pointer ${
                        selected
                          ? 'border-amber-400 ring-1 ring-amber-300 bg-[#15251e]'
                          : 'border-white/12 hover:border-amber-500/45'
                      } ${slot.owned ? 'opacity-100' : 'opacity-40'}`}
                    >
                      <div className="mb-1">
                        {slot.kind === 'ocarina' && <Music className="w-6 h-6 text-sky-400" />}
                        {slot.kind === 'shield' && <Shield className="w-6 h-6 text-blue-400" />}
                        {slot.kind === 'epona' && <Play className="w-6 h-6 text-amber-400" />}
                        {(slot.kind === 'kokiri' || slot.kind === 'master' || slot.kind === 'biggoron') && (
                          <Sword
                            className={`w-6 h-6 ${
                              slot.kind === 'kokiri'
                                ? 'text-emerald-400'
                                : slot.kind === 'master'
                                  ? 'text-indigo-300'
                                  : 'text-amber-300'
                            }`}
                          />
                        )}
                        {slot.kind === 'map' && <Globe className="w-6 h-6 text-lime-400" />}
                        {slot.kind === 'compass' && <Compass className="w-6 h-6 text-yellow-300" />}
                      </div>
                      <span className="text-[10px] font-medium text-center text-slate-200 leading-tight truncate max-w-full">
                        {slot.owned ? slot.name : 'Bloqueado'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* OoT Description Footer Box */}
              <div className="rounded border border-[#d4af37]/45 bg-[#09120f] p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <div className="font-display text-xs font-bold text-amber-300">
                    {selectedItem.owned ? selectedItem.name : 'Item Não Descoberto'}
                  </div>
                  <p className="text-xs text-slate-200 mt-0.5 leading-snug">
                    {selectedItem.owned
                      ? selectedItem.desc
                      : 'Explore baús e templos de Hyrule para conquistar este item.'}
                  </p>
                </div>
                {selectedItem.id === 'ocarina' && !fromTitle && (
                  <button
                    onClick={onOpenOcarina}
                    className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Tocar Ocarina
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: EQUIPMENT (SWORD TIERS & TUNICS) */}
          {activeTab === 'equip' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded border border-[#d4af37]/35 bg-[#09120f] p-3 flex flex-col justify-between">
                <div>
                  <div className="font-display text-xs font-bold text-amber-300 mb-2">
                    Equipamento Atual de Link
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-white/10">
                      <span className="text-slate-400">Espada</span>
                      <span className="font-semibold text-amber-200">
                        {swordInfo.find((s) => s.tier === hud.swordTier)?.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-white/10">
                      <span className="text-slate-400">Escudo</span>
                      <span className="font-semibold text-sky-300">Escudo Hylian</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-white/10">
                      <span className="text-slate-400">Túnica</span>
                      <span className="font-semibold text-emerald-300">
                        {tunicInfo.find((t) => t.tier === hud.tunicTier)?.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-400">Bônus Skulltulas</span>
                      <span className="font-semibold text-yellow-300">
                        {hud.skulltulas >= 30
                          ? '+2 Dano Heroico'
                          : hud.skulltulas >= 15
                            ? '+1 Dano Heroico'
                            : `${hud.skulltulas}/15 p/ +1 Dano`}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-3">
                  Encontre a Túnica Goron na Montanha da Morte, a Túnica Zora no Domínio Zora e a Espada Biggoron no topo da cratera.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="rounded border border-[#d4af37]/35 bg-[#09120f] p-3">
                  <div className="font-display text-xs font-bold text-amber-300 mb-2">
                    Espadas Desbloqueadas
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {swordInfo.map((sw) => {
                      const unlocked = hud.unlockedSwords.includes(sw.tier);
                      const equipped = hud.swordTier === sw.tier;
                      return (
                        <button
                          key={sw.tier}
                          disabled={!unlocked}
                          onClick={() => unlocked && onEquipSword(sw.tier)}
                          className={`p-2 rounded border text-left transition-colors ${
                            equipped
                              ? 'bg-emerald-900/55 border-emerald-400 text-white cursor-pointer'
                              : unlocked
                                ? 'bg-[#111e19] border-white/15 hover:border-amber-400/60 text-slate-200 cursor-pointer'
                                : 'bg-[#0b1310] border-white/5 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold truncate">
                              {unlocked ? sw.name : '???'}
                            </span>
                            {equipped && <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-amber-300/80 mt-0.5">
                            {unlocked ? sw.dmg : 'Não encontrada'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded border border-[#d4af37]/35 bg-[#09120f] p-3">
                  <div className="font-display text-xs font-bold text-amber-300 mb-2">
                    Túnicas Desbloqueadas
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {tunicInfo.map((tu) => {
                      const unlocked = hud.unlockedTunics.includes(tu.tier);
                      const equipped = hud.tunicTier === tu.tier;
                      return (
                        <button
                          key={tu.tier}
                          disabled={!unlocked}
                          onClick={() => unlocked && onEquipTunic(tu.tier)}
                          className={`p-2 rounded border text-left transition-colors ${
                            equipped
                              ? 'bg-emerald-900/55 border-emerald-400 text-white cursor-pointer'
                              : unlocked
                                ? 'bg-[#111e19] border-white/15 hover:border-amber-400/60 text-slate-200 cursor-pointer'
                                : 'bg-[#0b1310] border-white/5 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${unlocked ? tu.swatch : 'bg-slate-700'}`} />
                            {equipped && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                          </div>
                          <div className="text-[10.5px] font-bold truncate">
                            {unlocked ? tu.name.replace('Túnica ', '') : '???'}
                          </div>
                          <div className="text-[9px] text-amber-300/80 truncate">
                            {unlocked ? tu.perk : 'Baú / Skulltulas'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SETTINGS & DUBBING LANGUAGES + HYRULE MAP */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Dubbing Language Selection */}
              <div className="rounded border border-[#d4af37]/40 bg-[#09120f] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold text-amber-300">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Idioma da Dublagem</span>
                  </div>
                  <button
                    onClick={() => onToggleDub(!hud.dubEnabled)}
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                      hud.dubEnabled
                        ? 'bg-emerald-600/80 border-emerald-300/60 text-white'
                        : 'bg-slate-800 border-slate-600 text-slate-400'
                    }`}
                  >
                    {hud.dubEnabled ? 'Dublagem: Ligada' : 'Dublagem: Desligada'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {DUB_LANGUAGES.map((lang) => {
                    const active = hud.dubLanguage === lang.code;
                    return (
                      <button
                        key={lang.code}
                        onClick={() => onChangeDubLanguage(lang.code)}
                        className={`px-2 py-1.5 rounded border text-left text-[11px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#d4af37] border-amber-200 text-[#09120d] font-bold'
                            : 'bg-[#121f1a] border-white/12 text-slate-200 hover:border-amber-400/50'
                        }`}
                      >
                        <div className="truncate">{lang.label}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                  <span className="text-[10px] text-slate-400 truncate">
                    Voz ativa: {selectedLangMeta.nativeName}
                  </span>
                  <button
                    onClick={onTestDub}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Testar Dublagem</span>
                  </button>
                </div>
              </div>

              {/* Audio, Camera Sensitivity, Regions & Save */}
              <div className="rounded border border-[#d4af37]/40 bg-[#09120f] p-3 flex flex-col justify-between gap-2.5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-200">
                      Som & Música
                    </span>
                    <button
                      onClick={onToggleMute}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#121f1a] hover:bg-[#1a2c25] border border-white/15 text-xs text-slate-200 cursor-pointer"
                    >
                      {hud.muted ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                          <span>Silenciado</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Som Ativo</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-amber-200 mb-1">
                      Sensibilidade da Câmera
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'low', label: 'Baixa' },
                          { id: 'normal', label: 'Normal' },
                          { id: 'high', label: 'Alta' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => onChangeSensitivity(opt.id)}
                          className={`py-1 rounded border text-xs cursor-pointer ${
                            hud.cameraSensitivity === opt.id
                              ? 'bg-[#d4af37] border-amber-200 text-[#09120d] font-bold'
                              : 'bg-[#121f1a] border-white/15 text-slate-200 hover:border-amber-400/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-300 bg-[#101a16] rounded p-2 border border-white/10">
                    <span className="font-semibold text-amber-200">Região Atual: </span>
                    {hud.zoneName}
                  </div>
                </div>

                {!fromTitle && (
                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      onClick={handleSave}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savedNotice ? 'Salvo!' : 'Salvar Jogo'}</span>
                    </button>
                    <button
                      onClick={onReturnToTitle}
                      className="flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-white/10 hover:bg-white/15 text-slate-200 text-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Título</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom OoT Footer Bar */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#08100d] border-t border-[#d4af37]/40 text-[11px] text-slate-300 shrink-0">
          <span className="truncate">
            {currentTabMeta.title} · Dublagem: {selectedLangMeta.nativeName}
          </span>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded bg-[#d4af37] hover:bg-amber-400 text-[#09120d] font-bold text-xs cursor-pointer shrink-0"
          >
            {fromTitle ? 'Voltar ao Título' : 'Voltar ao Jogo'}
          </button>
        </div>
      </div>
    </div>
  );
};
