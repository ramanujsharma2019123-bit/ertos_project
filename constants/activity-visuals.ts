import type { ActivityState } from '@/hooks/use-fitness-tracker';

export type ActivityVisual = {
  key: ActivityState;
  label: string;
  emoji: string;
  color: string;
  colorB: string;
  bpm: number;
  tagline: string;
  calories: number;
};

export const ACTIVITY_VISUALS: Record<ActivityState, ActivityVisual> = {
  standing: {
    key: 'standing',
    label: 'Standing',
    emoji: '🧍',
    color: '#00E5FF',
    colorB: '#0091EA',
    bpm: 72,
    tagline: 'Grounded',
    calories: 1.2,
  },
  walking: {
    key: 'walking',
    label: 'Walking',
    emoji: '🚶',
    color: '#76FF03',
    colorB: '#33CC00',
    bpm: 95,
    tagline: 'In Motion',
    calories: 4.5,
  },
  running: {
    key: 'running',
    label: 'Running',
    emoji: '🏃',
    color: '#FF6D00',
    colorB: '#FF3D00',
    bpm: 145,
    tagline: 'Full Speed',
    calories: 11.2,
  },
  'climbing stairs': {
    key: 'climbing stairs',
    label: 'Climbing',
    emoji: '🧗',
    color: '#FF1744',
    colorB: '#D50000',
    bpm: 160,
    tagline: 'Ascending',
    calories: 13.8,
  },
};

export function getActivityVisual(activity: ActivityState) {
  return ACTIVITY_VISUALS[activity];
}
