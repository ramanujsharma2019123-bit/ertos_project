import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useFitnessTrackerContext } from '@/components/fitness-tracker-provider';

const activities = [
  { key: 'standing', label: 'standing' },
  { key: 'walking', label: 'walking' },
  { key: 'running', label: 'running' },
  { key: 'climbing stairs', label: 'climbing' },
] as const;

export default function TestActivityScreen() {
  const snapshot = useFitnessTrackerContext();

  return (
    <View style={styles.container}>
      {!snapshot.sensorFlags.pedometer && (
        <View style={styles.permissionBanner}>
          <Text style={styles.permissionText}>
            Step counter permission is off — climbing stairs detection needs it.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={() => Linking.openSettings()}>
            <Text style={styles.permissionButtonText}>Enable in Settings</Text>
          </TouchableOpacity>
        </View>
      )}
      <Text style={styles.title}>Current Activity</Text>
      <View style={styles.currentCard}>
        <Text style={styles.currentLabel}>Detected now</Text>
        <Text style={styles.currentValue}>
          {snapshot.activity === 'climbing stairs' ? 'climbing' : snapshot.activity}
        </Text>
      </View>

      <View style={styles.list}>
        {activities.map((activity) => {
          const isActive = snapshot.activity === activity.key;

          return (
            <View key={activity.key} style={[styles.card, isActive && styles.cardActive]}>
              <Text style={[styles.label, isActive && styles.labelActive]}>{activity.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#f4f7fb',
  },
  title: {
    marginBottom: 24,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    color: '#18212f',
  },
  currentCard: {
    marginBottom: 24,
    borderRadius: 20,
    paddingVertical: 22,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: '#18212f',
  },
  currentLabel: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#b6c2d2',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  currentValue: {
    fontSize: 34,
    fontWeight: '700',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  list: {
    gap: 12,
  },
  card: {
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d6deea',
  },
  cardActive: {
    backgroundColor: '#dcecff',
    borderColor: '#2d6cdf',
  },
  label: {
    fontSize: 22,
    fontWeight: '600',
    color: '#243244',
    textTransform: 'capitalize',
  },
  labelActive: {
    color: '#123a7a',
  },
  permissionBanner: {
    marginBottom: 20,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 18,
    backgroundColor: '#fff4e5',
    borderWidth: 1,
    borderColor: '#f5a623',
    gap: 12,
  },
  permissionText: {
    fontSize: 14,
    color: '#7a4a00',
    lineHeight: 20,
  },
  permissionButton: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f5a623',
  },
  permissionButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
