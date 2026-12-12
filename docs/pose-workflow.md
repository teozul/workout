# Author an exercise demonstration

The app draws an original figure from joint coordinates. Use your own recording,
a live demonstration, or written movement notes to identify the poses. Keep the
reference media out of the project. The editor only works with the joint
coordinates and captions.

## Draft the poses

1. Write the setup, action, and return cues for the movement. For a hold, choose
   the setup and the held position, or just the held position when it is clear.
2. From the project root, run `npm run dev`. Open
   [the pose editor](../scripts/pose-editor.html) from the local Vite server.
   This development-only page is not part of the production site. Choose a
   starting exercise with a similar body position and select **Load as draft**.
   Enter the new exercise ID. Keep the existing ID when revising a demo.
3. Choose one view for the sequence. Front views show side-to-side movement and
   stance width. Side views show hinges and how limbs move forward or back.
   Mat, seated, and wall views include their support surfaces.
4. Drag a joint, or select it and edit its X and Y coordinates. Select **Duplicate
   pose** to insert the next step after the current one. Give each pose a short cue
   that describes what the user should do at that point.
5. Set the loop length in milliseconds and select **Play loop**. Use zero for a
   hold or a sequence that should be viewed one pose at a time. The last pose
   blends back into the first on a loop. Add a pose between two steps if the
   interpolation hides how the user gets from one to the other.

## Add it to the workout

- Copy **Pose definition** into [src/poses.ts](../src/poses.ts) in the exercise
  catalog. For a revision, replace the existing definition. Drafts stay in the
  editor until you copy them.
- Add the same ID, instructions, and focus tags to
  [src/exercises.ts](../src/exercises.ts). Add the ID to a section in
  [src/tracks.ts](../src/tracks.ts).

## Review it

- Compare each caption to the visible pose. Check who bears weight, which
  joints bend, whether feet should stay planted, and how the two sides alternate.
- In the workout player, check the complete loop at normal and half speed. Check
  the step-by-step view on a narrow screen. The important change should be clear
  even when you pause at an individual pose.
- Run `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`.
  The tests cover catalog IDs, pose geometry, loop interpolation, and player
  controls.
