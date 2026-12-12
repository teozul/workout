import { exercises } from '../src/exercises.ts';
import { poses } from '../src/poses.ts';
import { drawPose, poseViewport, samplePose } from '../src/illustration.ts';
import { initializePoseEditor } from './pose-editor-controller.js';

initializePoseEditor({ exercises, poses, drawPose, poseViewport, samplePose });
