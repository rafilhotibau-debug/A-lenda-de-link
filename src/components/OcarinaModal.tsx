import React, { useEffect, useState } from 'react';
import { Music, X } from 'lucide-react';
import {
  OCARINA_NOTE_META,
  OCARINA_SONGS,
  OcarinaNoteId,
  OcarinaSongId,
} from '../types/game';

interface OcarinaModalProps {
  onPlayNote: (note: OcarinaNoteId) => void;
  onCompleteSong: (songId: OcarinaSongId) => void;
  onClose: () => void;
}

const NOTE_ORDER: OcarinaNoteId[] = ['A', 'C_DOWN', 'C_RIGHT', 'C_LEFT', 'C_UP'];

export const OcarinaModal: React.FC<OcarinaModalProps> = ({
  onPlayNote,
  onCompleteSong,
  onClose,
}) => {
  const [history, setHistory] = useState<OcarinaNoteId[]>([]);
  const [matchedName, setMatchedName] = useState<string | null>(null);

  const handleNote = (note: OcarinaNoteId) => {
    onPlayNote(note);
    const next = [...history, note].slice(-6);
    setHistory(next);

    for (const song of OCARINA_SONGS) {
      if (
        next.length === song.notes.length &&
        song.notes.every((n, idx) => n === next[idx])
      ) {
        setMatchedName(song.name);
        setTimeout(() => {
          onCompleteSong(song.id);
        }, 420);
        break;
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Digit1' || e.code === 'KeyZ') handleNote('A');
      else if (e.code === 'Digit2' || e.code === 'KeyX') handleNote('C_DOWN');
      else if (e.code === 'Digit3' || e.code === 'KeyC') handleNote('C_RIGHT');
      else if (e.code === 'Digit4' || e.code === 'KeyV') handleNote('C_LEFT');
      else if (e.code === 'Digit5' || e.code === 'KeyB') handleNote('C_UP');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center p-2 md:p-3 pointer-events-none select-none">
      <div className="pointer-events-auto w-full max-w-3xl rounded-xl bg-[#0a140f]/92 border border-amber-500/45 shadow-2xl px-3 py-2 text-slate-100">
        {/* Top Header + Inline Musical Staff + Close */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <Music className="w-3.5 h-3.5 text-sky-400" />
            <h2 className="font-display text-xs md:text-sm font-bold text-amber-100">
              Ocarina do Tempo
            </h2>
          </div>

          <div className="relative flex-1 h-9 rounded-md bg-[#122019] border border-white/10 px-2 flex items-center justify-center overflow-hidden">
            <div className="absolute inset-x-2 flex flex-col justify-between h-5 opacity-25 pointer-events-none">
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className="w-full h-px bg-amber-200" />
              ))}
            </div>
            {matchedName ? (
              <span className="text-[11px] font-semibold text-amber-200 z-10 truncate">
                Melodia Reconhecida: {matchedName}
              </span>
            ) : history.length === 0 ? (
              <span className="text-[10px] text-slate-400 z-10 truncate">
                Toque as teclas abaixo (1–5) ou escolha uma melodia
              </span>
            ) : (
              <div className="flex items-center gap-2 z-10">
                {history.map((n, idx) => {
                  const meta = OCARINA_NOTE_META[n];
                  const yOffset =
                    n === 'C_UP'
                      ? '-6px'
                      : n === 'C_LEFT'
                        ? '-3px'
                        : n === 'C_RIGHT'
                          ? '0px'
                          : n === 'C_DOWN'
                            ? '3px'
                            : '6px';
                  return (
                    <div
                      key={`${n}-${idx}`}
                      style={{
                        transform: `translateY(${yOffset})`,
                        backgroundColor: meta.color,
                      }}
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-950 shadow border border-white/80"
                    >
                      {meta.label}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/8 hover:bg-white/15 text-[10px] text-slate-200 cursor-pointer shrink-0 touch-none"
          >
            <X className="w-3.5 h-3.5" />
            <span>Fechar</span>
          </button>
        </div>

        {/* Bottom Row: 5 Ocarina Keys + 6 Quick Melodies */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <div className="flex-1 grid grid-cols-5 gap-1.5">
            {NOTE_ORDER.map((n) => {
              const meta = OCARINA_NOTE_META[n];
              return (
                <button
                  key={n}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleNote(n);
                  }}
                  className="flex flex-col items-center justify-center py-1.5 rounded-lg bg-[#16251d] hover:bg-[#1e3328] border border-white/15 active:scale-90 transition-transform cursor-pointer touch-none"
                >
                  <span
                    style={{ backgroundColor: meta.color }}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-slate-950 font-bold text-xs shadow"
                  >
                    {meta.label}
                  </span>
                  <span className="text-[9px] font-mono-nums text-slate-300 mt-0.5">
                    {meta.keyHint}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="sm:w-72 grid grid-cols-3 sm:grid-cols-2 gap-1">
            {OCARINA_SONGS.map((song) => (
              <button
                key={song.id}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCompleteSong(song.id);
                }}
                className="text-left px-2 py-1 rounded-md bg-[#132019] hover:bg-[#1a2c22] border border-amber-500/25 hover:border-amber-400/60 active:scale-95 transition-colors cursor-pointer touch-none"
              >
                <div className="font-display text-[10px] font-bold text-amber-200 truncate">
                  {song.name}
                </div>
                <div className="text-[8.5px] font-mono-nums text-amber-300/80 truncate">
                  {song.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
