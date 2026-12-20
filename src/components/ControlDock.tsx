import {
  Camera,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { MOVEMENT_MAP, MOVEMENTS, SPEED_OPTIONS } from '../data/movements';
import type {
  AppMode,
  CameraPreset,
  CharacterId,
  MovementId,
  QuizQuestion,
} from '../types';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mode: AppMode;
  onEnterQuiz: () => void;
  onExitQuiz: () => void;
  activeMovement: MovementId;
  onSelectMovement: (id: MovementId) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: number;
  onChangeSpeed: (s: number) => void;
  character: CharacterId;
  onChangeCharacter: (id: CharacterId) => void;
  cameraPreset: CameraPreset;
  onSelectCamera: (p: CameraPreset) => void;
  onResetView: () => void;
  onSpeakCurrent: () => void;
  quiz: QuizQuestion | null;
  onAnswerQuiz: (choice: MovementId) => void;
  onNextQuestion: () => void;
}

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'sudut', label: 'Sudut' },
  { id: 'samping', label: 'Samping' },
  { id: 'depan', label: 'Depan' },
  { id: 'atas', label: 'Atas' },
];

export function ControlDock({
  collapsed,
  onToggleCollapse,
  mode,
  onEnterQuiz,
  onExitQuiz,
  activeMovement,
  onSelectMovement,
  isPlaying,
  onTogglePlay,
  speed,
  onChangeSpeed,
  character,
  onChangeCharacter,
  cameraPreset,
  onSelectCamera,
  onResetView,
  onSpeakCurrent,
  quiz,
  onAnswerQuiz,
  onNextQuestion,
}: ControlDockProps) {
  const currentMeta = MOVEMENT_MAP[activeMovement];

  return (
    <div
      className="fixed bottom-4 left-1/2 z-20 w-[min(920px,94vw)] -translate-x-1/2 pointer-events-none"
      aria-label="Panel kontrol gerakan"
    >
      <div
        className={`dock-panel flex flex-col items-center ${
          collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        {/* Attached Collapse / Expand Handle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-200 bg-[rgba(255,255,255,0.95)] px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          aria-expanded={!collapsed}
          title="Pintasan: tombol H"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan Kontrol</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sembunyikan</span>
            </>
          )}
        </button>

        {/* Main Dock Body (no backdrop-filter over WebGL) */}
        <div className="pointer-events-auto w-full rounded-2xl border border-slate-200/95 bg-[rgba(255,255,255,0.95)] p-3 shadow-[0_10px_28px_rgba(15,23,42,0.14)]">
          {mode === 'belajar' ? (
            <div className="flex flex-col gap-2.5">
              {/* Row 1: 6 Locomotor Movement Tabs */}
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {MOVEMENTS.map((m) => {
                  const isActive = m.id === activeMovement;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMovement(m.id)}
                      className={`inline-flex min-h-[38px] items-center justify-center rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:text-[13px] ${
                        isActive
                          ? 'text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                      }`}
                      style={isActive ? { backgroundColor: m.accentHex } : undefined}
                      aria-pressed={isActive}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Short Grade 1 Explanation + Read Aloud */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-slate-900">
                    {currentMeta.name}:{' '}
                    <span className="font-normal text-slate-600">{currentMeta.shortDesc}</span>
                  </p>
                  <p className="hidden truncate text-xs text-slate-500 sm:block">
                    Tips: {currentMeta.tip}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSpeakCurrent}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="Bacakan penjelasan"
                >
                  <Volume2 className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Bacakan</span>
                </button>
              </div>

              {/* Row 3: Playback, Speed, Character, Camera, Quiz CTA */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Jeda</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mulai</span>
                      </>
                    )}
                  </button>

                  {/* Speed Segmented Control */}
                  <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                    {SPEED_OPTIONS.map((opt) => {
                      const active = Math.abs(speed - opt.value) < 0.01;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onChangeSpeed(opt.value)}
                          className={`rounded-md px-2 py-1 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Character Switch */}
                  <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                    {(['budi', 'siti'] as CharacterId[]).map((cid) => {
                      const active = character === cid;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onChangeCharacter(cid)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cid === 'budi' ? 'Budi' : 'Siti'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Camera View Buttons */}
                  <div className="hidden items-center gap-1 rounded-lg bg-slate-100 p-0.5 md:flex">
                    <Camera className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    {CAMERA_PRESETS.map((cp) => {
                      const active = cameraPreset === cp.id;
                      return (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => onSelectCamera(cp.id)}
                          className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cp.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={onResetView}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 shrink-0 cursor-pointer"
                    aria-label="Atur ulang kamera"
                    title="Atur ulang kamera"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onEnterQuiz}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-white hover:bg-amber-600 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kuis</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Quiz Mode Dock */
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2
                    className="text-sm font-bold text-slate-900"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Kuis Tebak Gerak Lokomotor
                  </h2>
                  <p className="text-xs text-slate-600">
                    {quiz?.answered
                      ? quiz.isCorrect
                        ? `Benar! Gerakan itu adalah ${MOVEMENT_MAP[quiz.target].name}.`
                        : `Belum tepat. Yang benar adalah ${MOVEMENT_MAP[quiz.target].name}.`
                      : 'Perhatikan gerakan di lapangan, lalu pilih jawaban yang benar.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onExitQuiz}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Kembali Belajar
                </button>
              </div>

              {quiz && (
                <div className="grid grid-cols-3 gap-2">
                  {quiz.options.map((optId) => {
                    const optMeta = MOVEMENT_MAP[optId];
                    const isPicked = quiz.selectedOption === optId;
                    const isRightAnswer = optId === quiz.target;

                    let btnStyle = 'bg-slate-100 text-slate-800 hover:bg-slate-200';
                    if (quiz.answered) {
                      if (isRightAnswer) {
                        btnStyle = 'bg-emerald-600 text-white';
                      } else if (isPicked && !quiz.isCorrect) {
                        btnStyle = 'bg-rose-600 text-white';
                      } else {
                        btnStyle = 'bg-slate-100 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={optId}
                        type="button"
                        disabled={quiz.answered}
                        onClick={() => onAnswerQuiz(optId)}
                        className={`min-h-[42px] rounded-xl px-3 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${btnStyle}`}
                      >
                        {optMeta.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {quiz?.answered && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onNextQuestion}
                    className="rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Soal Berikutnya
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
