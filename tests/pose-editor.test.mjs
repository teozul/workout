import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';

const html = await readFile(new URL('../scripts/pose-editor.html', import.meta.url), 'utf8');

async function loadTypeScript(path) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
}

const [exerciseCatalog, poseCatalog, illustration, editor] = await Promise.all([
  loadTypeScript('../src/exercises.ts'),
  loadTypeScript('../src/poses.ts'),
  loadTypeScript('../src/illustration.ts'),
  import('../scripts/pose-editor-controller.js'),
]);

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
  let render;
  Object.assign(globalThis, {
    document: { getElementById: id => elements.get(id) },
    window: { confirm: () => true },
    Option: class {
      constructor(text, value = text) { this.value = String(value); }
    },
    requestAnimationFrame(next) { render = next; return 1; },
    cancelAnimationFrame() { render = undefined; },
  });
  editor.initializePoseEditor({
    exercises: exerciseCatalog.exercises,
    poses: poseCatalog.poses,
    ...illustration,
  });
  return {
    get: id => elements.get(id),
    drawAt(time) { render(time); },
    export() {
      let definition;
      new Script(elements.get('snippet').value).runInNewContext({ demo(...args) { definition = args; } });
      return structuredClone(definition);
    },
    original: poseCatalog.poses,
  };
}

test('the editor page loads through its Vite module entry and stays outside the production page', async () => {
  const bootstrap = await readFile(new URL('../scripts/pose-editor.ts', import.meta.url), 'utf8');
  assert.match(html, /<script type="module" src="\.\/pose-editor\.ts"><\/script>/);
  assert.match(html, /development-only page/i);
  assert.match(bootstrap, /from '\.\.\/src\/exercises\.ts'/);
  assert.match(bootstrap, /from '\.\.\/src\/poses\.ts'/);
  assert.match(bootstrap, /from '\.\.\/src\/illustration\.ts'/);
  assert.match(bootstrap, /from '\.\/pose-editor-controller\.js'/);
  assert.doesNotMatch(await readFile(new URL('../index.html', import.meta.url), 'utf8'), /pose-editor/);
});

test('the editor can draft, preview and export a new pose without changing the preset', () => {
  const { get, original, export: exportDefinition, drawAt } = boot();
  assert.equal(get('editor').hidden, false);
  get('exercise-id').change('input', 'ankle_bounce');
  get('joint-x').change('change', '184');
  get('add-pose').click();
  assert.equal(get('select-code').disabled, true);
  get('caption').change('input', 'Hold for a beat.');
  assert.equal(get('select-code').disabled, false);

  const [id, view, period, first, second] = exportDefinition();
  assert.equal(id, 'ankle_bounce');
  assert.equal(view, 'front');
  assert.equal(period, original.hops.period);
  assert.deepEqual(first[1].head, [[184, 49]]);
  assert.deepEqual(second, ['Hold for a beat.', first[1]]);
  assert.equal(original.hops.frames[0].pose.head[0][0], 180);
  assert.equal(original.hops.frames.length, 4);

  get('preview').click();
  drawAt(0);
  drawAt(period / 5 + 1);
  assert.equal(get('preview-caption').textContent, second[0]);
  get('preview').click();
  get('remove-pose').click();
  assert.equal(exportDefinition().length, 3 + original.hops.frames.length);
});

test('a hold can export one pose and rejects a positive loop length', () => {
  const { get, export: exportDefinition } = boot();
  get('preset').value = 'legs_wall';
  get('load-preset').click();
  assert.equal(get('preview').disabled, true);
  assert.equal(get('remove-pose').disabled, true);
  assert.deepEqual(exportDefinition().slice(0, 3), ['legs_wall', 'wall', 0]);
  get('period').change('input', '1500');
  assert.equal(get('select-code').disabled, true);
  assert.match(get('export-note').textContent, /at least two poses/);
});

test('dragging a joint in the mat view exports the underlying pose coordinates', () => {
  const { get, export: exportDefinition } = boot();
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
  assert.deepEqual(exportDefinition()[3][1].head, [[85, 221]]);
});
