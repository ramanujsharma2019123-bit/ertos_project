import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getActivityVisual } from '@/constants/activity-visuals';
import { useFitnessTrackerContext } from '@/components/fitness-tracker-provider';
import type { ActivityState } from '@/hooks/use-fitness-tracker';

const ACTIVITIES: ActivityState[] = ['standing', 'walking', 'running', 'climbing stairs'];

function explainActivity(activity: string) {
  switch (activity) {
    case 'walking':
      return 'Walking is classified by moderate cadence and motion intensity with no altitude gain.';
    case 'running':
      return 'Running is detected when the cadence–motion interaction term spikes in the SVM feature space.';
    case 'climbing stairs':
      return 'Climbing combines positive altitude drift (Kalman-filtered barometer) with active step cadence.';
    default:
      return 'Standing scores highest when both Kalman-filtered motion and cadence stay near zero.';
  }
}

/** Map a raw OvR SVM score to an approximate 0–1 signal for display. */
function scoreToBar(score: number): number {
  // Sigmoid-like transform: center at 0, saturate at ±4
  return Math.min(Math.max((score + 4) / 8, 0), 1);
}

export default function InsightsScreen() {
  const snapshot = useFitnessTrackerContext();
  const visual = getActivityVisual(snapshot.activity);
  const confidencePct = Math.round(snapshot.svmConfidence * 100);

  const summaryCards = [
    { label: 'State',          value: visual.label },
    { label: 'Cadence',        value: `${snapshot.cadence} spm` },
    { label: 'Altitude drift', value: `${snapshot.altitudeTrend.toFixed(1)} m` },
    { label: 'Confidence',     value: `${confidencePct}%` },
  ];

  return (
    <ThemedView style={styles.screen}>
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />

      {/* ── Hero ── */}
      <ThemedView style={styles.heroCard}>
        <ThemedText style={styles.eyebrow}>Insights</ThemedText>
        <View style={styles.heroLine}>
          <ThemedText style={styles.heroEmoji}>{visual.emoji}</ThemedText>
          <ThemedText type="title" style={styles.heroTitle}>
            {visual.label}
          </ThemedText>
        </View>
        <ThemedText style={styles.heroBody}>{explainActivity(snapshot.activity)}</ThemedText>
      </ThemedView>

      {/* ── Summary metrics ── */}
      <View style={styles.cardGrid}>
        {summaryCards.map((card) => (
          <ThemedView key={card.label} style={styles.metricCard}>
            <ThemedText style={styles.metricLabel}>{card.label}</ThemedText>
            <ThemedText style={[styles.metricValue, { color: visual.color }]}>{card.value}</ThemedText>
          </ThemedView>
        ))}
      </View>

      {/* ── SVM Score Breakdown ── */}
      <ThemedView style={styles.svmCard}>
        <View style={styles.svmHeader}>
          <ThemedText style={styles.svmTitle}>SVM Classifier</ThemedText>
          <View style={styles.badge}>
            <ThemedText style={styles.badgeText}>Linear · OvR</ThemedText>
          </View>
        </View>
        <ThemedText style={styles.svmSubtitle}>
          Per-class decision scores — Kalman-filtered features
        </ThemedText>

        {ACTIVITIES.map((act) => {
          const score = snapshot.svmScores?.[act] ?? 0;
          const barWidth = scoreToBar(score);
          const isActive = act === snapshot.activity;
          const actVisual = getActivityVisual(act);

          return (
            <View key={act} style={styles.scoreRow}>
              <ThemedText style={[styles.scoreLabel, isActive && { color: actVisual.color }]}>
                {actVisual.emoji} {actVisual.label}
              </ThemedText>
              <View style={styles.scoreBarTrack}>
                <View
                  style={[
                    styles.scoreBarFill,
                    { width: `${Math.round(barWidth * 100)}%`, backgroundColor: isActive ? actVisual.color : '#2a3450' },
                  ]}
                />
              </View>
              <ThemedText style={[styles.scoreNum, isActive && { color: actVisual.color }]}>
                {score.toFixed(2)}
              </ThemedText>
            </View>
          );
        })}
      </ThemedView>

      {/* ── Detection notes ── */}
      <ThemedView style={styles.noteCard}>
        <ThemedText style={styles.noteTitle}>Detection Stack</ThemedText>
        <ThemedText style={styles.noteBody}>
          Raw accelerometer and barometer readings are smoothed with independent 1D Kalman filters before
          being passed to the SVM. The classifier uses four features: normalised cadence, motion intensity,
          altitude trend, and their interaction term.
        </ThemedText>
        <ThemedText style={styles.noteBody}>
          When the barometer is unavailable the altitude feature collapses to zero, reducing stair-climbing
          detection accuracy but leaving the other three classes unaffected.
        </ThemedText>
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
    gap: 14,
    backgroundColor: '#050812',
  },
  glowTop: {
    position: 'absolute',
    top: 40,
    left: -70,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: '#00d1ff',
    opacity: 0.12,
  },
  glowBottom: {
    position: 'absolute',
    right: -60,
    bottom: 140,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: '#123cff',
    opacity: 0.12,
  },
  heroCard: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 10,
  },
  eyebrow: {
    color: '#64748c',
    textTransform: 'uppercase',
    letterSpacing: 2.2,
    fontSize: 10,
  },
  heroLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroEmoji: {
    fontSize: 26,
  },
  heroTitle: {
    color: '#f7fbff',
    fontSize: 30,
  },
  heroBody: {
    color: '#8b9cb8',
    fontSize: 15,
    lineHeight: 22,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    width: '47%',
    borderRadius: 20,
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 8,
  },
  metricLabel: {
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: '#64748c',
  },
  metricValue: {
    fontSize: 22,
  },
  // ── SVM card ──
  svmCard: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  svmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  svmTitle: {
    fontSize: 18,
    color: '#f5f8ff',
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(99,102,241,0.25)',
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.4)',
  },
  badgeText: {
    fontSize: 10,
    color: '#a5b4fc',
    letterSpacing: 0.8,
  },
  svmSubtitle: {
    fontSize: 12,
    color: '#64748c',
    marginTop: -4,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scoreLabel: {
    width: 90,
    fontSize: 13,
    color: '#8b9cb8',
  },
  scoreBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#111827',
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  scoreNum: {
    width: 42,
    textAlign: 'right',
    fontSize: 12,
    color: '#64748c',
  },
  // ── Note card ──
  noteCard: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 10,
  },
  noteTitle: {
    fontSize: 18,
    color: '#f5f8ff',
  },
  noteBody: {
    color: '#8b9cb8',
    lineHeight: 22,
    fontSize: 15,
  },
});
