import React, { useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import {
  GlassCard,
  GoldDivider,
  MNMProgressBar,
  RoleGlowButton,
  SectionLabel,
  StepBadge,
} from '@/components/ui/MNM';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const STYLES = [
  { icon: '🌿', label: 'Natural & Minimal' },
  { icon: '⚡', label: 'Bold & Statement' },
  { icon: '👑', label: 'Classic & Elegant' },
  { icon: '🏙️', label: 'Streetwear & Urban' },
];

interface Props {
  role: GenderRole;
  onNext: (style: string) => void;
  /** Overrides for the step badge/progress (role-switch renumbers to /04). */
  stepNumber?: number;
  stepTotal?: number;
}

function AnimCard({
  active,
  rgb,
  accent,
  onPress,
  children,
  style,
}: {
  active: boolean;
  rgb: string;
  accent: string;
  onPress: () => void;
  children: React.ReactNode;
  style: any;
}) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      style={[
        style,
        anim,
        {
          borderColor: active ? accent : `rgba(${rgb},0.25)`,
          backgroundColor: active ? `rgba(${rgb},0.26)` : `rgba(${rgb},0.08)`,
          shadowColor: accent,
          shadowOpacity: active ? 0.42 : 0,
          shadowRadius: 14,
        },
      ]}
      onPressIn={() => { scale.value = withSpring(0.95); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
    >
      {children}
    </AnimatedPressable>
  );
}

export function StyleStep({ role, onNext, stepNumber = 4, stepTotal = 5 }: Props) {
  const [sel, setSel] = useState<number | null>(null);
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const selectedLabel = sel === 99 ? 'Discover my style' : sel !== null ? STYLES[sel].label : null;

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="stGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="stGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.40} fill="url(#stGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.36} fill="url(#stGlow2)" />
      </Svg>

      <View style={styles.meta}>
        <StepBadge step={stepNumber} total={stepTotal} />
      </View>
      <View style={styles.progress}>
        <MNMProgressBar step={stepNumber} total={stepTotal} role={role} />
      </View>

      <Animated.View style={styles.cardWrap} entering={FadeInDown.duration(450).easing(Easing.out(Easing.cubic))}>
        <GlassCard role={role} style={styles.card}>
          <SectionLabel role={role} sub="Choose what represents you most">
            How do you describe your style?
          </SectionLabel>
          <GoldDivider />

          <View style={styles.grid}>
            {STYLES.map((s, i) => {
              const active = sel === i;
              return (
                <AnimCard
                  key={i}
                  active={active}
                  rgb={rgb}
                  accent={tok.accent}
                  onPress={() => setSel(sel === i ? null : i)}
                  style={styles.styleCard}
                >
                  {active && (
                    <View style={[styles.checkDot, { backgroundColor: tok.accent }]}>
                      <Text style={styles.checkText}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.styleIcon}>{s.icon}</Text>
                  <Text style={[styles.styleLabel, { color: active ? T.textPrimary : T.textSecondary, fontWeight: active ? '600' : '400' }]}>
                    {s.label}
                  </Text>
                </AnimCard>
              );
            })}
          </View>

          <AnimCard
            active={sel === 99}
            rgb={rgb}
            accent={tok.accent}
            onPress={() => setSel(sel === 99 ? null : 99)}
            style={styles.discoverCard}
          >
            <Text style={styles.discoverIcon}>✦</Text>
            <Text style={[styles.discoverText, { color: sel === 99 ? T.textPrimary : T.textSecondary, fontWeight: sel === 99 ? '600' : '400' }]}>
              Help me discover it
            </Text>
          </AnimCard>

          <View style={styles.spacer} />
          <RoleGlowButton role={role} label="CONTINUE →" onPress={() => selectedLabel && onNext(selectedLabel)} disabled={sel === null} />
        </GlassCard>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
  },
  cardWrap: {
    flex: 1,
  },
  meta: {
    paddingTop: 16,
    paddingHorizontal: 28,
  },
  progress: {
    paddingTop: 12,
    paddingHorizontal: 28,
  },
  card: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  styleCard: {
    width: '47%',
    minHeight: 84,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 10,
    position: 'relative',
    shadowOffset: { width: 0, height: 0 },
  },
  checkDot: {
    position: 'absolute',
    top: 7,
    right: 9,
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    fontSize: 8,
    color: '#fff',
    fontWeight: '700',
  },
  styleIcon: {
    fontSize: 24,
  },
  styleLabel: {
    fontFamily: 'Inter',
    fontSize: 11,
    textAlign: 'center',
  },
  discoverCard: {
    width: '100%',
    minHeight: 60,
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  discoverIcon: {
    fontSize: 18,
    color: T.gold,
  },
  discoverText: {
    fontFamily: 'Inter',
    fontSize: 14,
  },
  spacer: {
    flex: 1,
  },
});
