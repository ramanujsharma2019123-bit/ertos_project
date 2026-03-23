
import type { ActivityState } from '@/hooks/use-fitness-tracker';

export type SVMFeatures = {
  cadence: number;
  motionIntensity: number;
  altitudeTrend: number;
};

export type SVMResult = {
  activity: ActivityState;
  scores: Record<ActivityState, number>;
  confidence: number;
};

const SVM_WEIGHTS: Record<ActivityState, { w: [number, number, number, number]; b: number }> = {
  standing:          { w: [-2,  -5,  0,   0], b:  0.3 },
  walking:           { w: [ 2,   3,  0,  -2], b:  0.0 },
  running:           { w: [ 1,   8,  0,   6], b: -1.4 },
  'climbing stairs': { w: [ 1,   2,  6,   0], b: -0.5 },
};

function extractFeatures(f: SVMFeatures): [number, number, number, number] {
  const cadenceNorm = Math.min(f.cadence / 90, 1.0);
  const motionNorm  = Math.min(Math.max(f.motionIntensity, 0), 1.0);
  const altNorm     = Math.min(Math.max(f.altitudeTrend / 3.0, -1), 1);
  const interaction = cadenceNorm * motionNorm;
  return [cadenceNorm, motionNorm, altNorm, interaction];
}

function dot(w: [number, number, number, number], x: [number, number, number, number]): number {
  return w[0] * x[0] + w[1] * x[1] + w[2] * x[2] + w[3] * x[3];
}

const ACTIVITIES: ActivityState[] = ['standing', 'walking', 'running', 'climbing stairs'];

export function classifyActivity(features: SVMFeatures): SVMResult {
  const fv = extractFeatures(features);

  const scores = {} as Record<ActivityState, number>;
  for (const activity of ACTIVITIES) {
    const { w, b } = SVM_WEIGHTS[activity];
    scores[activity] = dot(w, fv) + b;
  }

  let bestActivity: ActivityState = 'standing';
  let bestScore = -Infinity;
  let secondScore = -Infinity;

  for (const activity of ACTIVITIES) {
    const s = scores[activity];
    if (s > bestScore) {
      secondScore = bestScore;
      bestScore = s;
      bestActivity = activity;
    } else if (s > secondScore) {
      secondScore = s;
    }
  }

  const confidence = Math.min(Math.max((bestScore - secondScore) / 3.0, 0), 1);

  return { activity: bestActivity, scores, confidence };
}
