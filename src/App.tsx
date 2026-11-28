import { useEffect, useRef, useState } from 'react';
import { voiceEngine } from './audio/voiceEngine';
import { GameHUD } from './components/GameHUD';
import { OcarinaModal } from './components/OcarinaModal';
import { TitleScreen } from './components/TitleScreen';
import { ZeldaPauseMenu } from './components/ZeldaPauseMenu';
import { GameEngine } from './game/GameEngine';
import { GameHudSnapshot } from './types/game';

const INITIAL_HUD: GameHudSnapshot = {
  mode: 'title',
  hp: 12,
  maxHp: 12,
  magic: 100,
  rupees: 0,
  stones: { kokiri: false, goron: false, zora: false },
  medallions: {
    light: false,
    forest: false,
    fire: false,
    water: false,
    shadow: false,
    spirit: false,
  },
  hasMasterSword: false,
  swordTier: 'training',
  unlockedSwords: ['training'],
  tunicTier: 'kokiri',
  unlockedTunics: ['kokiri'],
  skulltulas: 0,
  totalSkulltulas: 30,
  chestsOpened: 0,
  totalChests: 16,
  enemiesDefeated: 0,
  playTimeSeconds: 0,
  hasSpeedBoost: false,
  introCaption: null,
  zoneName: 'Vila Kokiri',
  timeOfDay: 'day',
  isRaining: false,
  storyChapter: 1,
  totalChapters: 24,
  storyTitle: 'O Despertar Kokiri',
  storyObjective: 'Pegue sua Espada Kokiri no baú próximo e fale com a Grande Árvore Deku!',
  actionPrompt: null,
  targetInfo: null,
  dialogue: null,
  playerPos: { x: -36, z: 64.5, yaw: Math.PI * 0.85 },
  minimapEntities: [],
  spinCharge: 0,
  isShielding: false,
  muted: false,
  dubEnabled: voiceEngine.isDubEnabled(),
  dubLanguage: voiceEngine.getDubLanguage(),
  cameraSensitivity: voiceEngine.getCameraSensitivity(),
  webglError: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [initError, setInitError] = useState<string | null>(null);
  const [hasSave, setHasSave] = useState<boolean>(() => GameEngine.hasSavedGame());
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [forceLandscape, setForceLandscape] = useState(true);
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);

  const isRotated90 = isPortrait && forceLandscape;

  useEffect(() => {
    if (!titleSettingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setTitleSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [titleSettingsOpen]);

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  useEffect(() => {
    engineRef.current?.setRotated90(isRotated90);
  }, [isRotated90]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    try {
      const engine = new GameEngine(container, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
      engine.setRotated90(window.innerHeight > window.innerWidth && forceLandscape);
      setHasSave(GameEngine.hasSavedGame());
    } catch (err) {
      setInitError(
        err instanceof Error
          ? err.message
          : 'Não foi possível inicializar o renderizador 3D WebGL.'
      );
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const enterFullscreenLandscape = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // Fallback already handled via CSS 90deg landscape rotation
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#09120d]">
      <div
        style={
          isRotated90
            ? {
                position: 'fixed',
                top: 0,
                left: '100vw',
                width: '100vh',
                height: '100vw',
                transform: 'rotate(90deg)',
                transformOrigin: 'top left',
              }
            : undefined
        }
        className={isRotated90 ? 'overflow-hidden bg-[#09120d]' : 'relative w-full h-full overflow-hidden'}
      >
        {/* Dedicated WebGL Mount Container */}
        <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

        {/* Fallback if WebGL unavailable */}
        {(initError || hud.webglError) && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-[#09120d]/95">
            <div className="max-w-md rounded-xl bg-[#111c16] border border-amber-500/40 p-5 text-center">
              <h2 className="font-display text-lg font-bold text-amber-200 mb-2">
                Renderização 3D Indisponível
              </h2>
              <p className="text-xs text-slate-300">
                {initError || hud.webglError}
              </p>
            </div>
          </div>
        )}

        {hud.mode === 'title' && (
          <TitleScreen
            hasSave={hasSave}
            onStart={() => {
              setTitleSettingsOpen(false);
              enterFullscreenLandscape();
              engineRef.current?.startAdventure();
              setHasSave(true);
            }}
            onContinue={() => {
              setTitleSettingsOpen(false);
              enterFullscreenLandscape();
              engineRef.current?.continueAdventure();
            }}
            muted={hud.muted}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onOpenSettings={() => setTitleSettingsOpen(true)}
            onFullscreen={enterFullscreenLandscape}
            isPortrait={isPortrait}
            forceLandscape={forceLandscape}
            onToggleLandscape={() => setForceLandscape((v) => !v)}
          />
        )}

        {(hud.mode === 'intro' ||
          hud.mode === 'playing' ||
          hud.mode === 'pause' ||
          hud.mode === 'victory' ||
          hud.mode === 'gameover' ||
          hud.mode === 'ocarina') && (
          <GameHUD
            hud={hud}
            isRotated90={isRotated90}
            isPortrait={isPortrait}
            onToggleLandscape={() => setForceLandscape((v) => !v)}
            onFullscreen={enterFullscreenLandscape}
            onOpenMenu={() => engineRef.current?.setMode('pause')}
            onOpenOcarina={() => engineRef.current?.setMode('ocarina')}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onDismissDialogue={() => engineRef.current?.dismissDialogue()}
            onSkipIntro={() => engineRef.current?.skipIntro()}
            onInteract={() => engineRef.current?.triggerInteract()}
            onAttack={() => engineRef.current?.triggerAttack()}
            onJump={() => engineRef.current?.triggerJump()}
            onRoll={() => engineRef.current?.triggerRoll()}
            onZTarget={() => engineRef.current?.triggerZTarget()}
            onShield={(active) => engineRef.current?.setShield(active)}
            onVirtualMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
            onRestart={() => engineRef.current?.restartAdventure()}
            onContinueAfterVictory={() => engineRef.current?.setMode('playing')}
          />
        )}

        {hud.mode === 'ocarina' && (
          <OcarinaModal
            onPlayNote={(note) => engineRef.current?.playOcarinaNote(note)}
            onCompleteSong={(songId) => engineRef.current?.applyOcarinaSong(songId)}
            onClose={() => engineRef.current?.setMode('playing')}
          />
        )}

        {(hud.mode === 'pause' || (hud.mode === 'title' && titleSettingsOpen)) && (
          <ZeldaPauseMenu
            hud={hud}
            initialTab={hud.mode === 'title' ? 'settings' : 'quest'}
            fromTitle={hud.mode === 'title'}
            onClose={() => {
              if (hud.mode === 'title') {
                setTitleSettingsOpen(false);
              } else {
                engineRef.current?.setMode('playing');
              }
            }}
            onReturnToTitle={() => {
              setTitleSettingsOpen(false);
              engineRef.current?.returnToTitle();
              setHasSave(GameEngine.hasSavedGame());
            }}
            onOpenOcarina={() => engineRef.current?.setMode('ocarina')}
            onEquipSword={(tier) => engineRef.current?.equipSword(tier)}
            onEquipTunic={(tier) => engineRef.current?.equipTunic(tier)}
            onToggleDub={(enabled) => engineRef.current?.setDubEnabled(enabled)}
            onChangeDubLanguage={(lang) => engineRef.current?.setDubLanguage(lang)}
            onTestDub={() => engineRef.current?.testDubbing()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onChangeSensitivity={(sens) => engineRef.current?.setCameraSensitivity(sens)}
            onSaveGame={() => {
              engineRef.current?.triggerManualSave();
              setHasSave(true);
            }}
          />
        )}
      </div>
    </div>
  );
}
