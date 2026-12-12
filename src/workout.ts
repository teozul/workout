import { exercises } from './exercises.ts';
import type { Exercise, Interval, Track, WorkoutSettings } from './types.ts';

const exercisesById = new Map<string, Exercise>(exercises.map((move) => [move.id, move]));

export function exerciseCount(track: Track): number {
  return new Set(track.sections.flatMap((section) => section.exerciseIds)).size;
}

export function normalizeSettings(track: Track, saved: unknown): WorkoutSettings {
  const savedSettings = typeof saved === 'object' && saved !== null
    ? saved as Record<string, unknown>
    : {};
  const settings: WorkoutSettings = {};
  for (const { toggle } of track.sections) settings[toggle] = savedSettings[toggle] !== false;
  for (const [key, { values, defaultValue }] of Object.entries(track.timing)) {
    const candidate = savedSettings[key];
    const isNumeric = typeof candidate === 'number' || typeof candidate === 'string';
    settings[key] = isNumeric && candidate !== '' && values.includes(Number(candidate))
      ? Number(candidate)
      : defaultValue;
  }
  return settings;
}

export function buildTimeline(track: Track, settings: WorkoutSettings): Interval[] {
  const activities = [];
  for (const section of track.sections) {
    if (!settings[section.toggle]) continue;
    const rounds = Number(section.rounds ? settings[section.rounds] ?? 1 : 1);
    const seconds = Number(section.work ? settings[section.work] ?? section.duration ?? 0 : section.duration ?? 0);
    const rest = Number(section.rest ? settings[section.rest] ?? section.restDuration ?? 0 : section.restDuration ?? 0);
    for (let round = 1; round <= rounds; round++) {
      for (const id of section.exerciseIds) {
        const move = exercisesById.get(id);
        if (move) activities.push({ move, section, round, seconds, rest });
      }
    }
  }
  let elapsed = 0;
  const timeline: Interval[] = [];
  for (const [index, activity] of activities.entries()) {
    const { move, section, round, seconds, rest } = activity;
    timeline.push({ type: 'exercise', move, section, round, seconds, start: elapsed, end: elapsed + seconds });
    elapsed += seconds;
    const upcoming = activities[index + 1];
    if (!upcoming) break;
    const recovery = upcoming.section !== section ? upcoming.section.recoveryBefore ?? rest : rest;
    if (recovery > 0) {
      timeline.push({ type: 'rest', upcoming, seconds: recovery, start: elapsed, end: elapsed + recovery });
      elapsed += recovery;
    }
  }
  return timeline;
}

export function totalTime(timeline: Interval[]): number {
  return timeline[timeline.length - 1]?.end ?? 0;
}

export function intervalAt(timeline: Interval[], elapsed: number): number {
  const index = timeline.findIndex((interval) => elapsed < interval.end);
  return index === -1 ? timeline.length : index;
}

export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
