import { useEffect, useMemo, useRef, useState } from 'react';
import { Accelerometer, Barometer, Pedometer } from 'expo-sensors';

import { KalmanFilter } from '@/utils/kalman-filter';
import { classifyActivity } from '@/utils/svm-classifier';

export type ActivityState = 'standing' | 'walking' | 'running' | 'climbing stairs';

export type ActivityEvent = {
  id: string;
  activity: ActivityState;
  startedAt: string;
  stepCount: number;
};

type SensorFlags = {
  pedometer: boolean;
  accelerometer: boolean;
  barometer: boolean;
};

export type FitnessSnapshot = {
  activity: ActivityState;
  stepCount: number;
  cadence: number;
  currentTime: string;
  activitySince: string;
  timeline: ActivityEvent[];
  sensorFlags: SensorFlags;
  altitudeTrend: number;
  /** Raw OvR decision scores from the SVM for every activity class. */
  svmScores: Record<ActivityState, number>;
  /** Normalised confidence in the top-predicted class (0–1). */
  svmConfidence: number;
};

const FALLBACK_FLAGS: SensorFlags = {
  pedometer: false,
  accelerometer: false,
  barometer: false,
};

const DEFAULT_SVM_SCORES: Record<ActivityState, number> = {
  standing: 0,
  walking: 0,
  running: 0,
  'climbing stairs': 0,
};

const MAX_TIMELINE_ITEMS = 8;

function toMagnitude(x: number, y: number, z: number) {
  return Math.sqrt(x * x + y * y + z * z);
}

export function useFitnessTracker(): FitnessSnapshot {
  const [stepCount, setStepCount]       = useState(0);
  const [cadence, setCadence]           = useState(0);
  const [activity, setActivity]         = useState<ActivityState>('standing');
  const [currentTime, setCurrentTime]   = useState(() => new Date().toISOString());
  const [activitySince, setActivitySince] = useState(() => new Date().toISOString());
  const [timeline, setTimeline]         = useState<ActivityEvent[]>([
    { id: 'initial-standing', activity: 'standing', startedAt: new Date().toISOString(), stepCount: 0 },
  ]);
  const [sensorFlags, setSensorFlags]   = useState<SensorFlags>(FALLBACK_FLAGS);
  const [altitudeTrend, setAltitudeTrend] = useState(0);
  const [svmScores, setSvmScores]       = useState<Record<ActivityState, number>>(DEFAULT_SVM_SCORES);
  const [svmConfidence, setSvmConfidence] = useState(0);

  // ── Sensor sample buffers ─────────────────────────────────────────────────
  const stepSamplesRef     = useRef<Array<{ time: number; steps: number }>>([]);
  const accelSamplesRef    = useRef<Array<{ time: number; magnitude: number }>>([]);
  const altitudeSamplesRef = useRef<Array<{ time: number; altitude: number }>>([]);

  // ── Kalman filters (one per sensor stream) ────────────────────────────────
  // Accelerometer magnitude: Q=0.1 (track real motion quickly), R=0.05 (moderate noise)
  const motionKalmanRef   = useRef(new KalmanFilter(1.0, 0.1, 0.05));
  // Barometric altitude: Q=0.001 (altitude changes slowly), R=0.5 (barometer is noisy)
  const altKalmanRef      = useRef(new KalmanFilter(0.0, 0.001, 0.5));

  // ── Activity ref (no re-render on every evaluation tick) ─────────────────
  const activityRef      = useRef<ActivityState>('standing');
  const activitySinceRef = useRef(new Date().toISOString());

  // ── Clock ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const clockTimer = setInterval(() => setCurrentTime(new Date().toISOString()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // ── Sensor setup ──────────────────────────────────────────────────────────
  useEffect(() => {
    let pedometerSubscription:    { remove: () => void } | null = null;
    let accelerometerSubscription: { remove: () => void } | null = null;
    let barometerSubscription:    { remove: () => void } | null = null;
    let isMounted = true;

    const configureSensors = async () => {
      const [pedometerAvailable, accelerometerAvailable, barometerAvailable] = await Promise.all([
        Pedometer.isAvailableAsync().catch(() => false),
        Accelerometer.isAvailableAsync().catch(() => false),
        Barometer.isAvailableAsync().catch(() => false),
      ]);

      const pedometerPermission = pedometerAvailable
        ? await Pedometer.requestPermissionsAsync().catch(() => ({ granted: false }))
        : { granted: false };
      const pedometerReady = pedometerAvailable && pedometerPermission.granted;

      if (!isMounted) return;

      setSensorFlags({ pedometer: pedometerReady, accelerometer: accelerometerAvailable, barometer: barometerAvailable });

      // ── Pedometer ────────────────────────────────────────────────────────
      if (pedometerReady) {
        pedometerSubscription = Pedometer.watchStepCount((result) => {
          const now = Date.now();
          const nextSteps = result.steps;
          setStepCount(nextSteps);

          const nextSamples = [...stepSamplesRef.current, { time: now, steps: nextSteps }].filter(
            (s) => now - s.time <= 30_000
          );
          stepSamplesRef.current = nextSamples;

          const baseline = nextSamples[0];
          const elapsedMin = baseline ? Math.max((now - baseline.time) / 60_000, 0.016) : 0.016;
          const stepsInWindow = baseline ? nextSteps - baseline.steps : nextSteps;
          setCadence(Math.max(0, Math.round(stepsInWindow / elapsedMin)));
        });
      }

      // ── Accelerometer — Kalman-filtered magnitude ─────────────────────
      if (accelerometerAvailable) {
        Accelerometer.setUpdateInterval(250);
        accelerometerSubscription = Accelerometer.addListener((reading) => {
          const now = Date.now();
          const rawMag = toMagnitude(reading.x, reading.y, reading.z);
          const filteredMag = motionKalmanRef.current.update(rawMag);

          accelSamplesRef.current = [
            ...accelSamplesRef.current,
            { time: now, magnitude: filteredMag },
          ].filter((s) => now - s.time <= 4_000);
        });
      }

      // ── Barometer — Kalman-filtered altitude ──────────────────────────
      if (barometerAvailable) {
        Barometer.setUpdateInterval(2_000);
        barometerSubscription = Barometer.addListener((reading) => {
          if (typeof reading.pressure !== 'number') return;

          const rawAlt = 44_330 * (1 - Math.pow(reading.pressure / 1013.25, 0.1903));
          const filteredAlt = altKalmanRef.current.update(rawAlt);
          const now = Date.now();

          const nextSamples = [...altitudeSamplesRef.current, { time: now, altitude: filteredAlt }].filter(
            (s) => now - s.time <= 12_000
          );
          altitudeSamplesRef.current = nextSamples;

          if (nextSamples.length >= 2) {
            const delta = nextSamples[nextSamples.length - 1].altitude - nextSamples[0].altitude;
            setAltitudeTrend(Number(delta.toFixed(2)));
          }
        });
      }
    };

    void configureSensors();

    return () => {
      isMounted = false;
      pedometerSubscription?.remove();
      accelerometerSubscription?.remove();
      barometerSubscription?.remove();
    };
  }, []);

  // ── SVM classification loop (750 ms) ──────────────────────────────────────
  useEffect(() => {
    const evaluationTimer = setInterval(() => {
      const now = Date.now();

      const recentAccel    = accelSamplesRef.current.filter((s) => now - s.time <= 2_500);
      const recentAltitude = altitudeSamplesRef.current.filter((s) => now - s.time <= 6_000);

      // Motion intensity: average absolute deviation from 1 g (Kalman output)
      const motionIntensity = recentAccel.length
        ? recentAccel.reduce((sum, s) => sum + Math.abs(s.magnitude - 1), 0) / recentAccel.length
        : 0;

      // Altitude trend from Kalman-smoothed barometer
      const altitudeTrendForSVM =
        recentAltitude.length >= 2
          ? recentAltitude[recentAltitude.length - 1].altitude - recentAltitude[0].altitude
          : 0;

      // ── SVM inference ─────────────────────────────────────────────────
      const result = classifyActivity({
        cadence,
        motionIntensity,
        altitudeTrend: altitudeTrendForSVM,
      });

      setSvmScores(result.scores);
      setSvmConfidence(result.confidence);

      const nextActivity = result.activity;

      if (activityRef.current !== nextActivity) {
        const startedAt = new Date().toISOString();
        activityRef.current = nextActivity;
        activitySinceRef.current = startedAt;
        setActivity(nextActivity);
        setActivitySince(startedAt);
        setTimeline((prev) =>
          [{ id: `${startedAt}-${nextActivity}`, activity: nextActivity, startedAt, stepCount }, ...prev].slice(
            0,
            MAX_TIMELINE_ITEMS
          )
        );
      }
    }, 750);

    return () => clearInterval(evaluationTimer);
  }, [cadence, stepCount]);

  return useMemo(
    () => ({
      activity,
      stepCount,
      cadence,
      currentTime,
      activitySince,
      timeline,
      sensorFlags,
      altitudeTrend,
      svmScores,
      svmConfidence,
    }),
    [activity, activitySince, altitudeTrend, cadence, currentTime, sensorFlags, stepCount, timeline, svmScores, svmConfidence]
  );
}
