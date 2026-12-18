import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { exercises } from '../src/exercises.ts';
import { tracks } from '../src/tracks.ts';
import { buildTimeline, exerciseCount, formatTime, intervalAt, normalizeSettings, totalTime } from '../src/workout.ts';
import { poses } from '../src/poses.ts';
import { samplePose } from '../src/illustration.ts';

const [firstTrack] = tracks;
const defaults = normalizeSettings(firstTrack);

test('the local entry point starts the module app from a relative path', async () => {
  const page = new URL('../index.html', import.meta.url);
  const html = await readFile(page, 'utf8');
  const tags = html.match(/<script\b[^>]*>/g) ?? [];
  assert.equal(tags.length, 1);
  assert.match(tags[0], /type="module"/);
  assert.match(tags[0], /src="\.\/src\/main\.ts"/);
  const entry = await readFile(new URL('./src/main.ts', page), 'utf8');
  assert.match(entry, /mountWorkoutApp/);
  assert.match(entry, /import\.meta\.env\.PROD/);
  assert.match(entry, /registerPwa/);
});

test('Full-body circuit runs each exercise once with one minute of movement and 15 seconds of recovery', () => {
  const timeline = buildTimeline(firstTrack, defaults);
  const activity = timeline.filter(interval => interval.type === 'exercise');
  assert.equal(exerciseCount(firstTrack), 21);
  assert.equal(activity.length, 21);
  assert.equal(new Set(activity.map(interval => interval.move.id)).size, 21);
  assert.equal(timeline.length - activity.length, 20);
  assert.equal(totalTime(timeline), 26 * 60);
  for (const [index, interval] of timeline.entries()) {
    assert.equal(interval.start, timeline[index - 1]?.end ?? 0);
    assert.equal(interval.end - interval.start, interval.seconds);
    assert.equal(interval.type, index % 2 === 0 ? 'exercise' : 'rest');
    assert.equal(interval.seconds, interval.type === 'exercise' ? 60 : 15);
  }
  assert.deepEqual(activity.map(interval => interval.section.id), [
    ...Array(9).fill('original'), ...Array(6).fill('core'),
    ...Array(3).fill('ski'), ...Array(3).fill('cooldown'),
  ]);
});

test('default Core track places forearm reverse plank immediately before tai chi base pose', () => {
  const core = firstTrack.sections.find(section => section.id === 'core');
  assert.deepEqual(core.exerciseIds.slice(-2), ['reverse_plank', 'tai_chi_base']);
});

test('tracks refer to catalog exercises and each exercise has a focus', () => {
  const byId = new Map(exercises.map(move => [move.id, move]));
  for (const track of tracks) {
    for (const { exerciseIds } of track.sections) {
      assert.ok(exerciseIds.length > 0);
      for (const id of exerciseIds) assert.ok(byId.has(id), track.id + ': ' + id);
    }
  }
  for (const move of exercises) {
    assert.ok(move.focus.length > 0, move.id);
    assert.ok(move.focus.every(tag => typeof tag === 'string' && tag.trim()), move.id);
  }
});

test('older saved values work and invalid values fall back to defaults', () => {
  const migrated = normalizeSettings(firstTrack, { gentle: true, coreRounds: '2', skiRounds: '3', coreWork: '45', coreRest: 200, includeOriginal: false });
  assert.deepEqual(migrated, { ...defaults, coreWork: 45, includeOriginal: false });
  const timeline = buildTimeline(firstTrack, migrated);
  assert.equal(timeline.filter(interval => interval.type === 'exercise').length, 12);
});

test('lower-impact cues are not stored and exercise guidance has no alternative field', () => {
  assert.equal(Object.hasOwn(defaults, 'gentle'), false);
  assert.ok(exercises.every(move => !Object.hasOwn(move, 'alt')));
});

test('wall sit holds a right angle while arms move overhead and down at the sides', () => {
  const frames = poses.horse.frames;
  assert.equal(frames.length, 5);
  assert.match(frames[0].caption, /feet pointing forward/);
  assert.match(frames[2].caption, /overhead/);
  assert.match(frames[4].caption, /to your sides/);
  for (const { pose } of frames) {
    const [hip, knee, ankle] = [pose.leftLeg[0], pose.leftLeg[1], pose.leftLeg[2]];
    assert.equal(knee[1], hip[1]);
    assert.equal(ankle[0], knee[0]);
    assert.equal(pose.rightLeg[1][1], pose.rightLeg[0][1]);
    assert.equal(pose.rightLeg[2][0], pose.rightLeg[1][0]);
  }
  assert.ok(poses.horse.period > 0);
});

test('forearm reverse plank sets the shoulders over planted elbows before lifting and lowering the hips', () => {
  const movement = exercises.find(move => move.id === 'reverse_plank');
  assert.ok(movement);
  assert.equal(poses.reverse_plank.frames.length, 3);
  assert.match(movement.steps[0], /face up/i);
  assert.match(movement.steps[1], /elbows under your shoulders/i);
  assert.match(movement.steps[1], /forearms pointing toward your feet/i);
  assert.match(movement.steps[2], /heels/i);
  assert.match(poses.reverse_plank.frames[0].caption, /setup/i);
  assert.match(poses.reverse_plank.frames[1].caption, /hold/i);
  assert.match(poses.reverse_plank.frames[2].caption, /lower/i);
  const [braced, lifted, lowered] = poses.reverse_plank.frames.map(frame => frame.pose);
  for (const pose of [braced, lifted, lowered]) {
    assert.ok(Math.abs(pose.leftArm[1][0] - pose.leftArm[0][0]) < 5);
    assert.ok(pose.leftArm[1][1] > pose.leftArm[0][1]);
    assert.ok(pose.leftArm[2][0] > pose.leftArm[1][0]);
    assert.ok(pose.leftArm[1][1] >= 225 && pose.leftArm[1][1] <= 228);
    assert.ok(pose.leftLeg[2][1] >= 225 && pose.leftLeg[2][1] <= 228);
    assert.ok(pose.leftLeg[3][1] < pose.leftLeg[2][1]);
  }
  assert.ok(braced.leftLeg[0][1] < lowered.leftLeg[0][1]);
  assert.ok(lifted.leftLeg[0][1] < braced.leftLeg[0][1]);
  assert.deepEqual(lifted.leftArm.slice(1), braced.leftArm.slice(1));
  assert.deepEqual(lifted.rightArm.slice(1), braced.rightArm.slice(1));
  assert.ok(lifted.leftLeg[0][1] < lifted.leftLeg[1][1]);
  assert.ok(lifted.leftLeg[1][1] < lifted.leftLeg[2][1]);
  assert.ok(Math.abs((lifted.leftLeg[0][1] - lifted.leftArm[0][1]) - 25) <= 2);
  assert.ok(lifted.leftArm[1][1] >= 225 && lifted.leftArm[1][1] <= 228);
  assert.ok(lifted.leftLeg[2][1] >= 225 && lifted.leftLeg[2][1] <= 228);
  assert.equal(poses.reverse_plank.period, 0);
});

test('march setup keeps feet pointed forward', () => {
  const movement = exercises.find(move => move.id === 'marches');
  assert.match(movement.steps[0], /feet pointing forward/);
  for (const { pose } of poses.marches.frames) {
    for (const leg of [pose.leftLeg, pose.rightLeg]) {
      assert.equal(leg[3][0], leg[2][0]);
      assert.ok(leg[3][1] > leg[2][1]);
    }
  }
});

test('wall butterfly alternates heels and opens the corresponding knee', () => {
  const move = exercises.find(exercise => exercise.id === 'wall_butterfly');
  assert.deepEqual(move.focus, ['Inner thighs', 'Hip mobility']);
  const demo = poses.wall_butterfly;
  assert.equal(demo.view, 'wall-front');
  assert.ok(demo.period > 0);
  const [start, left, reset, right] = demo.frames;
  assert.deepEqual(start.pose, reset.pose);
  assert.ok(left.pose.leftLeg[1][0] < start.pose.leftLeg[1][0]);
  assert.ok(left.pose.leftLeg[2][1] > start.pose.leftLeg[2][1]);
  assert.deepEqual(left.pose.rightLeg, start.pose.rightLeg);
  assert.ok(right.pose.rightLeg[1][0] > start.pose.rightLeg[1][0]);
  assert.ok(right.pose.rightLeg[2][1] > start.pose.rightLeg[2][1]);
  assert.deepEqual(right.pose.leftLeg, start.pose.leftLeg);
});

test('cooldown can run by itself and all sections can be switched off', () => {
  const disabled = { ...defaults, includeOriginal: false, includeCore: false, includeSki: false };
  const cooldown = buildTimeline(firstTrack, disabled);
  assert.equal(cooldown.length, 5);
  assert.equal(totalTime(cooldown), 210);
  assert.deepEqual(cooldown.filter(interval => interval.type === 'exercise').map(interval => interval.move.id),
    ['wall_butterfly', 'legs_wall', 'butterfly_stretch']);
  assert.deepEqual(buildTimeline(firstTrack, { ...disabled, includeCooldown: false }), []);
});

test('the timer moves to the next interval exactly at a boundary', () => {
  const timeline = buildTimeline(firstTrack, defaults);
  assert.equal(intervalAt(timeline, 59.999), 0);
  assert.equal(intervalAt(timeline, 60), 1);
  assert.equal(intervalAt(timeline, totalTime(timeline)), timeline.length);
  assert.equal(formatTime(59.2), '1:00');
  assert.equal(formatTime(-1), '0:00');
});

test('every exercise has original poses and captions with complete geometry', () => {
  assert.equal(new Set(exercises.map(move => move.id)).size, exercises.length);
  assert.deepEqual(Object.keys(poses).sort(), exercises.map(move => move.id).sort());
  for (const [id, illustration] of Object.entries(poses)) {
    const { frames, period } = illustration;
    assert.ok(frames.length >= (period ? 2 : 1), id);
    for (const [index, { caption, pose }] of frames.entries()) {
      assert.ok(caption.trim(), id);
      const transition = period
        ? samplePose(illustration, (index + 0.5) * period / frames.length).pose
        : pose;
      for (const [part, count] of Object.entries({ head: 1, leftArm: 3, rightArm: 3, leftLeg: 4, rightLeg: 4 })) {
        assert.equal(pose[part].length, count, id + ': ' + part);
        for (const [x, y] of transition[part]) {
          assert.ok(x >= 0 && x <= 360 && y >= 0 && y <= 264, id + ': ' + part);
        }
      }
    }
  }
});

test('every shipped file fits the file limit', async () => {
  const src = new URL('../src/', import.meta.url);
  const files = (await readdir(src, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile());
  for (const path of [
    new URL('../index.html', import.meta.url),
    ...files.map(entry => entry.parentPath + '/' + entry.name),
  ]) {
    const { size } = await stat(path);
    assert.ok(size > 0 && size < 2_000_000, String(path));
  }
});
