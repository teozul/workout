# Workout Coach

[Open Workout Coach](https://teozul.github.io/workout/)

![Workout Coach showing the timer and exercise demonstration](docs/workout-coach.jpg)

[![Test and publish](https://github.com/teozul/workout/actions/workflows/test.yml/badge.svg?branch=main&event=push)](https://github.com/teozul/workout/actions/workflows/test.yml)
[![Line coverage](.github/badges/coverage.svg)](#development)

Workout Coach guides you through a timed exercise circuit on a phone or desktop.
It shows each exercise's focus areas and instructions, with original pose
illustrations. Play a demonstration at normal or half speed, or move through
its poses step by step. The timer includes recovery intervals.

Choose **Start workout** to begin. Use **Workout settings** to select sections
and change work and recovery times. The 64-day tracker helps you record
completed workouts.

## Install and offline use

Open the site once while online. The app saves its shell for offline use. On
iPhone or iPad, open the site in Safari, tap **Share**, then choose **Add to
Home Screen**. In Chrome, open the browser menu and choose **Install app** or
**Add to Home screen**.

Workout timing choices and tracker days are stored in your browser's local
storage. They stay on that device and browser, and are not synced to an
account. Clearing that browser's site data removes them.

## Full-body circuit

The default track has **21 exercises** and takes **26 minutes** with
its default timing.

| Section | Exercises |
| --- | --- |
| Daily movement · 9 | Lymphatic hops, body waves, trunk twists, arm swings, dead arms, golf swings, marches, ballet squats, wall sit |
| Core · 6 | Flutter kicks, single-leg drops, knee tucks, Russian twists, forearm reverse plank, tai chi base pose |
| Legs · 3 | Split jumps, lateral jump to curtsy squat, single-leg reach |
| Cooldown · 3 | Alternating wall butterfly, legs up the wall, seated butterfly stretch |

The default circuit uses 60 seconds of movement and 15 seconds of recovery
between exercises. Restore these choices in **Workout settings → Restore
defaults**. Focus tags describe muscles, movement skills, and recovery goals.

## Development

Use Node.js 22.12 or later and npm. From the project root, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a local checkout, start Vite; the
public link above needs no setup. Opening `index.html` directly is not
supported because the app uses browser modules and TypeScript.

Run checks and create a production build with:

```sh
npm test
npm run typecheck
npm run build
```

The build output is in `dist/`. GitHub Actions runs verification and publishes
the production build to GitHub Pages when changes reach `main`. The public site is
[teozul.github.io/workout/](https://teozul.github.io/workout/).

## Add a track or exercise

Define track sections, exercise IDs, and timing defaults in
[`src/tracks.ts`](src/tracks.ts). Reuse exercise IDs from
[`src/exercises.ts`](src/exercises.ts). Add exercise instructions and focus
tags to that catalog, then use the [pose authoring workflow](docs/pose-workflow.md)
to create or revise its demonstration. The shared player supports each track.

The catalog lives in `src/exercises.ts` and `src/tracks.ts`. The player is in
`src/app.ts`; timeline logic is in `src/workout.ts`; tracker behavior is in
`src/tracker.ts`; pose data and drawing are in `src/poses.ts` and
`src/illustration.ts`; and demo playback is in `src/demo.ts`.

## License

[MIT](LICENSE)
