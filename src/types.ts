export type MovementId =
  | 'berjalan'
  | 'berlari'
  | 'melompat'
  | 'meloncat'
  | 'berjinjit'
  | 'merangkak';

export type CharacterId = 'budi' | 'siti';

export type CameraPreset = 'samping' | 'depan' | 'sudut' | 'atas';

export type AppMode = 'belajar' | 'kuis';

export interface MovementMeta {
  id: MovementId;
  name: string;
  shortDesc: string;
  tip: string;
  speechText: string;
  accentHex: string;
  badgeText: string;
  stepsPerCycle: number;
  baseTravelSpeed: number;
  propLabel: string;
}

export interface QuizQuestion {
  target: MovementId;
  options: MovementId[];
  answered: boolean;
  selectedOption: MovementId | null;
  isCorrect: boolean | null;
}

export interface SceneCallbacks {
  onFootstep?: (movement: MovementId, isJumpEvent: boolean) => void;
  onWebglLost?: () => void;
  onWebglRestored?: () => void;
}
