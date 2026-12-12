(() => {
  'use strict';

  const { poses, drawPose, samplePose } = globalThis.WorkoutCoach;
  const get = id => document.getElementById(id);

  function createDemo() {
    const motionPanel = get('motion-panel');
    const motion = get('motion').getContext('2d');
    const frame = get('frame').getContext('2d');
    const dialog = get('frame-dialog');
    const largeFrame = get('large-frame').getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const play = get('play-motion');
    const motionCaption = get('motion-caption');
    let currentMove;
    let illustration;
    let view = 'motion';
    let frameIndex = 0;
    let halfSpeed = false;
    let workoutPlaying = false;
    let previewPlaying = null;
    let request = null;
    let lastTime = null;
    let position = 0;

    function drawAnimation() {
      const { pose, caption } = samplePose(illustration, position);
      drawPose(motion, illustration.view, pose);
      if (motionCaption.textContent !== caption) {
        motionCaption.textContent = caption;
      }
    }

    function animate(time) {
      if (lastTime !== null) position = (position + (time - lastTime) * (halfSpeed ? 0.5 : 1)) % illustration.period;
      lastTime = time;
      drawAnimation();
      request = requestAnimationFrame(animate);
    }

    function syncPlayback() {
      const autoplay = workoutPlaying && !reducedMotion.matches;
      const playing = illustration?.period && !motionPanel.hidden && (previewPlaying ?? autoplay);
      if (playing && request === null) request = requestAnimationFrame(animate);
      if (!playing && request !== null) {
        cancelAnimationFrame(request);
        request = null;
        lastTime = null;
      }
      play.textContent = playing ? 'Pause demo' : 'Play demo';
    }

    function showFrame() {
      const { frames } = illustration;
      const { caption, pose } = frames[frameIndex];
      const text = frames.length > 1 ? (frameIndex + 1) + ' / ' + frames.length + ' · ' + caption : caption;
      drawPose(frame, illustration.view, pose);
      frame.canvas.setAttribute('aria-label', currentMove.name + '. ' + caption);
      get('frame-caption').textContent = text;
      if (dialog.open) {
        drawPose(largeFrame, illustration.view, pose);
        largeFrame.canvas.setAttribute('aria-label', currentMove.name + '. ' + caption);
        get('large-frame-caption').textContent = text;
      }
    }

    function render() {
      get('demonstration').hidden = !illustration;
      const showMotion = Boolean(illustration?.period) && view === 'motion';
      motionPanel.hidden = !showMotion;
      syncPlayback();
      if (!illustration) return;

      get('demo-modes').hidden = !illustration.period;
      get('frames-panel').hidden = showMotion;
      get('motion-mode').setAttribute('aria-pressed', String(showMotion));
      get('frames-mode').setAttribute('aria-pressed', String(!showMotion));
      get('frame-previous').hidden = illustration.frames.length < 2;
      get('frame-next').hidden = illustration.frames.length < 2;
      get('large-frame-controls').hidden = illustration.frames.length < 2;

      if (showMotion) {
        motion.canvas.setAttribute('aria-label', 'Animated illustration of ' + currentMove.name);
        drawAnimation();
      } else {
        showFrame();
      }
    }

    get('motion-mode').addEventListener('click', () => {
      view = 'motion';
      render();
    });
    get('frames-mode').addEventListener('click', () => {
      view = 'frames';
      render();
    });
    play.addEventListener('click', () => {
      previewPlaying = request === null;
      syncPlayback();
    });
    get('speed').addEventListener('click', event => {
      halfSpeed = !halfSpeed;
      event.currentTarget.setAttribute('aria-pressed', String(halfSpeed));
      event.currentTarget.textContent = halfSpeed ? 'Use normal speed' : 'Play at half speed';
    });
    function stepFrame(offset) {
      const count = illustration.frames.length;
      frameIndex = (frameIndex + offset + count) % count;
      showFrame();
    }
    for (const prefix of ['frame', 'large-frame']) {
      get(prefix + '-previous').addEventListener('click', () => stepFrame(-1));
      get(prefix + '-next').addEventListener('click', () => stepFrame(1));
    }
    const enlarge = get('frame-enlarge');
    enlarge.hidden = typeof dialog.showModal !== 'function';
    enlarge.addEventListener('click', () => {
      dialog.showModal();
      showFrame();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      stepFrame(event.key === 'ArrowLeft' ? -1 : 1);
    });
    reducedMotion.addEventListener?.('change', syncPlayback);

    return {
      setMove(move, upcoming) {
        get('demo-title').textContent = upcoming ? 'Up next · ' + move.name : 'Demonstration';
        if (move === currentMove) return;
        if (dialog.open) dialog.close();
        currentMove = move;
        illustration = motion && frame && largeFrame ? poses[move?.id] : null;
        frameIndex = 0;
        position = 0;
        lastTime = null;
        previewPlaying = null;
        render();
      },

      setPlayback(animateWithWorkout) {
        if (workoutPlaying === animateWithWorkout) return;
        workoutPlaying = animateWithWorkout;
        previewPlaying = null;
        syncPlayback();
      },

      reset() {
        position = 0;
        frameIndex = 0;
        previewPlaying = null;
        render();
      },
    };
  }

  globalThis.WorkoutCoach.createDemo = createDemo;
})();
