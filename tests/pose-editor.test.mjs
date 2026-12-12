import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createContext, Script } from 'node:vm';

const page = new URL('../scripts/pose-editor.html', import.meta.url);
const html = await readFile(page, 'utf8');
const scripts = await Promise.all(
  Array.from(html.matchAll(/<script defer src="([^"]+)"><\/script>/g), async ([, path]) => {
    const url = new URL(path, page);
    return new Script(await readFile(url, 'utf8'), { filename: fileURLToPath(url) });
  }),
);

class Control extends EventTarget {
  selectedIndex = 0;
  options = [];
  width = 720;
  height = 528;

  get value() { return this.options[this.selectedIndex]?.value ?? this.text ?? ''; }
  set value(text) {
    if (this.options.length) this.selectedIndex = this.options.findIndex(option => option.value === text);
    else this.text = String(text);
  }
  get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); }
  get validity() { return { valid: Number.isInteger(this.valueAsNumber) && this.valueAsNumber >= 0 }; }
  add(option) { this.options.push(option); }
  replaceChildren(...options) { this.options = options; }
  getBoundingClientRect() { return { left: 10, top: 20, width: 360, height: 264 }; }
  setPointerCapture() {}
  focus() {}
  select() {}
  click() {
    if (!this.disabled) this.dispatchEvent(new Event('click'));
  }
  change(type, value) {
    this.value = value;
    this.dispatchEvent(new Event(type));
  }
  getContext() {
    return new Proxy({ canvas: this }, { get: (target, key) => target[key] ?? (() => {}) });
  }
}

function boot() {
  const elements = new Map(Array.from(html.matchAll(/\bid="([^"]+)"/g), ([, id]) => [id, new Control()]));
  const get = id => elements.get(id);
  let render;
  const context = createContext({
    document: { getElementById: get },
    window: { confirm: () => true },
    structuredClone,
    Option: class {
      constructor(text, value = text) { this.value = String(value); }
    },
    requestAnimationFrame(next) { render = next; return 1; },
    cancelAnimationFrame() { render = undefined; },
  });
  for (const script of scripts) script.runInContext(context);
  return {
    get,
    drawAt(time) { render(time); },
    export() {
      let definition;
      new Script(get('snippet').value).runInNewContext({ demo(...args) { definition = args; } });
      return structuredClone(definition);
    },
    original: context.WorkoutCoach.poses,
  };
}

test('the editor can draft, preview and export a new pose without changing the preset', () => {
  const editor = boot();
  const { get, original } = editor;
  assert.equal(get('editor').hidden, false);
  get('exercise-id').change('input', 'ankle_bounce');
  get('joint-x').change('change', '184');
  get('add-pose').click();
  assert.equal(get('select-code').disabled, true);
  get('caption').change('input', 'Hold for a beat.');
  assert.equal(get('select-code').disabled, false);

  const [id, view, period, first, second] = editor.export();
  assert.equal(id, 'ankle_bounce');
  assert.equal(view, 'front');
  assert.equal(period, original.hops.period);
  assert.deepEqual(first[1].head, [[184, 49]]);
  assert.deepEqual(second, ['Hold for a beat.', first[1]]);
  assert.equal(original.hops.frames[0].pose.head[0][0], 180);
  assert.equal(original.hops.frames.length, 4);

  get('preview').click();
  editor.drawAt(0);
  editor.drawAt(period / 5 + 1);
  assert.equal(get('preview-caption').textContent, second[0]);
  get('preview').click();
  get('remove-pose').click();
  assert.equal(editor.export().length, 3 + original.hops.frames.length);
});

test('a hold can export one pose and rejects a positive loop length', () => {
  const editor = boot();
  const { get } = editor;
  get('preset').value = 'legs_wall';
  get('load-preset').click();
  assert.equal(get('preview').disabled, true);
  assert.equal(get('remove-pose').disabled, true);
  assert.deepEqual(editor.export().slice(0, 3), ['legs_wall', 'wall', 0]);
  get('period').change('input', '1500');
  assert.equal(get('select-code').disabled, true);
  assert.match(get('export-note').textContent, /at least two poses/);
});

test('dragging a joint in the mat view exports the underlying pose coordinates', () => {
  const editor = boot();
  const { get } = editor;
  get('preset').value = 'flutter';
  get('load-preset').click();
  const canvas = get('pose-canvas');
  function pointer(type, x, y) {
    canvas.dispatchEvent(Object.assign(new Event(type), {
      pointerId: 1, button: 0, clientX: x * 1.2 - 26, clientY: y * 1.2 - 44,
    }));
  }
  pointer('pointerdown', 77, 216);
  pointer('pointermove', 85, 221);
  canvas.dispatchEvent(new Event('lostpointercapture'));
  pointer('pointermove', 90, 223);
  assert.deepEqual(editor.export()[3][1].head, [[85, 221]]);
});
