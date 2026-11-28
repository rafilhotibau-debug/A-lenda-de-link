import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Crosshair,
  Eye,
  EyeOff,
  FastForward,
  Hand,
  Maximize2,
  Music,
  RotateCcw,
  RotateCw,
  Settings,
  Shield,
  Sword,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { GameHudSnapshot, SwordTier } from '../types/game';

interface GameHUDProps {
  hud: GameHudSnapshot;
  isRotated90: boolean;
  isPortrait: boolean;
  onToggleLandscape: () => void;
  onFullscreen: () => void;
  onOpenMenu: () => void;
  onOpenOcarina: () => void;
  onToggleMute: () => void;
  onDismissDialogue: () => void;
  onSkipIntro: () => void;
  onInteract: () => void;
  onAttack: () => void;
  onJump: () => void;
  onRoll: () => void;
  onZTarget: () => void;
  onShield: (active: boolean) => void;
  onVirtualMove: (x: number, z: number) => void;
  onRestart: () => void;
  onContinueAfterVictory: () => void;
}

const SWORD_LABELS: Record<SwordTier, string> = {
  training: 'Treino',
  kokiri: 'Kokiri',
  master: 'Mestra',
  biggoron: 'Biggoron',
};

function formatPlayTime(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const HeartIcon: React.FC<{ fill: 'full' | 'half' | 'empty' }> = ({ fill }) => (
  <svg width="14" height="13" viewBox="0 0 24 22" aria-hidden="true">
    <defs>
      <linearGradient id="halfHeart" x1="0" y1="0" x2="1" y2="0">
        <stop offset="50%" stopColor="#ef4444" />
        <stop offset="50%" stopColor="#1f2937" />
      </linearGradient>
    </defs>
    <path
      d="M12 20.5C12 20.5 2 14.2 2 7.5C2 4.2 4.5 1.8 7.5 1.8C9.4 1.8 11.1 2.8 12 4.3C12.9 2.8 14.6 1.8 16.5 1.8C19.5 1.8 22 4.2 22 7.5C22 14.2 12 20.5 12 20.5Z"
      fill={
        fill === 'full'
          ? '#ef4444'
          : fill === 'half'
            ? 'url(#halfHeart)'
            : '#1f2937'
      }
      stroke="#fca5a5"
      strokeWidth="1.5"
    />
  </svg>
);

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  isRotated90,
  isPortrait,
  onToggleLandscape,
  onFullscreen,
  onOpenMenu,
  onOpenOcarina,
  onToggleMute,
  onDismissDialogue,
  onSkipIntro,
  onInteract,
  onAttack,
  onJump,
  onRoll,
  onZTarget,
  onShield,
  onVirtualMove,
  onRestart,
  onContinueAfterVictory,
}) => {
  const [controlsHidden, setControlsHidden] = useState(false);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const [isStickActive, setIsStickActive] = useState(false);
  const stickPointerId = React.useRef<number | null>(null);
  const shieldPointerId = React.useRef<number | null>(null);
  const stickOrigin = React.useRef({ x: 0, y: 0 });

  const resetStick = React.useCallback(() => {
    stickPointerId.current = null;
    setIsStickActive(false);
    setStickOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  }, [onVirtualMove]);

  const resetShield = React.useCallback(() => {
    if (shieldPointerId.current !== null) {
      shieldPointerId.current = null;
      onShield(false);
    }
  }, [onShield]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setControlsHidden((prev) => !prev);
      }
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (stickPointerId.current === e.pointerId) {
        resetStick();
      }
      if (shieldPointerId.current === e.pointerId) {
        resetShield();
      }
    };
    const onWindowBlur = () => {
      resetStick();
      resetShield();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        resetStick();
        resetShield();
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [resetStick, resetShield]);

  useEffect(() => {
    if (hud.mode !== 'playing' || controlsHidden) {
      resetStick();
      resetShield();
    }
  }, [hud.mode, controlsHidden, resetStick, resetShield]);

  const blurActive = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  if (hud.mode === 'intro') {
    return (
      <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between select-none">
        {/* Top Letterbox Bar */}
        <div className="w-full h-11 md:h-14 bg-black/95 flex items-center justify-between px-4 pointer-events-auto border-b border-amber-500/20">
          <span className="font-display text-xs md:text-sm tracking-wider text-amber-200/90">
            Lenda de Hyrule · Prólogo
          </span>
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              blurActive();
              onSkipIntro();
            }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-100 text-xs font-medium cursor-pointer touch-none"
          >
            <span>Pular Cena</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Bottom Letterbox Bar with PT-BR Subtitles */}
        <div className="w-full min-h-16 md:min-h-20 bg-black/95 border-t border-amber-500/20 flex items-center justify-center px-4 py-2.5">
          {hud.introCaption && (
            <div className="max-w-2xl text-center">
              <div className="font-display text-[11px] md:text-xs font-bold text-amber-300 mb-0.5">
                {hud.introCaption.speaker}
              </div>
              <p className="text-xs md:text-sm text-slate-100 leading-snug">
                {hud.introCaption.text}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const updateStick = (clientX: number, clientY: number) => {
    const maxR = 26;
    const deadzone = 0.12;
    const rawDx = clientX - stickOrigin.current.x;
    const rawDy = clientY - stickOrigin.current.y;
    let dx = isRotated90 ? rawDy : rawDx;
    let dy = isRotated90 ? -rawDx : rawDy;

    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setStickOffset({ x: dx, y: dy });

    const normDist = Math.min(1, dist / maxR);
    if (normDist <= deadzone || dist < 0.001) {
      onVirtualMove(0, 0);
      return;
    }
    const scaled = (normDist - deadzone) / (1 - deadzone);
    onVirtualMove((dx / dist) * scaled, (dy / dist) * scaled);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    blurActive();
    stickPointerId.current = e.pointerId;
    setIsStickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }
    const rect = e.currentTarget.getBoundingClientRect();
    stickOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    resetStick();
  };

  const totalHearts = Math.ceil(hud.maxHp / 2);
  const hearts = Array.from({ length: totalHearts }, (_, idx) => {
    const heartHp = hud.hp - idx * 2;
    if (heartHp >= 2) return 'full' as const;
    if (heartHp === 1) return 'half' as const;
    return 'empty' as const;
  });

  const stonesCount =
    (hud.stones.kokiri ? 1 : 0) +
    (hud.stones.goron ? 1 : 0) +
    (hud.stones.zora ? 1 : 0);

  const medallionsCount =
    (hud.medallions.light ? 1 : 0) +
    (hud.medallions.forest ? 1 : 0) +
    (hud.medallions.fire ? 1 : 0) +
    (hud.medallions.water ? 1 : 0) +
    (hud.medallions.shadow ? 1 : 0) +
    (hud.medallions.spirit ? 1 : 0);

  const timeLabel =
    hud.timeOfDay === 'day'
      ? 'Dia'
      : hud.timeOfDay === 'sunset'
        ? 'Entardecer'
        : 'Noite';

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-3.5 select-none">
      {/* Top Row: Compact Status + Center Zone + Round Side Buttons & Minimap */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Hearts, Magic, Rupees, Stones, Sword & Timer */}
        <div className="pointer-events-auto rounded-lg bg-[#0a140f]/86 border border-amber-500/25 px-2.5 py-2 shadow-md max-w-[195px]">
          <div className="flex flex-wrap items-center gap-0.5 mb-1.5">
            {hearts.map((h, i) => (
              <HeartIcon key={i} fill={h} />
            ))}
          </div>

          <div className="w-28 h-1.5 rounded-full bg-slate-900 border border-emerald-400/35 overflow-hidden mb-1.5">
            <div
              className="h-full bg-emerald-400 transition-all duration-150"
              style={{ width: `${hud.magic}%` }}
            />
          </div>

          {hud.spinCharge > 0.08 && (
            <div className="w-28 h-1 rounded-full bg-slate-900 border border-sky-400/40 overflow-hidden mb-1.5">
              <div
                className="h-full bg-sky-400"
                style={{ width: `${Math.round(hud.spinCharge * 100)}%` }}
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1">
              <svg width="10" height="14" viewBox="0 0 14 18" aria-hidden="true">
                <polygon
                  points="7,1 13,5 13,13 7,17 1,13 1,5"
                  fill="#22c55e"
                  stroke="#bbf7d0"
                  strokeWidth="1.2"
                />
              </svg>
              <span className="font-mono-nums font-bold text-xs text-emerald-300">
                {String(hud.rupees).padStart(3, '0')}
              </span>
            </div>

            <div className="flex items-center gap-1" title="Pedras Espirituais">
              <span
                className={`w-2.5 h-2.5 rounded-full border ${
                  hud.stones.kokiri
                    ? 'bg-emerald-400 border-emerald-200'
                    : 'bg-slate-800 border-slate-600'
                }`}
              />
              <span
                className={`w-2.5 h-2.5 rounded-full border ${
                  hud.stones.goron
                    ? 'bg-rose-500 border-rose-200'
                    : 'bg-slate-800 border-slate-600'
                }`}
              />
              <span
                className={`w-2.5 h-2.5 rounded-full border ${
                  hud.stones.zora
                    ? 'bg-sky-400 border-sky-200'
                    : 'bg-slate-800 border-slate-600'
                }`}
              />
              <span className="font-mono-nums text-[10px] text-slate-300 ml-0.5">
                {stonesCount}/3
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-1 pt-1 border-t border-white/10 text-[9.5px] text-slate-300">
            <span className="text-amber-200/90 font-medium truncate">
              Espada: {SWORD_LABELS[hud.swordTier]}
              {hud.hasSpeedBoost ? ' · Epona' : ''}
            </span>
            <span className="font-mono-nums text-slate-400 shrink-0">
              {formatPlayTime(hud.playTimeSeconds)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-0.5 text-[9.5px] text-amber-200/85">
            <span>Skulltulas: <strong className="font-mono-nums text-yellow-300">{hud.skulltulas}/{hud.totalSkulltulas}</strong></span>
            <span>Baús: <strong className="font-mono-nums text-amber-300">{hud.chestsOpened}/{hud.totalChests}</strong></span>
          </div>

          {hud.hasMasterSword && (
            <div
              className="flex items-center justify-between gap-1 mt-1 pt-1 border-t border-white/10"
              title="Medalhões dos Sábios"
            >
              <div className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full border ${hud.medallions.light ? 'bg-amber-300 border-amber-100' : 'bg-slate-800 border-slate-600'}`} />
                <span className={`w-2 h-2 rounded-full border ${hud.medallions.forest ? 'bg-emerald-400 border-emerald-100' : 'bg-slate-800 border-slate-600'}`} />
                <span className={`w-2 h-2 rounded-full border ${hud.medallions.fire ? 'bg-rose-500 border-rose-200' : 'bg-slate-800 border-slate-600'}`} />
                <span className={`w-2 h-2 rounded-full border ${hud.medallions.water ? 'bg-sky-400 border-sky-100' : 'bg-slate-800 border-slate-600'}`} />
                <span className={`w-2 h-2 rounded-full border ${hud.medallions.shadow ? 'bg-purple-400 border-purple-100' : 'bg-slate-800 border-slate-600'}`} />
                <span className={`w-2 h-2 rounded-full border ${hud.medallions.spirit ? 'bg-orange-400 border-orange-100' : 'bg-slate-800 border-slate-600'}`} />
              </div>
              <span className="font-mono-nums text-[10px] text-amber-200 ml-1">
                {medallionsCount}/6
              </span>
            </div>
          )}
        </div>

        {/* Top-Center: Compact Zone & Story Header + Z-Target Enemy Bar */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="px-3 py-1 rounded-md bg-[#0a140f]/86 border border-amber-500/20 text-center shadow max-w-[300px]">
            <div className="font-display text-xs font-bold text-amber-100 tracking-wide truncate">
              {hud.zoneName} · {timeLabel}
            </div>
            <div className="text-[10px] font-semibold text-amber-300 truncate">
              Cap. {hud.storyChapter}/{hud.totalChapters} · {hud.storyTitle}
            </div>
            <div className="text-[10px] text-slate-300 truncate">
              {hud.storyObjective}
            </div>
          </div>

          {hud.targetInfo && (
            <div className="px-3 py-1.5 rounded-md bg-[#140c0c]/90 border border-amber-400/50 shadow min-w-[160px]">
              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-200 mb-1">
                <span>Mira-Z · {hud.targetInfo.name}</span>
                <span className="font-mono-nums">
                  {hud.targetInfo.hp}/{hud.targetInfo.maxHp}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-150"
                  style={{
                    width: `${Math.max(
                      0,
                      (hud.targetInfo.hp / hud.targetInfo.maxHp) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Round Side Utility Buttons + Round Hyrule World Minimap */}
        <div className="pointer-events-auto flex items-start gap-1.5">
          <div className="flex flex-col gap-1.5">
            {hud.mode === 'playing' && (
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  blurActive();
                  onOpenMenu();
                }}
                aria-label="Menu de Pausa (Esc / P)"
                title="Menu de Pausa (Esc / P)"
                className="w-7 h-7 rounded-full bg-[#1b2b18]/95 border border-amber-400/55 text-amber-200 hover:border-amber-300 active:scale-90 flex items-center justify-center cursor-pointer shadow touch-none"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                blurActive();
                onToggleMute();
              }}
              aria-label={hud.muted ? 'Ativar som' : 'Silenciar som'}
              title={hud.muted ? 'Ativar som' : 'Silenciar som'}
              className="w-7 h-7 rounded-full bg-[#0a140f]/88 border border-white/15 text-amber-100 hover:border-amber-400 active:scale-90 flex items-center justify-center cursor-pointer shadow touch-none"
            >
              {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                blurActive();
                onFullscreen();
              }}
              aria-label="Tela cheia"
              title="Tela cheia"
              className="w-7 h-7 rounded-full bg-[#0a140f]/88 border border-white/15 text-amber-100 hover:border-amber-400 active:scale-90 flex items-center justify-center cursor-pointer shadow touch-none"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            {isPortrait && (
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  blurActive();
                  onToggleLandscape();
                }}
                aria-label="Alternar orientação"
                title="Alternar orientação"
                className="w-7 h-7 rounded-full bg-[#0a140f]/88 border border-white/15 text-amber-100 hover:border-amber-400 active:scale-90 flex items-center justify-center cursor-pointer shadow touch-none"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                blurActive();
                setControlsHidden((v) => !v);
              }}
              aria-label={controlsHidden ? 'Mostrar botões (H)' : 'Ocultar botões (H)'}
              title={controlsHidden ? 'Mostrar botões (H)' : 'Ocultar botões (H)'}
              className="w-7 h-7 rounded-full bg-[#0a140f]/88 border border-white/15 text-amber-100 hover:border-amber-400 active:scale-90 flex items-center justify-center cursor-pointer shadow touch-none"
            >
              {controlsHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="w-18 h-18 md:w-20 md:h-20 rounded-full bg-[#0a140f]/88 border border-amber-500/35 p-1 shadow-md">
            <svg viewBox="-145 -145 290 290" className="w-full h-full">
              <circle
                cx="0"
                cy="0"
                r="135"
                fill="#112217"
                stroke="#36533e"
                strokeWidth="4"
              />
              {/* Gerudo Desert Tint */}
              <circle cx="-96" cy="-54" r="24" fill="#926c3a" opacity="0.35" />
              {/* Death Mountain Tint */}
              <circle cx="94" cy="-32" r="20" fill="#7c3a2d" opacity="0.4" />
              {/* Lake Hylia & Zora River */}
              <circle cx="-84" cy="16" r="24" fill="#0284c7" opacity="0.55" />
              <path
                d="M 68 -78 Q 22 -18 -84 16"
                fill="none"
                stroke="#0284c7"
                strokeWidth="9"
                strokeLinecap="round"
                opacity="0.6"
              />
              {hud.minimapEntities.map((ent, idx) => {
                if (ent.type === 'temple') {
                  return (
                    <rect
                      key={idx}
                      x={ent.x - 11}
                      y={ent.z - 11}
                      width="22"
                      height="22"
                      fill="#e2e8f0"
                      rx="3"
                    />
                  );
                }
                if (ent.type === 'deku') {
                  return (
                    <circle key={idx} cx={ent.x} cy={ent.z} r="12" fill="#22c55e" opacity="0.85" />
                  );
                }
                if (ent.type === 'stone') {
                  return (
                    <circle
                      key={idx}
                      cx={ent.x}
                      cy={ent.z}
                      r="8.5"
                      fill="#facc15"
                      stroke="#ffffff"
                      strokeWidth="2.2"
                    />
                  );
                }
                if (ent.type === 'chest') {
                  return (
                    <rect
                      key={idx}
                      x={ent.x - 4.5}
                      y={ent.z - 4.5}
                      width="9"
                      height="9"
                      fill="#fb923c"
                    />
                  );
                }
                if (ent.type === 'npc') {
                  return (
                    <circle
                      key={idx}
                      cx={ent.x}
                      cy={ent.z}
                      r="5.5"
                      fill="#22d3ee"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  );
                }
                if (ent.type === 'boss') {
                  return (
                    <circle
                      key={idx}
                      cx={ent.x}
                      cy={ent.z}
                      r="8"
                      fill="#dc2626"
                      stroke="#facc15"
                      strokeWidth="2.4"
                    />
                  );
                }
                return <circle key={idx} cx={ent.x} cy={ent.z} r="4.2" fill="#ef4444" />;
              })}
              <g
                transform={`translate(${hud.playerPos.x}, ${hud.playerPos.z}) rotate(${
                  (-hud.playerPos.yaw * 180) / Math.PI + 180
                })`}
              >
                <polygon
                  points="0,-13 9,10 0,5 -9,10"
                  fill="#38bdf8"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Area: Left Round Joystick + Center Dialogue + Right Round Side Buttons */}
      {hud.mode !== 'ocarina' && (
        <div className="relative flex items-end justify-between gap-2">
          {/* Bottom-Left: Round Virtual Joystick (hidden during NPC conversations so dialogue sits cleanly at bottom) */}
          <div className="shrink-0">
            {!controlsHidden && !hud.dialogue && (
              <div
                onPointerDown={handleStickDown}
                onPointerMove={handleStickMove}
                onPointerUp={handleStickUp}
                onPointerCancel={handleStickUp}
                onLostPointerCapture={handleStickUp}
                className={`relative pointer-events-auto w-20 h-20 rounded-full bg-[#0b1510]/85 border flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-lg ${
                  isStickActive
                    ? 'border-amber-400/80 opacity-100'
                    : 'border-amber-500/40 opacity-88 hover:opacity-100'
                }`}
                title="Direcional (ou use WASD / Setas)"
              >
                <div className="absolute inset-2.5 rounded-full border border-amber-500/20 pointer-events-none" />
                <div
                  style={{
                    transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
                  }}
                  className={`w-7 h-7 rounded-full border shadow-md pointer-events-none ${
                    isStickActive
                      ? 'bg-amber-300 border-white scale-105'
                      : 'bg-amber-400/95 border-amber-100 transition-transform duration-75'
                  }`}
                />
              </div>
            )}
          </div>

          {/* Bottom-Center: Dialogue Box with Pagination */}
          <div className="flex-1 flex flex-col items-center justify-end px-2">
            {hud.dialogue && (
              <div
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  blurActive();
                  onDismissDialogue();
                }}
                className="pointer-events-auto w-full max-w-md rounded-lg bg-[#0a130e]/95 border border-amber-400/50 px-3.5 py-2.5 shadow-xl cursor-pointer touch-none"
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="font-display text-xs font-bold text-amber-300">
                    {hud.dialogue.speaker}
                  </div>
                  {hud.dialogue.totalPages && hud.dialogue.totalPages > 1 && (
                    <span className="font-mono-nums text-[10px] text-amber-200/75">
                      {hud.dialogue.page}/{hud.dialogue.totalPages}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-100 leading-snug">
                  {hud.dialogue.text}
                </p>
                <div className="text-right text-[10px] text-amber-300/80 mt-1">
                  {hud.dialogue.totalPages &&
                  hud.dialogue.page &&
                  hud.dialogue.page < hud.dialogue.totalPages
                    ? 'Toque ou pressione E para continuar ▶'
                    : 'Toque ou pressione E para fechar'}
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Right: Round Side Action Buttons (Zelda Ergonomic Cluster) */}
          <div className="shrink-0 flex flex-col items-end gap-2">
            {hud.actionPrompt && !hud.dialogue && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-[#0a140f]/90 border border-emerald-400/40 text-[10px] font-medium text-emerald-100 shadow max-w-[145px] truncate">
                  {hud.actionPrompt}
                </span>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    blurActive();
                    onInteract();
                  }}
                  title={hud.actionPrompt}
                  aria-label={hud.actionPrompt}
                  className="w-11 h-11 rounded-full bg-emerald-600/95 hover:bg-emerald-500 active:scale-90 border-2 border-emerald-200/75 text-white flex flex-col items-center justify-center shadow-lg cursor-pointer shrink-0 touch-none"
                >
                  <Hand className="w-4 h-4" />
                  <span className="text-[7px] font-bold leading-none mt-0.5">E</span>
                </button>
              </div>
            )}

            {!controlsHidden && !hud.dialogue && (
              <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
                <div className="flex items-center gap-2 mr-1">
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      blurActive();
                      onRoll();
                    }}
                    title="Rolar (Shift)"
                    aria-label="Rolar"
                    className="w-10 h-10 rounded-full bg-[#15221c]/90 hover:bg-[#1f332a] active:scale-90 border border-white/25 text-slate-100 flex flex-col items-center justify-center shadow-md cursor-pointer touch-none"
                  >
                    <Wind className="w-3.5 h-3.5 text-emerald-300" />
                    <span className="text-[7px] leading-none mt-0.5 text-slate-300">Rolar</span>
                  </button>

                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      blurActive();
                      onZTarget();
                    }}
                    title="Mira-Z (Q)"
                    aria-label="Mira-Z"
                    className={`w-10 h-10 rounded-full active:scale-90 border flex flex-col items-center justify-center shadow-md cursor-pointer touch-none ${
                      hud.targetInfo
                        ? 'bg-amber-500 border-amber-200 text-slate-950 font-bold'
                        : 'bg-[#211c10]/90 hover:bg-[#302816] border-amber-400/45 text-amber-200'
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span className="text-[7px] leading-none mt-0.5">Mira</span>
                  </button>

                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      blurActive();
                      onOpenOcarina();
                    }}
                    title="Ocarina (O)"
                    aria-label="Ocarina"
                    className="w-10 h-10 rounded-full bg-sky-600/90 hover:bg-sky-500 active:scale-90 border border-sky-300/60 text-white flex flex-col items-center justify-center shadow-md cursor-pointer touch-none"
                  >
                    <Music className="w-3.5 h-3.5" />
                    <span className="text-[7px] leading-none mt-0.5">Ocarina</span>
                  </button>
                </div>

                <div className="flex items-end gap-2">
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      blurActive();
                      onJump();
                    }}
                    title="Pular (Espaço)"
                    aria-label="Pular"
                    className="w-11 h-11 rounded-full bg-[#1d2a16]/92 hover:bg-[#2a3d20] active:scale-90 border border-amber-400/50 text-amber-100 flex flex-col items-center justify-center shadow-lg cursor-pointer touch-none"
                  >
                    <ArrowUp className="w-4 h-4 text-amber-300" />
                    <span className="text-[8px] leading-none mt-0.5">Pular</span>
                  </button>

                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      shieldPointerId.current = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // Ignore capture failures
                      }
                      onShield(true);
                    }}
                    onPointerUp={(e) => {
                      if (shieldPointerId.current !== e.pointerId) return;
                      shieldPointerId.current = null;
                      blurActive();
                      onShield(false);
                    }}
                    onPointerCancel={(e) => {
                      if (shieldPointerId.current !== e.pointerId) return;
                      shieldPointerId.current = null;
                      onShield(false);
                    }}
                    onLostPointerCapture={(e) => {
                      if (shieldPointerId.current !== e.pointerId) return;
                      shieldPointerId.current = null;
                      onShield(false);
                    }}
                    title="Escudo (Segurar K)"
                    aria-label="Escudo"
                    className={`w-11 h-11 rounded-full active:scale-90 border flex flex-col items-center justify-center shadow-lg cursor-pointer touch-none ${
                      hud.isShielding
                        ? 'bg-sky-600 border-sky-200 text-white'
                        : 'bg-[#121e2b]/92 hover:bg-[#192c3f] border-sky-400/45 text-sky-100'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-sky-300" />
                    <span className="text-[8px] leading-none mt-0.5">Escudo</span>
                  </button>

                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      blurActive();
                      onAttack();
                    }}
                    title="Espada (J ou Clique)"
                    aria-label="Espada"
                    className="w-13 h-13 rounded-full bg-[#153623]/95 hover:bg-[#1d4b31] active:scale-90 border-2 border-emerald-400/70 text-emerald-100 flex flex-col items-center justify-center shadow-xl cursor-pointer touch-none"
                  >
                    <Sword className="w-5 h-5 text-emerald-300" />
                    <span className="text-[8px] font-semibold leading-none mt-0.5">Espada</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {hud.mode === 'victory' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/60 pointer-events-auto">
          <div className="max-w-sm w-full rounded-xl bg-[#0c1611] border border-amber-400/60 p-5 text-center shadow-2xl">
            <div className="font-display text-xl font-bold text-amber-300 mb-1.5">
              Lenda de Hyrule Cumprida
            </div>
            <p className="text-xs text-slate-200 leading-relaxed mb-4">
              Você reuniu as 3 Pedras Espirituais, despertou os 6 Sábios com a Espada Mestra e derrotou Ganondorf e Ganon para salvar Hyrule!
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-slate-300 mb-4">
              <span>Tempo: <strong className="font-mono-nums text-sky-300">{formatPlayTime(hud.playTimeSeconds)}</strong></span>
              <span>·</span>
              <span>Rupias: <strong className="font-mono-nums text-emerald-300">{hud.rupees}</strong></span>
              <span>·</span>
              <span>Inimigos: <strong className="font-mono-nums text-amber-300">{hud.enemiesDefeated}</strong></span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={onContinueAfterVictory}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Continuar
              </button>
              <button
                onClick={onRestart}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {hud.mode === 'gameover' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/75 pointer-events-auto">
          <div className="max-w-xs w-full rounded-xl bg-[#160b0b] border border-rose-500/50 p-5 text-center shadow-2xl">
            <div className="font-display text-lg font-bold text-rose-400 mb-1.5">
              Você Caiu em Batalha
            </div>
            <p className="text-xs text-slate-300 mb-4">
              A luz da fada Navi restaura sua força para tentar novamente.
            </p>
            <button
              onClick={onRestart}
              className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer"
            >
              Levantar Novamente
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
