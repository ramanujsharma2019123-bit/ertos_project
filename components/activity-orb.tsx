import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { type ActivityState } from '@/hooks/use-fitness-tracker';

type ActivityOrbProps = {
  activity: ActivityState;
  color: string;
  colorB: string;
  emoji: string;
  size?: number;
};

function makeOffsets(count: number, radius: number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  });
}

export function ActivityOrb({ activity, color, colorB, emoji, size = 220 }: ActivityOrbProps) {
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: activity === 'running' ? 2400 : activity === 'walking' ? 3200 : activity === 'climbing stairs' ? 1200 : 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: activity === 'running' ? 2400 : activity === 'walking' ? 3200 : activity === 'climbing stairs' ? 1200 : 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: activity === 'running' ? 8000 : activity === 'walking' ? 12000 : activity === 'climbing stairs' ? 4200 : 6800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    pulseLoop.start();
    spinLoop.start();
    shimmerLoop.start();

    return () => {
      pulseLoop.stop();
      spinLoop.stop();
      shimmerLoop.stop();
      pulse.stopAnimation();
      spin.stopAnimation();
      shimmer.stopAnimation();
      pulse.setValue(0);
      spin.setValue(0);
      shimmer.setValue(0);
    };
  }, [activity, pulse, shimmer, spin]);

  const orbitOffsets = useMemo(() => makeOffsets(activity === 'standing' ? 10 : activity === 'running' ? 14 : 12, size * 0.27), [activity, size]);

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.08],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.28, 0.06],
  });
  const coreScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.98, activity === 'running' ? 1.08 : 1.03],
  });
  const shimmerOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.15, 0.35],
  });
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const reverseRotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  return (
    <View style={[styles.shell, { width: size, height: size, borderColor: `${color}30` }]}>
      <Animated.View
        style={[
          styles.outerGlow,
          {
            width: size * 0.94,
            height: size * 0.94,
            borderRadius: size,
            backgroundColor: `${color}14`,
            transform: [{ scale: ringScale }],
            opacity: ringOpacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.outerRing,
          {
            width: size * 0.82,
            height: size * 0.82,
            borderRadius: size,
            borderColor: `${color}55`,
            transform: [{ rotate }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.midRing,
          {
            width: size * 0.68,
            height: size * 0.68,
            borderRadius: size,
            borderColor: `${colorB}55`,
            transform: [{ rotate: reverseRotate }],
          },
        ]}
      />

      <View style={[styles.core, { width: size * 0.56, height: size * 0.56, borderRadius: size, borderColor: `${color}60` }]}>
        <Animated.View
          style={[
            styles.coreFill,
            {
              backgroundColor: `${color}18`,
              transform: [{ scale: coreScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.coreHalo,
            {
              backgroundColor: `${colorB}20`,
              opacity: shimmerOpacity,
            },
          ]}
        />
        <ThemedText style={styles.emoji}>{emoji}</ThemedText>
      </View>

      <Animated.View style={[styles.orbitLayer, { transform: [{ rotate }] }]}>
        {orbitOffsets.map((offset, index) => (
          <View
            key={`${activity}-${index}`}
            style={[
              styles.particle,
              {
                left: size / 2 + offset.x - 4,
                top: size / 2 + offset.y - 4,
                width: index % 3 === 0 ? 8 : 5,
                height: index % 3 === 0 ? 8 : 5,
                borderRadius: 999,
                backgroundColor: index % 2 === 0 ? `${color}aa` : `${colorB}88`,
                opacity: activity === 'standing' ? 0.55 : activity === 'running' ? 0.85 : 0.7,
              },
            ]}
          />
        ))}
      </Animated.View>

      {activity === 'walking' ? (
        <Animated.View style={[styles.pathStrip, { transform: [{ translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [6, -6] }) }] }]}>
          <View style={[styles.pathLine, { backgroundColor: `${color}20` }]} />
          <View style={[styles.pathDot, { backgroundColor: color }]} />
          <View style={[styles.pathDot, { backgroundColor: colorB }]} />
          <View style={[styles.pathDot, { backgroundColor: color }]} />
        </Animated.View>
      ) : null}

      {activity === 'running' ? (
        <Animated.View style={[styles.burstLayer, { transform: [{ rotate }] }]}>
          {Array.from({ length: 12 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.burstLine,
                {
                  backgroundColor: index % 2 === 0 ? `${color}90` : `${colorB}90`,
                  transform: [{ rotate: `${index * 30}deg` }, { translateY: -size * 0.32 }],
                },
              ]}
            />
          ))}
        </Animated.View>
      ) : null}

      {activity === 'climbing stairs' ? (
        <View style={styles.chevronStack}>
          {Array.from({ length: 4 }, (_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.chevron,
                {
                  borderColor: index % 2 === 0 ? `${color}aa` : `${colorB}aa`,
                  opacity: shimmer.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.2 + index * 0.05, 0.6 - index * 0.08],
                  }),
                  transform: [
                    {
                      translateY: shimmer.interpolate({
                        inputRange: [0, 1],
                        outputRange: [index * 12, index * 12 - 8],
                      }),
                    },
                    { rotate: '45deg' },
                  ],
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    backgroundColor: '#09111f',
    overflow: 'hidden',
  },
  outerGlow: {
    position: 'absolute',
  },
  outerRing: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  midRing: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  core: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    backgroundColor: '#07101b',
    overflow: 'hidden',
  },
  coreFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
  },
  coreHalo: {
    position: 'absolute',
    width: '72%',
    height: '72%',
    borderRadius: 999,
  },
  emoji: {
    fontSize: 52,
  },
  orbitLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  particle: {
    position: 'absolute',
  },
  pathStrip: {
    position: 'absolute',
    width: '24%',
    height: '72%',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  pathLine: {
    position: 'absolute',
    width: 20,
    height: '100%',
    borderRadius: 999,
  },
  pathDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  burstLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstLine: {
    position: 'absolute',
    width: 2,
    height: 24,
    borderRadius: 999,
  },
  chevronStack: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
});
