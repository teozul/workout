(() => {
  'use strict';

  const {
    createDemo, tracks, buildTimeline, exerciseCount, formatTime, intervalAt, normalizeSettings, totalTime,
  } = globalThis.WorkoutCoach;

  const get = id => document.getElementById(id);
  const daysKey = 'motion16_days';
  const trackerLength = 64;

  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // The current session still works when storage is unavailable.
    }
  }

  const demo = createDemo();
  let track;
  let settingsKey;
  let settings;
  let timeline = [];
  let intervalButtons = new Map();
  let elapsed = 0;
  let startedAt = null;
  let currentIndex = -1;
  let soundEnabled = false;
  let audioContext;

  function playTone(rest) {
    if (!soundEnabled) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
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
      // Audio is optional on devices that prevent it.
    }
  }

  function nowElapsed() {
    const sinceStart = startedAt === null ? 0 : (performance.now() - startedAt) / 1000;
    return Math.min(totalTime(timeline), elapsed + sinceStart);
  }

  function seek(index) {
    elapsed = timeline[index]?.start ?? 0;
    if (startedAt !== null) startedAt = performance.now();
    render(false);
  }

  function navigate(offset) {
    const index = intervalAt(timeline, nowElapsed());
    seek(Math.max(0, Math.min(timeline.length - 1, index + offset)));
  }

  function renderPlan() {
    const plan = get('plan');
    plan.replaceChildren();
    intervalButtons = new Map();
    let group;
    let previousSection;
    let movementSeconds = 0;
    let recoverySeconds = 0;
    timeline.forEach((interval, index) => {
      if (interval.type === 'rest') {
        recoverySeconds += interval.seconds;
        return;
      }
      const { move, section, round, seconds } = interval;
      movementSeconds += seconds;
      if (section !== previousSection) {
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

  function renderInterval(index) {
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

  function scrollPlanTo(index) {
    const button = intervalButtons.get(index);
    if (!button) return;
    const plan = get('plan');
    const planBounds = plan.getBoundingClientRect();
    const buttonBounds = button.getBoundingClientRect();
    if (buttonBounds.top < planBounds.top) plan.scrollTop -= planBounds.top - buttonBounds.top;
    else if (buttonBounds.bottom > planBounds.bottom) plan.scrollTop += buttonBounds.bottom - planBounds.bottom;
  }

  function render(signal = true) {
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
      if (signal && running) playTone(interval.type === 'rest');
    }
    if (animate) demo.setPlayback(true);

    const phase = complete ? 'Complete' : !interval ? 'Choose sections' :
      !running ? (time > 0 ? 'Paused' : 'Ready') :
        interval.type === 'rest' ? 'Recovery' : interval.section.label;
    if (get('phase').textContent !== phase) get('phase').textContent = phase;
    get('countdown').textContent = formatTime(interval ? interval.end - time : 0);
    get('remaining').textContent = formatTime(total - time) + ' overall';
    get('progress').value = total ? time / total : 0;
    get('start').textContent = complete ? 'Start again' : running ? 'Pause' : time > 0 ? 'Resume' : 'Start workout';
    get('start').disabled = total === 0;
    get('previous').disabled = !total || index === 0;
    get('next').disabled = !total || index >= timeline.length - 1;
  }

  function reset() {
    elapsed = 0;
    startedAt = null;
    currentIndex = -1;
    timeline = buildTimeline(track, settings);
    renderPlan();
    render(false);
    demo.reset();
  }

  function toggleWorkout() {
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

  function createSettingsFields() {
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

  function showSettings() {
    for (const [key, value] of Object.entries(settings)) {
      const field = get('settings-form').elements.namedItem(key);
      if (field.type === 'checkbox') field.checked = value;
      else field.value = String(value);
    }
  }

  function changeSettings(next) {
    settings = normalizeSettings(track, next);
    save(settingsKey, settings);
    showSettings();
    reset();
  }

  function selectTrack(nextTrack) {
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

  const savedDays = load(daysKey);
  const days = new Set(Array.isArray(savedDays)
    ? savedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= trackerLength)
    : []);
  const dayButtons = [];

  function updateDays() {
    for (const [index, button] of dayButtons.entries()) {
      button.setAttribute('aria-pressed', String(days.has(index + 1)));
    }
    get('day-count').textContent = days.size + ' / ' + trackerLength;
    get('mark-day').disabled = days.size === trackerLength;
    get('clear-days').disabled = days.size === 0;
  }

  function saveDays() {
    save(daysKey, [...days]);
    updateDays();
  }

  for (let day = 1; day <= trackerLength; day++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(day);
    button.setAttribute('aria-label', 'Day ' + day);
    button.addEventListener('click', () => {
      if (days.has(day)) days.delete(day);
      else days.add(day);
      saveDays();
    });
    get('days').append(button);
    dayButtons.push(button);
  }

  get('mark-day').addEventListener('click', () => {
    const index = dayButtons.findIndex((_, dayIndex) => !days.has(dayIndex + 1));
    if (index < 0) return;
    days.add(index + 1);
    saveDays();
  });

  get('clear-days').addEventListener('click', () => {
    if (!window.confirm('Clear all tracker days?')) return;
    days.clear();
    saveDays();
  });

  get('sound').addEventListener('click', event => {
    soundEnabled = !soundEnabled;
    event.currentTarget.textContent = soundEnabled ? 'Sound on' : 'Sound off';
    event.currentTarget.setAttribute('aria-pressed', String(soundEnabled));
    if (soundEnabled) playTone(false);
  });

  get('start').addEventListener('click', toggleWorkout);
  get('previous').addEventListener('click', () => navigate(-1));
  get('next').addEventListener('click', () => navigate(1));
  get('restart').addEventListener('click', reset);
  get('defaults').addEventListener('click', () => changeSettings());
  get('settings-form').addEventListener('change', event => {
    const field = event.target;
    changeSettings({ ...settings, [field.name]: field.type === 'checkbox' ? field.checked : field.value });
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.target.closest('button, input, select, summary, a, dialog')) return;
    const actions = { Space: 'start', ArrowLeft: 'previous', ArrowRight: 'next' };
    if (!actions[event.code]) return;
    event.preventDefault();
    get(actions[event.code]).click();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && startedAt !== null) render();
  });

  const trackSelect = get('track-select');
  for (const entry of tracks) trackSelect.add(new Option(entry.name, entry.id));
  trackSelect.addEventListener('change', () => selectTrack(tracks.find(entry => entry.id === trackSelect.value)));
  get('track-picker').hidden = tracks.length < 2;
  selectTrack(tracks[0]);
  get('track-header').hidden = false;
  updateDays();
  setInterval(() => {
    if (startedAt !== null) render();
  }, 150);
})();
