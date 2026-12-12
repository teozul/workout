(() => {
  'use strict';

  const coach = globalThis.WorkoutCoach;
  const exercisesById = new Map(coach.exercises.map(move => [move.id, move]));

  function exerciseCount(track) {
    return new Set(track.sections.flatMap(section => section.exerciseIds)).size;
  }

  function normalizeSettings(track, saved) {
    const settings = {};
    for (const { toggle } of track.sections) {
      settings[toggle] = saved?.[toggle] !== false;
    }
    for (const [key, { values, defaultValue }] of Object.entries(track.timing)) {
      const candidate = saved?.[key];
      const isNumeric = typeof candidate === 'number' || typeof candidate === 'string';
      settings[key] = isNumeric && candidate !== '' && values.includes(Number(candidate))
        ? Number(candidate)
        : defaultValue;
    }
    return settings;
  }

  function buildTimeline(track, settings) {
    const activities = [];
    for (const section of track.sections) {
      if (!settings[section.toggle]) continue;
      const rounds = settings[section.rounds] ?? 1;
      const seconds = settings[section.work] ?? section.duration;
      const rest = settings[section.rest] ?? section.restDuration ?? 0;
      for (let round = 1; round <= rounds; round++) {
        for (const id of section.exerciseIds) {
          activities.push({ move: exercisesById.get(id), section, round, seconds, rest });
        }
      }
    }
    let elapsed = 0;
    const timeline = [];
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

  function totalTime(timeline) {
    return timeline[timeline.length - 1]?.end ?? 0;
  }

  function intervalAt(timeline, elapsed) {
    const index = timeline.findIndex(interval => elapsed < interval.end);
    return index === -1 ? timeline.length : index;
  }

  function formatTime(seconds) {
    const whole = Math.max(0, Math.ceil(seconds));
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  Object.assign(coach, { exerciseCount, normalizeSettings, buildTimeline, totalTime, intervalAt, formatTime });
})();
