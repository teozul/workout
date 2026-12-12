export interface Exercise {
  id: string;
  name: string;
  focus: string[];
  cue: string;
  safety: string;
  steps: string[];
}

export interface TrackSection {
  id: string;
  label: string;
  toggle: string;
  work?: string;
  rest?: string;
  duration?: number;
  restDuration?: number;
  recoveryBefore?: number;
  rounds?: string;
  exerciseIds: string[];
}

export interface Track {
  id: string;
  name: string;
  settingsKey?: string;
  sections: TrackSection[];
  timing: Record<string, { label: string; values: number[]; defaultValue: number }>;
}

export type Pose = Record<string, number[][]>;

export interface PoseFrame {
  caption: string;
  pose: Pose;
}

export interface Illustration {
  view: string;
  period: number;
  frames: PoseFrame[];
}

export interface ExerciseInterval {
  type: 'exercise';
  move: Exercise;
  section: TrackSection;
  round: number;
  seconds: number;
  start: number;
  end: number;
}

export interface RestInterval {
  type: 'rest';
  upcoming: { move: Exercise; section: TrackSection; round: number; seconds: number; rest: number };
  seconds: number;
  start: number;
  end: number;
}

export type Interval = ExerciseInterval | RestInterval;

export interface WorkoutSettings {
  [key: string]: string | number | boolean | undefined;
}

export interface DemoController {
  setMove(move: Exercise | undefined, upcoming: boolean): void;
  setPlayback(playing: boolean): void;
  reset(): void;
}
