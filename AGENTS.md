# Workout Coach project guidelines

Read [README.md](README.md) for the current workout, layout, and local run commands.

## Stack and ownership

- Project exception to the shared **JavaScript and TypeScript project structure**
  rule: this is a small static browser app with no server. Use standards-based
  HTML, CSS, browser ES modules, and TypeScript with Vite; run it through Vite's
  local server because direct `file://` use is not supported. Do not use Vue,
  Pinia, or Vuetify. Use relative imports instead of module aliases, npm instead
  of Yarn, Node tests instead of Cypress, and GitHub Pages instead of CircleCI.
- Keep exercise instructions and focus tags in `src/exercises.ts`. Define
  track sections, exercise IDs, and timing defaults in `src/tracks.ts`. Keep
  generic timeline logic in `src/workout.ts`, player controls in `src/app.ts`,
  tracker behavior in `src/tracker.ts`, pose drawings and captions in
  `src/poses.ts`, the shared Canvas renderer in `src/illustration.ts`, demo
  playback in `src/demo.ts`, storage behavior in `src/persistence.ts`, and
  shared types in `src/types.ts`. Reuse catalog exercises across tracks.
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

- Keep Vite's public base and asset paths relative so the production build
  works under the GitHub Pages project subpath. Keep Pages deployment gated on
  verification and publish only the production build files needed to run the
  workout.

- Run `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`
  after changing code, workout content, or media. Run `npm run coverage` with
  Node.js 22 when updating coverage; stage the refreshed badge when its value
  changes. CI checks the badge.
  Update tests when intentionally changing the default workout or media contract.
- For player changes, check starting, pausing, skipping, finishing, and
  restarting, including exercise-to-rest transitions and the all-sections-off
  state. Check animation playback, step-by-step navigation, reduced-motion behavior,
  and same-origin persistence when the relevant behavior changes.
- Keep user edits intact and report material verification limits. Commit
  completed work after verification, staging only files related to the task.
