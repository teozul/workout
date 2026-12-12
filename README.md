# Workout Coach

[![Test and publish](https://github.com/teozul/workout/actions/workflows/test.yml/badge.svg?branch=main&event=push)](https://github.com/teozul/workout/actions/workflows/test.yml)
[![JavaScript line coverage](.github/badges/coverage.svg)](#verify)

Follow a workout track on your phone or desktop. Each exercise shows what it
works and how to do it, with original illustrations for every movement.
Play a demo at normal or half speed, or step through the poses at your own pace.
The timer guides you through movement and recovery.

Open [`index.html`](index.html) with the `src/` folder beside it, then choose
**Start workout**. Adjust the sections and timing under **Workout
settings**.

## First track · Full-body circuit

**20 exercises · 24 minutes 45 seconds by default**

| Section | Exercises |
| --- | --- |
| Daily movement · 9 | Lymphatic hops, body waves, trunk twists, arm swings, dead arms, golf swings, marches, ballet squats, wall sit |
| Core · 6 | Flutter kicks, single-leg drops, knee tucks, Russian twists, tai chi base pose, forearm reverse plank |
| Legs · 3 | Split jumps, lateral jump to curtsy squat, single-leg reach |
| Cooldown · 2 | Legs up the wall, seated butterfly stretch |

The circuit runs each exercise once, with 60 seconds of movement and 15 seconds
of recovery between exercises by default. To replace saved
timings, select **Workout settings → Restore defaults**. Focus tags include
muscle groups such as glutes and abdominals, skills such as balance, and
cooldown goals such as relaxation.

## Add a track

- Define the track's sections, exercise order, and timing in [`src/tracks.js`](src/tracks.js). The track picker appears when a second track is registered.
- Reuse exercise IDs from [`src/exercises.js`](src/exercises.js). For a new exercise, add focus tags and instructions, then follow the [pose authoring workflow](docs/pose-workflow.md) to create its original demonstration.
- The shared interval engine and player run every track.

The app uses HTML, CSS, and JavaScript. To serve it locally, run
`python3 -m http.server 8000 --bind 127.0.0.1` from the project root and open
[localhost:8000](http://127.0.0.1:8000/).

## Publish on GitHub Pages

In the repository's [Pages settings](https://github.com/teozul/workout/settings/pages),
set **Build and deployment → Source** to **GitHub Actions**. The **Test and
publish** workflow deploys pushes to `main` after the tests and coverage check
pass. It publishes `index.html`, `src/`, the web manifest, the service worker,
the registration script, and the app icons. To deploy a commit already
on `main`, open the [workflow](https://github.com/teozul/workout/actions/workflows/test.yml)
and choose **Run workflow** on `main`.

After deployment, the default site URL is
[teozul.github.io/workout/](https://teozul.github.io/workout/).

## Install for offline use

Open the deployed site once while online. The app shell is then available when
you are offline. On iPhone or iPad, open the site in Safari, tap **Share**, then
choose **Add to Home Screen**. In Chrome, open the site menu and choose
**Install app** or **Add to Home screen**.

The installable app works on the deployed HTTPS site and on a local HTTP server
at `localhost`.
Opening `index.html` directly still works, but browsers do not enable offline
service workers for `file://` URLs.

## Verify

Run `node scripts/coverage.mjs` with Node.js 22 and commit any refreshed coverage
badge. GitHub Actions runs the tests and checks the badge on every push.
