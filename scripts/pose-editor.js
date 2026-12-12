(() => {
  'use strict';

  const { exercises, poses, drawPose, poseViewport, samplePose } = globalThis.WorkoutCoach;
  const get = id => document.getElementById(id);
  const canvas = get('pose-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    get('canvas-unavailable').hidden = false;
    return;
  }
  const preset = get('preset');
  const exerciseId = get('exercise-id');
  const view = get('view');
  const period = get('period');
  const steps = get('pose-step');
  const caption = get('caption');
  const joints = get('joint');
  const x = get('joint-x');
  const y = get('joint-y');
  const snippet = get('snippet');
  const note = get('export-note');
  const preview = get('preview');
  const remove = get('remove-pose');

  const limbNames = {
    head: ['Head'],
    leftArm: ['Orange shoulder', 'Orange elbow', 'Orange hand'],
    rightArm: ['Teal shoulder', 'Teal elbow', 'Teal hand'],
    leftLeg: ['Orange hip', 'Orange knee', 'Orange ankle', 'Orange toe'],
    rightLeg: ['Teal hip', 'Teal knee', 'Teal ankle', 'Teal toe'],
  };
  const jointKeys = Object.entries(limbNames).flatMap(([part, names]) =>
    names.map((name, index) => ({ part, index, name })),
  );
  let frames = [];
  let frameIndex = 0;
  let selectedJoint = 0;
  let pointerId = null;
  let animation = null;
  let firstTime = null;
  let dirty = false;

  function jointPoint(jointIndex) {
    const { part, index } = jointKeys[jointIndex];
    return frames[frameIndex].pose[part][index];
  }

  function draw(frame, showJoints) {
    drawPose(ctx, view.value, frame.pose);
    get('preview-caption').textContent = frame.caption;
    if (!showJoints) return;

    const viewport = poseViewport(view.value);
    const scaleX = canvas.width / 360;
    const scaleY = canvas.height / 264;
    ctx.setTransform(scaleX * viewport.zoom, 0, 0, scaleY * viewport.zoom, scaleX * viewport.x, scaleY * viewport.y);
    jointKeys.forEach((_, index) => {
      ctx.beginPath();
      ctx.arc(...jointPoint(index), index === selectedJoint ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = index === selectedJoint ? '#fff693' : '#eff5ee';
      ctx.fill();
      ctx.strokeStyle = '#17241e';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  function canLoop() {
    return period.validity.valid && period.valueAsNumber > 0 && frames.length > 1;
  }

  function refreshSnippet() {
    const id = exerciseId.value.trim();
    const duration = period.valueAsNumber;
    let message = '';
    if (!/^[a-z][a-z0-9_]*$/.test(id)) message = 'Enter an exercise ID using lowercase letters, numbers, and underscores.';
    else if (!period.validity.valid) message = 'Enter a whole number of milliseconds, with zero for a hold.';
    else if (duration > 0 && frames.length < 2) message = 'Add at least two poses for a loop.';
    else if (frames.some(frame => !frame.caption.trim())) message = 'Write a caption for every pose.';
    snippet.value = '';
    get('select-code').disabled = Boolean(message);
    if (message) {
      note.textContent = message;
      return;
    }

    const code = frames.map(({ caption: cue, pose }) => {
      const parts = Object.entries(pose).map(([part, points]) =>
        '      ' + part + ': ' + JSON.stringify(points),
      );
      return '    [' + JSON.stringify(cue.trim()) + ', {\n' + parts.join(',\n') + ',\n    }]';
    });
    snippet.value = '  demo(' + [id, view.value, duration].map(value => JSON.stringify(value)).join(', ') +
      ',\n' + code.join(',\n') + ');';
    note.textContent = Object.hasOwn(poses, id)
      ? 'Replace the existing definition for ' + id + ' in src/poses.js.'
      : 'Add this definition to src/poses.js and register the same ID in the exercise catalog.';
  }

  function showSelectedJoint() {
    joints.selectedIndex = selectedJoint;
    [x.value, y.value] = jointPoint(selectedJoint);
  }

  function refresh() {
    draw(frames[frameIndex], true);
    showSelectedJoint();
    preview.disabled = !canLoop();
    refreshSnippet();
  }

  function showSteps() {
    steps.replaceChildren(...frames.map((_, index) => new Option('Pose ' + (index + 1), index)));
    steps.selectedIndex = frameIndex;
    caption.value = frames[frameIndex].caption;
    remove.disabled = frames.length < 2;
    refresh();
  }

  function stopPreview() {
    if (animation === null) return;
    cancelAnimationFrame(animation);
    animation = null;
    firstTime = null;
    preview.textContent = 'Play loop';
  }

  function animate(now) {
    firstTime ??= now;
    const duration = period.valueAsNumber;
    const frame = samplePose({ frames, period: duration }, (now - firstTime) % duration);
    draw(frame, false);
    animation = requestAnimationFrame(animate);
  }

  function load(id) {
    const source = poses[id];
    stopPreview();
    frames = structuredClone(source.frames);
    exerciseId.value = id;
    view.value = source.view;
    period.value = source.period;
    frameIndex = 0;
    selectedJoint = 0;
    dirty = false;
    showSteps();
  }

  function draftChanged() {
    stopPreview();
    dirty = true;
    refresh();
  }

  function pointerPoint(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const { x: offsetX, y: offsetY, zoom } = poseViewport(view.value);
    return [
      ((event.clientX - left) * 360 / width - offsetX) / zoom,
      ((event.clientY - top) * 264 / height - offsetY) / zoom,
    ];
  }

  function moveJoint(horizontal, vertical) {
    const point = jointPoint(selectedJoint);
    point[0] = Math.round(Math.max(0, Math.min(360, horizontal)));
    point[1] = Math.round(Math.max(0, Math.min(264, vertical)));
    dirty = true;
    refresh();
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointerId !== null || event.button !== 0 || animation !== null) return;
    const [horizontal, vertical] = pointerPoint(event);
    let distance = 12;
    let closest = -1;
    jointKeys.forEach((_, index) => {
      const [jointX, jointY] = jointPoint(index);
      const separation = Math.hypot(horizontal - jointX, vertical - jointY);
      if (separation < distance) {
        distance = separation;
        closest = index;
      }
    });
    if (closest < 0) return;
    pointerId = event.pointerId;
    canvas.setPointerCapture(pointerId);
    selectedJoint = closest;
    refresh();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId === pointerId) moveJoint(...pointerPoint(event));
  });
  canvas.addEventListener('lostpointercapture', () => { pointerId = null; });

  for (const input of [x, y]) {
    input.addEventListener('change', () => {
      stopPreview();
      if (x.validity.valid && y.validity.valid) moveJoint(x.valueAsNumber, y.valueAsNumber);
      else refresh();
    });
  }
  joints.addEventListener('change', () => {
    stopPreview();
    selectedJoint = joints.selectedIndex;
    refresh();
  });
  for (const input of [exerciseId, view, period]) input.addEventListener('input', draftChanged);
  caption.addEventListener('input', () => {
    frames[frameIndex].caption = caption.value;
    draftChanged();
  });
  steps.addEventListener('change', () => {
    stopPreview();
    frameIndex = steps.selectedIndex;
    caption.value = frames[frameIndex].caption;
    refresh();
  });
  get('add-pose').addEventListener('click', () => {
    stopPreview();
    const { pose } = frames[frameIndex];
    frames.splice(++frameIndex, 0, { caption: '', pose: structuredClone(pose) });
    dirty = true;
    showSteps();
    caption.focus();
  });
  remove.addEventListener('click', () => {
    stopPreview();
    frames.splice(frameIndex, 1);
    frameIndex = Math.min(frameIndex, frames.length - 1);
    dirty = true;
    showSteps();
  });
  preview.addEventListener('click', () => {
    if (animation !== null) {
      stopPreview();
      refresh();
    } else {
      preview.textContent = 'Stop preview';
      animation = requestAnimationFrame(animate);
    }
  });
  get('load-preset').addEventListener('click', () => {
    if (dirty && !window.confirm('Replace the unsaved pose draft?')) return;
    load(preset.value);
  });
  get('select-code').addEventListener('click', () => {
    snippet.focus();
    snippet.select();
  });

  for (const { id, name } of exercises) preset.add(new Option(name, id));
  for (const { name } of jointKeys) joints.add(new Option(name));
  load(preset.value);
  get('editor').hidden = false;
  get('export').hidden = false;
})();
