import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { mountWorkoutApp } from '../src/app.ts';
import { tracks } from '../src/tracks.ts';

const page = new URL('../index.html', import.meta.url);
const html = await readFile(page, 'utf8');

class Element extends EventTarget {
  attributes = new Map();
  children = [];
  hidden = false;
  open = false;
  disabled = false;
  scrollTop = 0;

  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  add(option) { this.append(option); }
  setAttribute(key, value) { this.attributes.set(key, value); }
  getAttribute(key) { return this.attributes.get(key); }
  hasAttribute(key) { return this.attributes.has(key); }
  removeAttribute(key) { this.attributes.delete(key); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  getBoundingClientRect() { return this.bounds ?? { top: 0, bottom: 100 }; }
  closest() { return null; }
  getContext() {
    this.width = 720;
    this.height = 528;
    return new Proxy({ canvas: this }, {
      get: (target, key) => target[key] ?? (() => {}),
    });
  }
  click() {
    if (!this.disabled) this.dispatchEvent(new Event('click'));
  }
}

function boot({ storage = new Map(), reduceMotion = false, allowStorage = true, additionalTrack } = {}) {
  const elements = new Map(Array.from(html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g), ([tag, id]) => {
    const element = new Element();
    element.hidden = /\bhidden\b/.test(tag);
    element.disabled = /\bdisabled\b/.test(tag);
    return [id, element];
  }));
  const get = id => elements.get(id);
  const form = get('settings-form');
  const field = name => ['section-settings', 'timing-settings'].flatMap(id => get(id).children)
    .flatMap(label => label.children).find(input => input.name === name);
  form.elements = { namedItem: field };
  let formChangeHandler;
  const addFormListener = form.addEventListener.bind(form);
  form.addEventListener = (type, listener, options) => {
    if (type === 'change') formChangeHandler = listener;
    else addFormListener(type, listener, options);
  };
  const document = Object.assign(new EventTarget(), {
    createElement: () => new Element(),
    getElementById: get,
  });
  let time = 0;
  let tick;
  let nextFrame = 0;
  const animationFrames = new Map();
  const tones = [];
  class AudioContext {
    createOscillator() {
      return {
        frequency: {},
        connect: node => node,
        start() { tones.push(this.frequency.value); },
        stop() {},
      };
    }

    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      };
    }
  }
  const windowStub = {
    AudioContext,
    matchMedia: () => ({ matches: reduceMotion, addEventListener() {} }),
    confirm: () => true,
    setInterval(callback) { tick = callback; },
  };
  Object.assign(globalThis, {
    document,
    window: windowStub,
    localStorage: {
      getItem(key) {
        if (!allowStorage) throw new Error('Storage unavailable');
        return storage.get(key);
      },
      setItem(key, value) {
        if (!allowStorage) throw new Error('Storage unavailable');
        storage.set(key, value);
      },
    },
    Option: class {
      constructor(text, value) { Object.assign(this, { text, value }); }
    },
    requestAnimationFrame(callback) {
      const id = ++nextFrame;
      animationFrames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) { animationFrames.delete(id); },
  });
  Object.defineProperty(globalThis, 'Element', { value: Element, configurable: true });
  Object.defineProperty(globalThis, 'performance', { value: { now: () => time }, configurable: true });
  mountWorkoutApp(additionalTrack ? [...tracks, additionalTrack] : tracks);
  return {
    get,
    tones,
    tick(seconds) {
      time += seconds * 1000;
      tick();
      for (const [id, callback] of [...animationFrames]) {
        animationFrames.delete(id);
        callback(time);
      }
    },
    pendingFrames: () => animationFrames.size,
    change(name, value) {
      const input = field(name);
      if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
      formChangeHandler({ target: input });
    },
    planButtons: () => get('plan').children.flatMap(group => group.children.slice(1)),
  };
}

test('the player starts, pauses, navigates, recovers, finishes and restarts', () => {
  const { get, tick, planButtons } = boot();
  assert.equal(get('track-name').textContent, 'Full-body circuit');
  assert.equal(get('track-count').textContent, '20 exercises');
  assert.equal(get('track-picker').hidden, true);
  assert.equal(get('exercise-focus').textContent, 'Focus: Calves · Ankles');
  assert.equal(planButtons()[0].children[0].children[1].textContent, 'Calves · Ankles');
  assert.equal(get('countdown').textContent, '1:00');
  assert.equal(get('plan-summary').textContent, '20:00 movement · 4:45 recovery');
  assert.equal(planButtons().length, 20);
  assert.ok(planButtons().every(button => button.children[1].textContent === '1:00'));
  assert.equal(get('start').disabled, false);
  get('start').click();
  tick(11);
  assert.equal(get('countdown').textContent, '0:49');
  get('start').click();
  tick(10);
  assert.equal(get('countdown').textContent, '0:49');
  assert.equal(get('phase').textContent, 'Paused');
  get('next').click();
  assert.equal(get('title').textContent, 'Rest and reset');
  get('next').click();
  assert.equal(get('title').textContent, 'Body waves');
  get('previous').click();
  assert.equal(get('title').textContent, 'Rest and reset');
  get('previous').click();
  assert.equal(get('title').textContent, 'Lymphatic hops');

  planButtons()[8].click();
  assert.equal(get('title').textContent, 'Wall sit');
  assert.equal(get('countdown').textContent, '1:00');
  get('frame-next').click();
  get('frame-next').click();
  assert.match(get('frame-caption').textContent, /hands overhead/);

  planButtons()[9].click();
  assert.equal(get('title').textContent, 'Flutter kicks');
  get('start').click();
  tick(60);
  assert.equal(get('phase').textContent, 'Recovery');
  assert.equal(get('exercise-focus').hidden, false);
  assert.equal(get('exercise-focus').textContent, 'Focus: Core stability · Hip flexors');
  assert.equal(get('countdown').textContent, '0:15');
  assert.match(get('cue').textContent, /Single-leg drops/);
  tick(15);
  assert.equal(get('title').textContent, 'Single-leg drops');

  planButtons()[13].click();
  assert.equal(get('title').textContent, 'Forearm reverse plank');
  assert.equal(get('countdown').textContent, '1:00');
  assert.match(get('frame-caption').textContent, /setup.*heels planted/i);
  planButtons()[14].click();
  assert.equal(get('title').textContent, 'Tai chi base pose');
  assert.match(get('frame-caption').textContent, /knees softly bent.*arms raised and rounded/);

  planButtons().at(-1).click();
  tick(60);
  assert.equal(get('title').textContent, 'Well done! You completed the full track.');
  assert.equal(get('progress').value, 1);
  get('start').click();
  assert.equal(get('title').textContent, 'Lymphatic hops');
  assert.equal(get('start').textContent, 'Pause');
  get('restart').click();
  assert.equal(get('start').textContent, 'Start workout');
});

test('another track can reuse an exercise and keep its own settings', () => {
  const additionalTrack = {
    id: 'balance',
    name: 'Balance',
    sections: [{ id: 'balance', label: 'Balance', toggle: 'includeBalance', exerciseIds: ['reach'], duration: 30 }],
    timing: {},
  };
  const storage = new Map();
  const { get, change } = boot({ additionalTrack, storage });
  assert.equal(get('track-picker').hidden, false);
  get('start').click();

  const picker = get('track-select');
  picker.value = 'balance';
  picker.dispatchEvent(new Event('change'));
  assert.equal(get('track-name').textContent, 'Balance');
  assert.equal(get('track-count').textContent, '1 exercise');
  assert.equal(get('title').textContent, 'Single-leg reach');
  assert.equal(get('countdown').textContent, '0:30');
  assert.equal(get('start').textContent, 'Start workout');
  change('includeBalance', false);
  assert.equal(get('start').disabled, true);
  assert.equal(JSON.parse(storage.get('workout_settings:balance')).includeBalance, false);

  picker.value = 'full-body-circuit';
  picker.dispatchEvent(new Event('change'));
  assert.equal(get('start').disabled, false);
  assert.equal(get('track-count').textContent, '20 exercises');
});

test('settings, empty workouts and tracker changes survive an app reload', () => {
  const storage = new Map([
    ['motion16_days', '[2,2,80]'],
    ['motion16_settings', '{"origWork":20,"coreWork":20}'],
  ]);
  const player = boot({ storage });
  assert.equal(player.get('countdown').textContent, '0:20');
  assert.equal(player.get('day-count').textContent, '1 / 64');
  player.get('mark-day').click();
  assert.equal(player.get('day-count').textContent, '2 / 64');
  for (const name of ['includeOriginal', 'includeCore', 'includeSki', 'includeCooldown']) {
    player.change(name, false);
  }
  assert.equal(player.get('start').disabled, true);
  assert.equal(player.get('plan-summary').hidden, true);

  const reloaded = boot({ storage });
  assert.equal(reloaded.get('start').disabled, true);
  assert.equal(reloaded.get('day-count').textContent, '2 / 64');
  reloaded.get('days').children[0].click();
  assert.equal(reloaded.get('day-count').textContent, '1 / 64');
  reloaded.get('clear-days').click();
  assert.deepEqual(JSON.parse(storage.get('motion16_days')), []);
  reloaded.get('defaults').click();
  assert.equal(reloaded.get('start').disabled, false);
  assert.equal(reloaded.get('countdown').textContent, '1:00');
  assert.equal(reloaded.get('remaining').textContent, '24:45 overall');

  const restricted = boot({ allowStorage: false });
  restricted.get('mark-day').click();
  assert.equal(restricted.get('day-count').textContent, '1 / 64');
  assert.equal(restricted.get('start').disabled, false);
});

test('original demos share frames and honor reduced motion and half speed', () => {
  const { get, tick, pendingFrames, planButtons } = boot({ reduceMotion: true });
  get('start').click();
  assert.equal(pendingFrames(), 0);
  get('speed').click();
  assert.equal(get('speed').getAttribute('aria-pressed'), 'true');
  get('play-motion').click();
  tick(0);
  assert.equal(get('motion-caption').textContent, 'Stand with knees soft.');
  tick(0.5);
  assert.equal(get('motion-caption').textContent, 'Stand with knees soft.');
  tick(0.5);
  assert.equal(get('motion-caption').textContent, 'Bend your knees slightly.');
  get('play-motion').click();
  assert.equal(pendingFrames(), 0);

  get('frames-mode').click();
  get('frame-next').click();
  assert.match(get('frame-caption').textContent, /^2 \/ 4/);
  get('frame-enlarge').click();
  assert.equal(get('frame-dialog').open, true);
  assert.equal(get('large-frame').getAttribute('aria-label'), get('frame').getAttribute('aria-label'));
  get('large-frame-next').click();
  assert.match(get('large-frame-caption').textContent, /^3 \/ 4/);
  assert.equal(get('frame-caption').textContent, get('large-frame-caption').textContent);

  planButtons().at(-2).click();
  assert.equal(get('frame-dialog').open, false);
  assert.equal(get('demo-modes').hidden, true);
  assert.equal(get('frame-next').hidden, true);
  assert.match(get('frame').getAttribute('aria-label'), /Legs up the wall/);
  planButtons().at(-1).click();
  assert.equal(get('countdown').textContent, '1:00');
  assert.match(get('frame').getAttribute('aria-label'), /Seated butterfly stretch/);
});

test('the animation follows running and paused workouts', () => {
  const { get, tick, pendingFrames, planButtons } = boot();
  get('start').click();
  assert.equal(pendingFrames(), 1);
  get('start').click();
  assert.equal(pendingFrames(), 0);
  planButtons()[9].click();
  get('start').click();
  tick(60);
  assert.equal(pendingFrames(), 0);
  assert.match(get('motion').getAttribute('aria-label'), /Single-leg drops/);
  tick(15);
  assert.equal(pendingFrames(), 1);
});

test('sound can be toggled and distinguishes movement from recovery', () => {
  const { get, tick, planButtons, tones } = boot();
  get('sound').click();
  assert.equal(get('sound').getAttribute('aria-pressed'), 'true');
  planButtons()[9].click();
  get('start').click();
  tick(60);
  tick(15);
  assert.deepEqual(tones, [660, 440, 660]);
  get('sound').click();
  tick(60);
  assert.equal(get('sound').getAttribute('aria-pressed'), 'false');
  assert.equal(tones.length, 3);
});

test('the workout plan scrolls to the active move and the next move during recovery', () => {
  const { get, tick, planButtons } = boot();
  get('plan').scrollTop = 50;
  planButtons()[8].bounds = { top: -20, bottom: 30 };
  planButtons()[8].click();
  assert.equal(get('plan').scrollTop, 30);
  planButtons()[9].click();
  planButtons()[10].bounds = { top: 110, bottom: 120 };
  get('start').click();
  tick(60);
  assert.equal(get('phase').textContent, 'Recovery');
  assert.equal(get('plan').scrollTop, 50);
});
