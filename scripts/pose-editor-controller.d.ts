import type { Exercise, Illustration, Pose } from '../src/types';

export function initializePoseEditor(options: {
  exercises: Exercise[];
  poses: Record<string, Illustration>;
  drawPose(ctx: CanvasRenderingContext2D, view: string, pose: Pose): void;
  poseViewport(view: string): { x: number; y: number; zoom: number };
  samplePose(illustration: Illustration, position: number): { caption: string; pose: Pose };
}): void;
