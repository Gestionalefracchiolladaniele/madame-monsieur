import React, { useState } from 'react';
import { Dimensions, Image, Text, View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { T } from '@/lib/tokens';

const { width: SW } = Dimensions.get('window');

const KNOB = 44; // diameter of the centre knob

export function BeforeAfterSlider({
  before,
  after,
  height = 400,
  initialPosition = 0.5,
}: {
  before: string;
  after: string;
  height?: number;
  initialPosition?: number;
}) {
  const [containerWidth, setContainerWidth] = useState(SW - 36);
  const position = useSharedValue(initialPosition * containerWidth);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      const newPos = Math.max(0, Math.min(e.x, containerWidth));
      position.value = newPos;
    })
    .runOnJS(false);

  const clipStyle = useAnimatedStyle(() => ({
    width: position.value,
  }));

  // Centre the 2px line (and the knob) exactly on the touch position.
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value - 1 }],
  }));
  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value - KNOB / 2 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.container, { height, width: SW - 36 }]}
        onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
      >
        {/* After image (background) */}
        <Image
          source={{ uri: after }}
          style={[styles.image, { width: containerWidth, height }]}
        />

        {/* Before image (foreground with clipping) */}
        <Animated.View style={[styles.beforeWrap, clipStyle, { height }]}>
          <Image
            source={{ uri: before }}
            style={[styles.image, { width: containerWidth, height }]}
          />
        </Animated.View>

        {/* Divider line — thin, with a soft gold glow */}
        <Animated.View style={[styles.line, lineStyle]} pointerEvents="none" />

        {/* M&M centred on the line — no border, just the mark */}
        <Animated.View
          style={[styles.knob, { top: height / 2 - KNOB / 2 }, knobStyle]}
          pointerEvents="none"
        >
          <Text style={styles.knobLabel}>
            <Text style={styles.knobMadame}>M</Text>
            <Text style={styles.knobAmp}>&</Text>
            <Text style={styles.knobMonsieur}>M</Text>
          </Text>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: T.surface,
  },
  image: {
    resizeMode: 'cover',
  },
  beforeWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  line: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.9)',
    shadowColor: T.gold,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  knob: {
    position: 'absolute',
    left: 0,
    width: KNOB,
    height: KNOB,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobLabel: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  knobMadame: {
    color: T.madame.accent,
  },
  knobAmp: {
    color: T.gold,
  },
  knobMonsieur: {
    color: T.monsieur.accent,
  },
});
