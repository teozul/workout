import { poses } from './poses.ts';
import { drawPose, samplePose } from './illustration.ts';
import type { DemoController, Exercise, Illustration } from './types.ts';

const get = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export function createDemo(): DemoController {
    const motionPanel = get('motion-panel');
    const motion = get<HTMLCanvasElement>('motion').getContext('2d');
    const frame = get<HTMLCanvasElement>('frame').getContext('2d');
    const dialog = get<HTMLDialogElement>('frame-dialog');
    const largeFrame = get<HTMLCanvasElement>('large-frame').getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const play = get<HTMLButtonElement>('play-motion');
    const motionCaption = get('motion-caption');
    let currentMove: Exercise | undefined;
    let illustration: Illustration | null = null;
    let view = 'motion';
    let frameIndex = 0;
    let halfSpeed = false;
    let workoutPlaying = false;
    let previewPlaying: boolean | null = null;
    let request: number | null = null;
    let lastTime: number | null = null;
    let position = 0;

    function drawAnimation(): void {
      if (!illustration || !motion) return;
      const { pose, caption } = samplePose(illustration, position);
      drawPose(motion, illustration.view, pose);
      if (motionCaption.textContent !== caption) {
        motionCaption.textContent = caption;
      }
    }

    function animate(time: number): void {
      if (!illustration) return;
      if (lastTime !== null) position = (position + (time - lastTime) * (halfSpeed ? 0.5 : 1)) % illustration.period;
      lastTime = time;
      drawAnimation();
      request = requestAnimationFrame(animate);
    }

    function syncPlayback(): void {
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

    function showFrame(): void {
      if (!illustration || !frame || !currentMove) return;
      const { frames } = illustration;
      const { caption, pose } = frames[frameIndex];
      const text = frames.length > 1 ? (frameIndex + 1) + ' / ' + frames.length + ' · ' + caption : caption;
      drawPose(frame, illustration.view, pose);
      frame.canvas.setAttribute('aria-label', currentMove.name + '. ' + caption);
      get('frame-caption').textContent = text;
      if (dialog.open) {
        if (!largeFrame) return;
        drawPose(largeFrame, illustration.view, pose);
        largeFrame.canvas.setAttribute('aria-label', currentMove.name + '. ' + caption);
        get('large-frame-caption').textContent = text;
      }
    }

    function render(): void {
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

      if (showMotion && motion && currentMove) {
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
    const speed = get<HTMLButtonElement>('speed');
    speed.addEventListener('click', () => {
      halfSpeed = !halfSpeed;
      speed.setAttribute('aria-pressed', String(halfSpeed));
      speed.textContent = halfSpeed ? 'Use normal speed' : 'Play at half speed';
    });
    function stepFrame(offset: number): void {
      if (!illustration) return;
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
      setMove(move: Exercise | undefined, upcoming: boolean): void {
        get('demo-title').textContent = upcoming ? 'Up next · ' + (move?.name ?? '') : 'Demonstration';
        if (move === currentMove) return;
        if (dialog.open) dialog.close();
        currentMove = move;
        illustration = motion && frame && largeFrame && move ? poses[move.id] ?? null : null;
        frameIndex = 0;
        position = 0;
        lastTime = null;
        previewPlaying = null;
        render();
      },

      setPlayback(animateWithWorkout: boolean): void {
        if (workoutPlaying === animateWithWorkout) return;
        workoutPlaying = animateWithWorkout;
        previewPlaying = null;
        syncPlayback();
      },

      reset(): void {
        position = 0;
        frameIndex = 0;
        previewPlaying = null;
        render();
      },
    };
}
