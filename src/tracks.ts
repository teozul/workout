import type { Track } from './types.ts';

export const tracks: Track[] = [
  {
    id: 'full-body-circuit',
    name: 'Full-body circuit',
    settingsKey: 'motion16_settings',
    sections: [
      {
        id: 'original', label: 'Daily movement', toggle: 'includeOriginal', work: 'origWork', rest: 'origRest',
        exerciseIds: ['hops', 'waves', 'twists', 'arm_swings', 'dead_arms', 'golf_swings', 'marches', 'ballet', 'horse'],
      },
      {
        id: 'core', label: 'Core', toggle: 'includeCore', work: 'coreWork', rest: 'coreRest',
        exerciseIds: ['flutter', 'leg_drops', 'hip_raises', 'russian', 'reverse_plank', 'tai_chi_base'],
      },
      {
        id: 'ski', label: 'Legs', toggle: 'includeSki', work: 'coreWork', rest: 'skiRest',
        exerciseIds: ['split', 'lateral', 'reach'],
      },
      {
        id: 'cooldown', label: 'Cooldown', toggle: 'includeCooldown', duration: 60, restDuration: 15, recoveryBefore: 15,
        exerciseIds: ['wall_butterfly', 'legs_wall', 'butterfly_stretch'],
      },
    ],
    timing: {
      origWork: { label: 'Daily work (seconds)', values: [20, 30, 45, 60], defaultValue: 60 },
      origRest: { label: 'Daily rest (seconds)', values: [0, 10, 15, 30], defaultValue: 15 },
      coreWork: { label: 'Core and leg work (seconds)', values: [20, 30, 45, 60], defaultValue: 60 },
      coreRest: { label: 'Core rest (seconds)', values: [0, 10, 15, 20, 30], defaultValue: 15 },
      skiRest: { label: 'Leg rest (seconds)', values: [10, 15, 20, 30], defaultValue: 15 },
    },
  },
];
