import React, { useEffect, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Rect, RadialGradient, Stop } from 'react-native-svg';

import { GoldDivider, MNMLogo, RoleGlowButton, RoleGlowOverlay } from '@/components/ui/MNM';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props {
  onSelect: (role: GenderRole) => void;
}

export function RoleStep({ onSelect }: Props) {
  const [chosen, setChosen] = useState<GenderRole | null>(null);
  const ctaScale = useSharedValue(1);
  const madameScale = useSharedValue(1);
  const monsieurScale = useSharedValue(1);
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, []);

  const ctaAnim = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));
  const madameAnim = useAnimatedStyle(() => ({
    transform: [{ scale: madameScale.value }],
  }));
  const monsieurAnim = useAnimatedStyle(() => ({
    transform: [{ scale: monsieurScale.value }],
  }));
  const pulseAnim = useAnimatedStyle(() => ({
    opacity: 0.3 + pulse.value * 0.5,
  }));

  return (
    <View style={styles.screen}>
      {/* Radial glows SVG overlay */}
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="glowMadameTopLeft" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(232,77,216,0.70)" />
            <Stop offset="35%" stopColor="rgba(232,77,216,0.20)" />
            <Stop offset="75%" stopColor="rgba(232,77,216,0)" />
          </RadialGradient>
          <RadialGradient id="glowMonsieurTopRight" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(34,193,245,0.60)" />
            <Stop offset="35%" stopColor="rgba(34,193,245,0.18)" />
            <Stop offset="75%" stopColor="rgba(34,193,245,0)" />
          </RadialGradient>
          <RadialGradient id="glowNavyBottomLeft" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(61,122,238,0.55)" />
            <Stop offset="35%" stopColor="rgba(61,122,238,0.16)" />
            <Stop offset="75%" stopColor="rgba(61,122,238,0)" />
          </RadialGradient>
          <RadialGradient id="glowViolaBottomRight" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(169,108,245,0.65)" />
            <Stop offset="35%" stopColor="rgba(169,108,245,0.19)" />
            <Stop offset="75%" stopColor="rgba(169,108,245,0)" />
          </RadialGradient>
          <RadialGradient id="centerGoldGlow" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(234,200,74,0.08)" />
            <Stop offset="100%" stopColor="rgba(234,200,74,0)" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={0} cy={0} rx={SW * 0.70} ry={SH * 0.38} fill="url(#glowMadameTopLeft)" />
        <Ellipse cx={SW} cy={0} rx={SW * 0.70} ry={SH * 0.38} fill="url(#glowMonsieurTopRight)" />
        <Ellipse cx={0} cy={SH} rx={SW * 0.62} ry={SH * 0.34} fill="url(#glowNavyBottomLeft)" />
        <Ellipse cx={SW} cy={SH} rx={SW * 0.62} ry={SH * 0.34} fill="url(#glowViolaBottomRight)" />
        <Circle cx={SW / 2} cy={SH * 0.38} r={170} fill="url(#centerGoldGlow)" />
      </Svg>

      {/* Header */}
      <View style={styles.header}>
        <MNMLogo size={26} center />
        <Text style={styles.headerSub}>Choose your universe</Text>
      </View>

      <View style={styles.dividerWrap}>
        <GoldDivider />
      </View>

      {/* Cards */}
      <View style={styles.cards}>
        {/* MADAME */}
        <AnimatedPressable
          style={[
            styles.card,
            madameAnim,
            {
              borderColor: chosen === 'madame' ? T.gold : 'rgba(234,200,74,0.28)',
              borderWidth: chosen === 'madame' ? 2 : 1.5,
              shadowColor: '#E84DD8',
              shadowOpacity: chosen === 'madame' ? 0.55 : 0.20,
              shadowRadius: chosen === 'madame' ? 28 : 14,
            },
          ]}
          onPressIn={() => { madameScale.value = withSpring(0.96); }}
          onPressOut={() => { madameScale.value = withSpring(1); }}
          onPress={() => setChosen(chosen === 'madame' ? null : 'madame')}
        >
          <RoleGlowOverlay role="madame" borderRadius={24} intensity={chosen === 'madame' ? 'active' : 'idle'} diagonal />
          {/* Top gradient bar */}
          <View style={[styles.cardTopBar, { backgroundColor: T.madame.accent }]} />

          {/* Symbol circle */}
          <View style={[
            styles.symbolCircle,
            {
              backgroundColor: chosen === 'madame' ? T.madame.accent : 'rgba(232,77,216,0.16)',
              borderColor: chosen === 'madame' ? 'rgba(234,200,74,0.7)' : 'rgba(232,77,216,0.40)',
              shadowColor: '#E84DD8',
              shadowOpacity: chosen === 'madame' ? 0.6 : 0,
              shadowRadius: 16,
            },
          ]}>
            <Text style={styles.symbolText}>♀</Text>
          </View>

          <Text style={[styles.cardTitle, { opacity: chosen === 'madame' ? 1 : 0.85 }]}>
            MADAME
          </Text>
          <Text style={styles.cardSub}>Your style,{'\n'}reinvented</Text>

          {chosen === 'madame' && (
            <View style={styles.checkBadge}>
              <Text style={styles.checkText}>✓</Text>
            </View>
          )}
        </AnimatedPressable>

        {/* MONSIEUR */}
        <AnimatedPressable
          style={[
            styles.card,
            monsieurAnim,
            {
              borderColor: chosen === 'monsieur' ? T.gold : 'rgba(234,200,74,0.28)',
              borderWidth: chosen === 'monsieur' ? 2 : 1.5,
              shadowColor: '#22C1F5',
              shadowOpacity: chosen === 'monsieur' ? 0.55 : 0.20,
              shadowRadius: chosen === 'monsieur' ? 28 : 14,
            },
          ]}
          onPressIn={() => { monsieurScale.value = withSpring(0.96); }}
          onPressOut={() => { monsieurScale.value = withSpring(1); }}
          onPress={() => setChosen(chosen === 'monsieur' ? null : 'monsieur')}
        >
          <RoleGlowOverlay role="monsieur" borderRadius={24} intensity={chosen === 'monsieur' ? 'active' : 'idle'} diagonal />
          <View style={[styles.cardTopBar, { backgroundColor: T.monsieur.accent }]} />

          <View style={[
            styles.symbolCircle,
            {
              backgroundColor: chosen === 'monsieur' ? T.monsieur.accent : 'rgba(34,193,245,0.16)',
              borderColor: chosen === 'monsieur' ? 'rgba(234,200,74,0.7)' : 'rgba(34,193,245,0.40)',
              shadowColor: '#22C1F5',
              shadowOpacity: chosen === 'monsieur' ? 0.6 : 0,
              shadowRadius: 16,
            },
          ]}>
            <Text style={styles.symbolText}>♂</Text>
          </View>

          <Text style={[styles.cardTitle, { opacity: chosen === 'monsieur' ? 1 : 0.85 }]}>
            MONSIEUR
          </Text>
          <Text style={styles.cardSub}>Your style,{'\n'}reinvented</Text>

          {chosen === 'monsieur' && (
            <View style={styles.checkBadge}>
              <Text style={styles.checkText}>✓</Text>
            </View>
          )}
        </AnimatedPressable>
      </View>

      {/* Bottom CTA */}
      <View style={styles.bottom}>
        {chosen ? (
          <RoleGlowButton
            role={chosen}
            label={`ENTER AS ${chosen === 'madame' ? 'MADAME' : 'MONSIEUR'} →`}
            onPress={() => onSelect(chosen)}
          />
        ) : (
          <View style={styles.hintRow}>
            <Animated.View style={[styles.hintDot, pulseAnim]} />
            <Text style={styles.hintText}>Tap a card to choose</Text>
            <Animated.View style={[styles.hintDot, pulseAnim]} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
    overflow: 'hidden',
  },
  header: {
    marginTop: 88,
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  headerSub: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  dividerWrap: {
    marginTop: 20,
  },
  cards: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 22,
    gap: 12,
  },
  card: {
    flex: 1,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 28,
    paddingHorizontal: 14,
    position: 'relative',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  cardTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    zIndex: 1,
  },
  symbolCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    zIndex: 2,
  },
  symbolText: {
    fontSize: 30,
    color: '#fff',
  },
  cardTitle: {
    fontFamily: 'Georgia',
    fontWeight: '700',
    fontSize: 17,
    letterSpacing: 2.5,
    color: '#fff',
    zIndex: 2,
  },
  cardSub: {
    fontFamily: 'Inter',
    fontSize: 11,
    lineHeight: 18,
    color: T.textSecondary,
    textAlign: 'center',
    letterSpacing: 0.3,
    zIndex: 2,
  },
  checkBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: T.gold,
    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    zIndex: 2,
  },
  checkText: {
    fontSize: 14,
    color: '#0D0A1E',
    fontWeight: '700',
  },
  bottom: {
    paddingHorizontal: 28,
    paddingBottom: 72,
    paddingTop: 16,
  },
  ctaButton: {
    height: 60,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: T.madame.accent,
    shadowColor: T.gold,
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  ctaText: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontWeight: '700',
    fontSize: 16,
    color: '#fff',
    letterSpacing: 1,
  },
  hintRow: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  hintDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: T.gold,
    opacity: 0.5,
  },
  hintText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
    letterSpacing: 0.5,
  },
});
