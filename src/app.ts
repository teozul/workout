import { createDemo } from './demo.ts';
import { tracks } from './tracks.ts';
import { buildTimeline, exerciseCount, formatTime, intervalAt, normalizeSettings, totalTime } from './workout.ts';
import { load, save } from './persistence.ts';
import { mountTracker } from './tracker.ts';
import type { DemoController, Interval, Track, WorkoutSettings } from './types.ts';

const get = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export function mountWorkoutApp(trackList: readonly Track[] = tracks): void {
  const demo: DemoController = createDemo();
  let track: Track;
  let settingsKey = '';
  let settings: WorkoutSettings = {};
  let timeline: Interval[] = [];
  let intervalButtons = new Map<number, HTMLButtonElement>();
  let elapsed = 0;
  let startedAt: number | null = null;
  let currentIndex = -1;
  let soundEnabled = false;
  let audioContext: AudioContext | undefined;

  function playTone(rest: boolean): void {
    if (!soundEnabled) return;
    const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    try {
      audioContext ??= new Audio();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      const note = audioContext.createOscillator();
      const volume = audioContext.createGain();
      const now = audioContext.currentTime;
      note.frequency.value = rest ? 440 : 660;
      volume.gain.setValueAtTime(0.18, now);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      note.connect(volume).connect(audioContext.destination);
      note.start(now);
      note.stop(now + 0.18);
    } catch {
    }
  }

  function nowElapsed(): number {
    const sinceStart = startedAt === null ? 0 : (performance.now() - startedAt) / 1000;
    return Math.min(totalTime(timeline), elapsed + sinceStart);
  }

  function seek(index: number): void {
    elapsed = timeline[index]?.start ?? 0;
    if (startedAt !== null) startedAt = performance.now();
    render(false);
  }

  function navigate(offset: number): void {
    const index = intervalAt(timeline, nowElapsed());
    seek(Math.max(0, Math.min(timeline.length - 1, index + offset)));
  }

  function renderPlan(): void {
    const plan = get('plan');
    plan.replaceChildren();
    intervalButtons = new Map();
    let group: HTMLElement | undefined;
    let previousSection: typeof track.sections[number] | undefined;
    let movementSeconds = 0;
    let recoverySeconds = 0;
    timeline.forEach((interval, index) => {
      if (interval.type === 'rest') {
        recoverySeconds += interval.seconds;
        return;
      }
      const { move, section, round, seconds } = interval;
      movementSeconds += seconds;
      if (!group || section !== previousSection) {
        previousSection = section;
        group = document.createElement('section');
        group.className = 'plan-group';
        const heading = document.createElement('h3');
        heading.textContent = section.label;
        group.append(heading);
        plan.append(group);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'plan-step';
      const description = document.createElement('span');
      const name = document.createElement('span');
      const focus = document.createElement('span');
      const time = document.createElement('span');
      name.textContent = move.name;
      focus.className = 'plan-focus muted';
      focus.textContent = move.focus.join(' · ');
      time.className = 'plan-duration';
      time.textContent = (section.rounds ? 'R' + round + ' · ' : '') + formatTime(seconds);
      description.append(name, focus);
      button.append(description, time);
      button.addEventListener('click', () => seek(index));
      group.append(button);
      intervalButtons.set(index, button);
    });
    const summary = get('plan-summary');
    summary.hidden = !timeline.length;
    summary.textContent = formatTime(movementSeconds) + ' movement · ' +
      formatTime(recoverySeconds) + ' recovery';
  }

  function renderInterval(index: number): void {
    intervalButtons.get(currentIndex)?.removeAttribute('aria-current');
    intervalButtons.get(index)?.setAttribute('aria-current', 'step');
    currentIndex = index;
    const interval = timeline[index];
    const upcoming = interval && timeline.slice(index + 1).find(step => step.type === 'exercise');
    const resting = interval?.type === 'rest';
    const move = resting ? interval.upcoming.move : interval?.move;
    const planIndex = resting ? index + 1 : interval?.type === 'exercise' ? index : -1;
    if (planIndex >= 0) scrollPlanTo(planIndex);
    get('title').textContent = resting ? 'Rest and reset' : move?.name ??
      (timeline.length ? 'Well done! You completed the full track.' : 'Choose a workout section');
    const focus = get('exercise-focus');
    focus.hidden = !move;
    focus.textContent = focus.hidden ? '' : 'Focus: ' + move.focus.join(' · ');
    get('position').textContent = interval ? (index + 1) + ' of ' + timeline.length + ' intervals' : '';
    get('cue').textContent = resting ? 'Breathe and get ready for ' + move.name + '.' : move?.cue ?? '';
    get('cue').hidden = !interval;
    get('up-next').textContent = upcoming ? 'Up next · ' + upcoming.move.name + ' · ' + formatTime(upcoming.seconds) :
      (interval ? 'Final interval' : '');
    get('up-next').hidden = !get('up-next').textContent;
    get('guidance').hidden = !move;
    if (move) {
      get('steps').replaceChildren(...move.steps.map(step => {
        const item = document.createElement('li');
        item.textContent = step;
        return item;
      }));
      get('form').textContent = move.safety;
    }
    demo.setMove(move, resting);
  }

  function scrollPlanTo(index: number): void {
    const button = intervalButtons.get(index);
    if (!button) return;
    const plan = get('plan');
    const planBounds = plan.getBoundingClientRect();
    const buttonBounds = button.getBoundingClientRect();
    if (buttonBounds.top < planBounds.top) plan.scrollTop -= planBounds.top - buttonBounds.top;
    else if (buttonBounds.bottom > planBounds.bottom) plan.scrollTop += buttonBounds.bottom - planBounds.bottom;
  }

  function render(signal = true): void {
    const total = totalTime(timeline);
    const time = nowElapsed();
    const index = intervalAt(timeline, time);
    const interval = timeline[index];
    const complete = total > 0 && index === timeline.length;
    if (complete) {
      elapsed = total;
      startedAt = null;
    }

    const running = startedAt !== null;
    const animate = running && interval?.type === 'exercise';
    if (!animate) demo.setPlayback(false);
    if (index !== currentIndex) {
      renderInterval(index);
      if (signal && running) playTone(interval?.type === 'rest');
    }
    if (animate) demo.setPlayback(true);

    const phase = complete ? 'Complete' : !interval ? 'Choose sections' :
      !running ? (time > 0 ? 'Paused' : 'Ready') :
        interval.type === 'rest' ? 'Recovery' : interval.section.label;
    if (get('phase').textContent !== phase) get('phase').textContent = phase;
    get('countdown').textContent = formatTime(interval ? interval.end - time : 0);
    get('remaining').textContent = formatTime(total - time) + ' overall';
    get<HTMLProgressElement>('progress').value = total ? time / total : 0;
    get('start').textContent = complete ? 'Start again' : running ? 'Pause' : time > 0 ? 'Resume' : 'Start workout';
    get<HTMLButtonElement>('start').disabled = total === 0;
    get<HTMLButtonElement>('previous').disabled = !total || index === 0;
    get<HTMLButtonElement>('next').disabled = !total || index >= timeline.length - 1;
  }

  function reset(): void {
    elapsed = 0;
    startedAt = null;
    currentIndex = -1;
    timeline = buildTimeline(track, settings);
    renderPlan();
    render(false);
    demo.reset();
  }

  function toggleWorkout(): void {
    if (!timeline.length) return;
    if (startedAt === null) {
      if (elapsed >= totalTime(timeline)) elapsed = 0;
      startedAt = performance.now();
      if (elapsed === 0) playTone(false);
    } else {
      elapsed = nowElapsed();
      startedAt = null;
    }
    render(false);
  }

  function createSettingsFields(): void {
    const sectionFields = get('section-settings');
    const timingFields = get('timing-settings');
    sectionFields.replaceChildren();
    timingFields.replaceChildren();
    for (const { key, label } of [
      ...track.sections.map(section => ({ key: section.toggle, label: section.label })),
    ]) {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = key;
      const field = document.createElement('label');
      field.append(input, label);
      sectionFields.append(field);
    }
    for (const [key, { label, values }] of Object.entries(track.timing)) {
      const input = document.createElement('select');
      input.name = key;
      for (const value of values) input.add(new Option(String(value), String(value)));
      const field = document.createElement('label');
      field.append(label, input);
      timingFields.append(field);
    }
  }

  function showSettings(): void {
    for (const [key, value] of Object.entries(settings)) {
      const field = get<HTMLFormElement>('settings-form').elements.namedItem(key) as HTMLInputElement | HTMLSelectElement;
      if (field.type === 'checkbox') field.checked = Boolean(value);
      else field.value = String(value);
    }
  }

  function changeSettings(next?: WorkoutSettings): void {
    settings = normalizeSettings(track, next);
    save(settingsKey, settings);
    showSettings();
    reset();
  }

  function selectTrack(nextTrack: Track): void {
    track = nextTrack;
    settingsKey = track.settingsKey ?? 'workout_settings:' + track.id;
    settings = normalizeSettings(track, load(settingsKey));
    get('track-name').textContent = track.name;
    const count = exerciseCount(track);
    get('track-count').textContent = count + (count === 1 ? ' exercise' : ' exercises');
    createSettingsFields();
    showSettings();
    reset();
  }

  mountTracker(get);

  const sound = get<HTMLButtonElement>('sound');
  sound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    sound.textContent = soundEnabled ? 'Sound on' : 'Sound off';
    sound.setAttribute('aria-pressed', String(soundEnabled));
    if (soundEnabled) playTone(false);
  });

  get('start').addEventListener('click', toggleWorkout);
  get('previous').addEventListener('click', () => navigate(-1));
  get('next').addEventListener('click', () => navigate(1));
  get('restart').addEventListener('click', reset);
  get('defaults').addEventListener('click', () => changeSettings());
  get<HTMLFormElement>('settings-form').addEventListener('change', event => {
    const field = event.target as HTMLInputElement | HTMLSelectElement;
    changeSettings({ ...settings, [field.name]: field.type === 'checkbox' ? field.checked : field.value });
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('button, input, select, summary, a, dialog'))) return;
    const actions: Record<string, string> = { Space: 'start', ArrowLeft: 'previous', ArrowRight: 'next' };
    if (!actions[event.code]) return;
    event.preventDefault();
    get(actions[event.code]).click();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && startedAt !== null) render();
  });

  const trackSelect = get<HTMLSelectElement>('track-select');
  for (const entry of trackList) trackSelect.add(new Option(entry.name, entry.id));
  trackSelect.addEventListener('change', () => {
    const selected = trackList.find(entry => entry.id === trackSelect.value);
    if (selected) selectTrack(selected);
  });
  get('track-picker').hidden = trackList.length < 2;
  selectTrack(trackList[0]);
  get('track-header').hidden = false;
  window.setInterval(() => {
    if (startedAt !== null) render();
  }, 150);
}
