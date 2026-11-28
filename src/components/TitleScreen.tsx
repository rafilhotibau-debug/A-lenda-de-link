import React from 'react';
import { Maximize2, Play, RotateCw, Settings, Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  onContinue: () => void;
  hasSave: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onFullscreen: () => void;
  isPortrait: boolean;
  forceLandscape: boolean;
  onToggleLandscape: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onContinue,
  hasSave,
  muted,
  onToggleMute,
  onOpenSettings,
  onFullscreen,
  isPortrait,
  forceLandscape,
  onToggleLandscape,
}) => {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-between px-4 py-3 md:px-6 md:py-6 pointer-events-none bg-gradient-to-b from-[#07110b]/70 via-transparent to-[#07110b]/88">
      {/* Top Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between pointer-events-auto">
        <div className="text-[11px] tracking-wider text-amber-200/80 font-medium">
          Hyrule · Reino Sagrado
        </div>
        <div className="flex items-center gap-1.5">
          {isPortrait && (
            <button
              onClick={onToggleLandscape}
              title={forceLandscape ? 'Modo Deitado' : 'Modo Vertical'}
              aria-label="Alternar orientação"
              className="w-8 h-8 rounded-full bg-[#0d1812]/90 border border-amber-500/35 text-amber-100 hover:border-amber-400 flex items-center justify-center cursor-pointer shadow"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onFullscreen}
            title="Tela cheia"
            aria-label="Tela cheia"
            className="w-8 h-8 rounded-full bg-[#0d1812]/90 border border-amber-500/35 text-amber-100 hover:border-amber-400 flex items-center justify-center cursor-pointer shadow"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onOpenSettings}
            title="Configurações & Dublagem"
            aria-label="Configurações & Dublagem"
            className="w-8 h-8 rounded-full bg-[#0d1812]/90 border border-amber-400/50 text-amber-200 hover:border-amber-300 flex items-center justify-center cursor-pointer shadow"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleMute}
            title={muted ? 'Ativar som' : 'Silenciar som'}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            className="w-8 h-8 rounded-full bg-[#0d1812]/90 border border-amber-500/35 text-amber-100 hover:border-amber-400 flex items-center justify-center cursor-pointer shadow"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Center Emblem & Title */}
      <div className="flex flex-col items-center text-center max-w-xl pointer-events-auto">
        <svg
          width="54"
          height="54"
          viewBox="0 0 100 100"
          className="mb-2 drop-shadow-[0_4px_12px_rgba(234,179,8,0.35)]"
          aria-hidden="true"
        >
          <polygon points="50,12 34,40 66,40" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
          <polygon points="34,42 18,70 50,70" fill="#eab308" stroke="#fef08a" strokeWidth="1.5" />
          <polygon points="66,42 50,70 82,70" fill="#eab308" stroke="#fef08a" strokeWidth="1.5" />
          <rect x="47.5" y="18" width="5" height="66" rx="1.5" fill="#e2e8f0" />
          <path d="M32 58 L50 53 L68 58 L64 63 L50 60 L36 63 Z" fill="#3b82f6" stroke="#93c5fd" strokeWidth="1" />
        </svg>

        <h1 className="font-display text-2xl md:text-5xl font-bold tracking-wide text-amber-100 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] leading-tight text-balance">
          Lenda de Hyrule
        </h1>
        <p className="font-display text-sm md:text-xl text-amber-400 tracking-widest mt-0.5 mb-2.5">
          Ecos da Ocarina
        </p>
        <p className="text-xs md:text-sm text-slate-200/90 max-w-md leading-relaxed mb-4">
          Explore 12 regiões clássicas de Hyrule em uma jornada completa em português com diálogos, templos dos Sábios e a Ocarina do Tempo.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {hasSave && (
            <button
              onClick={onContinue}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/50 text-white font-display font-bold text-xs md:text-sm tracking-wider shadow-lg transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Continuar Aventura</span>
            </button>
          )}
          <button
            onClick={onStart}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0c140f] font-display font-bold text-xs md:text-sm tracking-wider shadow-lg transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          >
            {hasSave ? 'Nova Aventura' : 'Iniciar Aventura'}
          </button>
        </div>
      </div>

      {/* Bottom Controls Legend */}
      <div className="w-full max-w-3xl flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-3.5 py-1.5 rounded-lg bg-[#0b1510]/90 border border-white/10 text-[11px] text-slate-300 pointer-events-auto">
        <span><strong className="text-amber-300">WASD</strong> Mover</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">Clique / J</strong> Espada</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">Dir. / K</strong> Escudo</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">Q / L</strong> Mira-Z</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">Espaço</strong> Pular</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">Shift</strong> Rolar</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">E</strong> Interagir</span>
        <span aria-hidden="true">·</span>
        <span><strong className="text-amber-300">O</strong> Ocarina</span>
      </div>
    </div>
  );
};
