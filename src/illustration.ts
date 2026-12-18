import type { Illustration, Pose } from './types.ts';

type Point = number[];
type Viewport = { x: number; y: number; zoom: number };

const colors = {
  background: '#191512',
  floor: '#77685d',
  mat: '#493b32',
  outline: '#241a14',
  skin: '#f3c999',
  left: '#ff851b',
  right: '#58bfd0',
  shirt: '#f0dbc6',
  shorts: '#796352',
  shoes: '#fff7ef',
};

function line(ctx: CanvasRenderingContext2D, points: Point[], width: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) ctx.lineTo(point[0], point[1]);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function limb(ctx: CanvasRenderingContext2D, points: Point[], width: number, color: string): void {
  line(ctx, points, width + 3, colors.outline);
  line(ctx, points, width, color);
}

function polygon(ctx: CanvasRenderingContext2D, points: Point[], color: string): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) ctx.lineTo(point[0], point[1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.outline;
  ctx.stroke();
}

function midpoint(a: Point, b: Point): Point {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

function drawFigure(ctx: CanvasRenderingContext2D, pose: Pose, view: string): void {
  const { leftArm, rightArm, leftLeg, rightLeg } = pose;
  function drawLeg(points: Point[], color: string): void {
    limb(ctx, points.slice(0, 3), 13, color);
    limb(ctx, points.slice(2), 8, colors.shoes);
  }

  const head = pose.head[0];
  const shoulders = midpoint(leftArm[0], rightArm[0]);
  const hips = midpoint(leftLeg[0], rightLeg[0]);
  const profile = view !== 'front' && view !== 'seated' && view !== 'wall-front';
  const facingLeft = view === 'left' || view === 'wall-side';
  const offset: Point = profile ? (facingLeft ? [-7, 0] : [0, 7]) : [0, 0];
  const edge = ([x, y]: Point, direction: number): Point => [x + offset[0] * direction, y + offset[1] * direction];

  drawLeg(rightLeg, colors.right);
  limb(ctx, rightArm, 9, colors.right);
  limb(ctx, [head, shoulders], 8, colors.skin);
  polygon(ctx, [edge(rightArm[0], -1), edge(leftArm[0], 1), edge(leftLeg[0], 1), edge(rightLeg[0], -1)], colors.shirt);
  limb(ctx, [rightLeg[0], hips, leftLeg[0]], 15, colors.shorts);
  drawLeg(leftLeg, colors.left);
  limb(ctx, leftArm, 9, colors.left);

  ctx.beginPath();
  ctx.ellipse(head[0], head[1], 12, 15, facingLeft ? -0.18 : 0, 0, Math.PI * 2);
  ctx.fillStyle = colors.skin;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.outline;
  ctx.stroke();
  if (facingLeft) {
    line(ctx, [[head[0] - 7, head[1] - 3], [head[0] - 12, head[1] + 1]], 3, colors.skin);
  }
}

function drawPose(ctx: CanvasRenderingContext2D, view: string, pose: Pose): void {
  ctx.setTransform(ctx.canvas.width / 360, 0, 0, ctx.canvas.height / 264, 0, 0);
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, 360, 264);
  ctx.save();
  const { x, y, zoom } = poseViewport(view);
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (view === 'wall-front') {
    line(ctx, [[20, 162], [340, 162]], 3, colors.floor);
    polygon(ctx, [[145, 164], [215, 164], [286, 263], [74, 263]], colors.mat);
  }
  else {
    line(ctx, [[20, 233], [340, 233]], 1, colors.floor);
  }
  if (view === 'mat' || view === 'wall' || view === 'seated') {
    line(ctx, [[42, 232], [306, 232]], 4, colors.mat);
  }
  if (view === 'wall') line(ctx, [[305, 42], [305, 233]], 3, colors.floor);
  if (view === 'wall-side') line(ctx, [[242, 25], [242, 233]], 3, colors.floor);
  drawFigure(ctx, pose, view);
  ctx.restore();
}

function poseViewport(view: string): Viewport {
  return view === 'mat' || view === 'seated'
    ? { x: -36, y: -64, zoom: 1.2 }
    : { x: 0, y: 0, zoom: 1 };
}

function blendPoses(from: Pose, to: Pose, fraction: number): Pose {
  const easing = fraction * fraction * (3 - 2 * fraction);
  return Object.fromEntries(Object.entries(from).map(([part, points]) => [
    part, points.map(([x, y], i) => [
      x + (to[part][i][0] - x) * easing,
      y + (to[part][i][1] - y) * easing,
    ] as Point),
  ])) as Pose;
}

function samplePose({ frames, period }: Illustration, position: number): { caption: string; pose: Pose } {
  const index = position * frames.length / period;
  const step = Math.floor(index);
  const next = (step + 1) % frames.length;
  return {
    caption: frames[step].caption,
    pose: blendPoses(frames[step].pose, frames[next].pose, index - step),
  };
}

export { drawPose, poseViewport, samplePose };
