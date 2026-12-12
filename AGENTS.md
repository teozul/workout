# Workout Coach project guidelines

Read [README.md](README.md) for the current workout, layout, and local run commands.

## Stack and ownership

- Use standards-based HTML, CSS, and vanilla JavaScript. Load classic scripts
  with `defer` from `index.html` so the same entry point works when opened
  directly or deployed to a static host. Keep startup free of build steps,
  module imports, and runtime package dependencies. Share APIs through
  `WorkoutCoach`.
- Keep exercise instructions and focus tags in `src/exercises.js`. Define
  track sections, exercise IDs, and timing defaults in `src/tracks.js`. Keep
  timeline logic generic in `src/workout.js`, player and tracker controls in
  `src/app.js`, pose drawings and captions in `src/poses.js`, the shared
  Canvas renderer in `src/illustration.js`, and demo playback in `src/demo.js`.
  Reuse catalog exercises across tracks.
- Preserve stable exercise IDs and the `motion16_settings`
  and `motion16_days` storage keys. Accept existing saved timing choices and
  fall back to defaults for invalid or missing values. Keep the app usable when
  storage, audio, or Canvas rendering is unavailable.

## Mobile interface and demonstrations

- Design for narrow touch screens first and check iPhone Safari, Android
  Chrome, and desktop layouts when available. Keep timer controls within
  easy reach, with keyboard access, visible focus, and touch targets at least
  44 CSS pixels high.
- Use original illustrations for exercise demos. Keep movement captions
  aligned with each pose and show setup, action, and return where relevant.
  Provide written instructions and step-by-step views, and respect
  reduced-motion preferences for automatic playback. Use the
  [pose authoring workflow](docs/pose-workflow.md) for new or revised demos.
- Give every exercise focus tags that describe the muscle groups, movement
  skills, or recovery goals it targets.
- Keep each shipped file below 2,000,000 bytes. Keep third-party clips and
  stills out of shipped assets. Draw the current demonstration only.

## Verification

- When changing deployment, keep asset paths relative to `index.html` so they
  resolve from the GitHub Pages project subpath and from a local file.
  Keep Pages deployment gated on the Node.js 22 verification job and publish
  only the files needed to run the workout.

- Run `node scripts/coverage.mjs` with Node.js 22 and `git diff --check` after
  changing code, workout content, or media. Stage the refreshed coverage badge
  with the change when its value changes. CI uses the script's `--check` mode.
  Update tests when intentionally changing the default workout or media contract.
- For player changes, check starting, pausing, skipping, finishing, and
  restarting, including exercise-to-rest transitions and the all-sections-off
  state. Check animation playback, step-by-step navigation, reduced-motion behavior,
  and same-origin persistence when the relevant behavior changes.
- Keep user edits intact and report material verification limits. Commit
  completed work after verification, staging only files related to the task.
