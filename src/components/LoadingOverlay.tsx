import React from 'react';
import { ActivityIndicator, Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');

export function LoadingOverlay({
  visible,
  message = 'Generating...',
  role = 'madame',
}: {
  visible: boolean;
  message?: string;
  role?: GenderRole;
}) {
  if (!visible) return null;

  const accentColor = T[role].accent;

  return (
    <Animated.View
      style={styles.overlay}
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
    >
      <View style={styles.content}>
        <ActivityIndicator
          size="large"
          color={accentColor}
          style={styles.spinner}
        />
        <Text style={[styles.message, { color: T.textPrimary }]}>
          {message}
        </Text>
        <Text style={[styles.subtext, { color: T.textSecondary }]}>
          This may take a moment...
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13,10,30,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  content: {
    alignItems: 'center',
    gap: 16,
  },
  spinner: {
    marginBottom: 8,
  },
  message: {
    fontFamily: 'Inter',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  subtext: {
    fontFamily: 'Inter',
    fontSize: 12,
    textAlign: 'center',
  },
});
