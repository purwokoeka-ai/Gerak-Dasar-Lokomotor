import { Star, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playCorrectFanfare,
  playSelectChime,
  playStepSound,
  playTryAgainSound,
  speakIndonesian,
  stopSpeech,
} from './audio/sound';
import { ControlDock } from './components/ControlDock';
import { MOVEMENT_MAP, MOVEMENTS } from './data/movements';
import { SceneManager } from './three/SceneManager';
import type {
  AppMode,
  CameraPreset,
  CharacterId,
  MovementId,
  QuizQuestion,
} from './types';

const STARS_STORAGE_KEY = 'lokomotor_sd1_stars';

function loadSavedStars(): number {
  try {
    const raw = window.localStorage.getItem(STARS_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function makeQuizQuestion(previousTarget?: MovementId): QuizQuestion {
  const pool = MOVEMENTS.map((m) => m.id);
  const candidates = previousTarget ? pool.filter((id) => id !== previousTarget) : pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)];

  const distractors = pool.filter((id) => id !== target);
  // Shuffle distractors
  for (let i = distractors.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
  }
  const options = [target, distractors[0], distractors[1]];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    target,
    options,
    answered: false,
    selectedOption: null,
    isCorrect: null,
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<SceneManager | null>(null);
  const soundEnabledRef = useRef(true);

  const [mode, setMode] = useState<AppMode>('belajar');
  const [activeMovement, setActiveMovement] = useState<MovementId>('berjalan');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [character, setCharacter] = useState<CharacterId>('budi');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('sudut');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [stars, setStars] = useState<number>(() => loadSavedStars());
  const [quiz, setQuiz] = useState<QuizQuestion | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    if (!soundEnabled) stopSpeech();
  }, [soundEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STARS_STORAGE_KEY, String(stars));
    } catch {
      // Ignore storage errors
    }
  }, [stars]);

  // Mount Three.js scene once in stable container ref
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const manager = new SceneManager(container, {
      onFootstep: (movement, isJumpEvent) => {
        if (soundEnabledRef.current) {
          playStepSound(movement, isJumpEvent);
        }
      },
      onWebglLost: () => setWebglLost(true),
      onWebglRestored: () => setWebglLost(false),
    });
    managerRef.current = manager;

    return () => {
      stopSpeech();
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  const handleSelectMovement = useCallback((id: MovementId) => {
    setActiveMovement(id);
    setIsPlaying(true);
    managerRef.current?.setMovement(id);
    managerRef.current?.setPlaying(true);
    if (soundEnabledRef.current) playSelectChime();
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      managerRef.current?.setPlaying(next);
      return next;
    });
  }, []);

  const handleChangeSpeed = useCallback((s: number) => {
    setSpeed(s);
    managerRef.current?.setSpeed(s);
  }, []);

  const handleChangeCharacter = useCallback((id: CharacterId) => {
    setCharacter(id);
    managerRef.current?.setCharacter(id);
    if (soundEnabledRef.current) playSelectChime();
  }, []);

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    managerRef.current?.setCameraPreset(preset);
  }, []);

  const handleResetView = useCallback(() => {
    setCameraPreset('sudut');
    managerRef.current?.resetView();
  }, []);

  const handleSpeakCurrent = useCallback(() => {
    if (!soundEnabledRef.current) {
      setSoundEnabled(true);
      soundEnabledRef.current = true;
    }
    speakIndonesian(MOVEMENT_MAP[activeMovement].speechText);
  }, [activeMovement]);

  const handleEnterQuiz = useCallback(() => {
    const q = makeQuizQuestion();
    setMode('kuis');
    setQuiz(q);
    setActiveMovement(q.target);
    setIsPlaying(true);
    setSpeed(1.0);
    setDockCollapsed(false);
    managerRef.current?.setSpeed(1.0);
    managerRef.current?.setPlaying(true);
    managerRef.current?.setMovement(q.target);
    managerRef.current?.setCameraPreset('sudut');
    if (soundEnabledRef.current) {
      playSelectChime();
      speakIndonesian('Gerakan apa yang sedang dilakukan?');
    }
  }, []);

  const handleExitQuiz = useCallback(() => {
    setMode('belajar');
    setQuiz(null);
    stopSpeech();
  }, []);

  const handleAnswerQuiz = useCallback(
    (choice: MovementId) => {
      setQuiz((prev) => {
        if (!prev || prev.answered) return prev;
        const isCorrect = choice === prev.target;
        if (isCorrect) {
          setStars((s) => s + 1);
          managerRef.current?.triggerCelebration();
          if (soundEnabledRef.current) {
            playCorrectFanfare();
            speakIndonesian(`Hebat! Itu gerakan ${MOVEMENT_MAP[prev.target].name}.`);
          }
        } else {
          if (soundEnabledRef.current) {
            playTryAgainSound();
            speakIndonesian(`Belum tepat. Itu gerakan ${MOVEMENT_MAP[prev.target].name}.`);
          }
        }
        return {
          ...prev,
          answered: true,
          selectedOption: choice,
          isCorrect,
        };
      });
    },
    [],
  );

  const handleNextQuestion = useCallback(() => {
    const nextQ = makeQuizQuestion(quiz?.target);
    setQuiz(nextQ);
    setActiveMovement(nextQ.target);
    setIsPlaying(true);
    managerRef.current?.setPlaying(true);
    managerRef.current?.setMovement(nextQ.target);
    if (soundEnabledRef.current) {
      playSelectChime();
      speakIndonesian('Gerakan apa yang sedang dilakukan?');
    }
  }, [quiz?.target]);

  // Keyboard shortcuts (H = hide/show dock, Space = play/pause, 1-6 = switch movement in Learn mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      } else if (mode === 'belajar' && e.key >= '1' && e.key <= '6') {
        const idx = parseInt(e.key, 10) - 1;
        if (MOVEMENTS[idx]) {
          handleSelectMovement(MOVEMENTS[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, handleTogglePlay, handleSelectMovement]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#cfe9ff]">
      {/* Isolated full-bleed WebGL canvas container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Arena 3D Gerak Dasar Lokomotor"
      />

      {/* Graceful WebGL fallback */}
      {webglLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#cfe9ff] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
            <h2
              className="text-lg font-bold text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Tampilan 3D sedang dimuat ulang
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Mohon tunggu sebentar atau muat ulang halaman jika tampilan belum muncul.
            </p>
          </div>
        </div>
      )}

      {/* Top-Left Minimal Title Card */}
      <header className="pointer-events-none fixed top-4 left-4 z-20">
        <div className="rounded-xl border border-slate-200/90 bg-[rgba(255,255,255,0.92)] px-3.5 py-2 shadow-sm">
          <h1
            className="text-base font-bold leading-tight text-slate-900 whitespace-nowrap sm:text-lg"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Gerak Dasar Lokomotor
          </h1>
          <p className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
            PJOK Kelas 1 SD · Seret layar untuk memutar 3D
          </p>
        </div>
      </header>

      {/* Top-Right Compact Stars & Sound Toggle */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <div
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-[rgba(255,255,255,0.92)] px-3 text-sm font-bold text-slate-900 shadow-sm tabular-nums whitespace-nowrap"
          aria-label={`Jumlah bintang: ${stars}`}
        >
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
          <span>{stars}</span>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-[rgba(255,255,255,0.92)] text-slate-700 shadow-sm hover:bg-white cursor-pointer"
          aria-label={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
          title={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 text-sky-600" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        mode={mode}
        onEnterQuiz={handleEnterQuiz}
        onExitQuiz={handleExitQuiz}
        activeMovement={activeMovement}
        onSelectMovement={handleSelectMovement}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        speed={speed}
        onChangeSpeed={handleChangeSpeed}
        character={character}
        onChangeCharacter={handleChangeCharacter}
        cameraPreset={cameraPreset}
        onSelectCamera={handleSelectCamera}
        onResetView={handleResetView}
        onSpeakCurrent={handleSpeakCurrent}
        quiz={quiz}
        onAnswerQuiz={handleAnswerQuiz}
        onNextQuestion={handleNextQuestion}
      />
    </div>
  );
}
