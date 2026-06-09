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

const GOALS = [
  'Completely change my look',
  'Experiment before committing',
  'Find my personal style',
  'Create content for social media',
];

interface Props {
  role: GenderRole;
  onFinish: (goal: string) => void;
  /** Overrides for the step badge/progress (role-switch renumbers to /04). */
  stepNumber?: number;
  stepTotal?: number;
}

function GoalItem({
  goal,
  active,
  rgb,
  accent,
  onPress,
}: {
  goal: string;
  active: boolean;
  rgb: string;
  accent: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      style={[
        styles.goalItem,
        anim,
        {
          borderColor: active ? accent : `rgba(${rgb},0.20)`,
          backgroundColor: active ? `rgba(${rgb},0.22)` : `rgba(${rgb},0.07)`,
          shadowColor: accent,
          shadowOpacity: active ? 0.35 : 0,
          shadowRadius: 10,
        },
      ]}
      onPressIn={() => { scale.value = withSpring(0.97); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
    >
      <View style={[
        styles.radio,
        {
          borderColor: active ? accent : `rgba(${rgb},0.38)`,
          backgroundColor: active ? accent : 'transparent',
        },
      ]} />
      <Text style={[
        styles.goalText,
        { color: active ? T.textPrimary : T.textSecondary, fontWeight: active ? '500' : '400' },
      ]}>
        {goal}
      </Text>
    </AnimatedPressable>
  );
}

export function GoalStep({ role, onFinish, stepNumber = 5, stepTotal = 5 }: Props) {
  const [sel, setSel] = useState<number | null>(null);
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="goalGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="goalGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.40} fill="url(#goalGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.36} fill="url(#goalGlow2)" />
      </Svg>

      <View style={styles.meta}>
        <StepBadge step={stepNumber} total={stepTotal} />
      </View>
      <View style={styles.progress}>
        <MNMProgressBar step={stepNumber} total={stepTotal} role={role} />
      </View>

      <Animated.View style={styles.cardWrap} entering={FadeInDown.duration(450).easing(Easing.out(Easing.cubic))}>
        <GlassCard role={role} style={styles.card}>
          <SectionLabel role={role} sub="We'll personalize everything around your goal">
            What do you want to achieve?
          </SectionLabel>
          <GoldDivider />

          <View style={styles.goalList}>
            {GOALS.map((g, i) => (
              <GoalItem
                key={i}
                goal={g}
                active={sel === i}
                rgb={rgb}
                accent={tok.accent}
                onPress={() => setSel(sel === i ? null : i)}
              />
            ))}
          </View>

          <View style={styles.spacer} />

          <View style={styles.ctaGroup}>
            <GoldDivider />
            <RoleGlowButton
              role={role}
              label="START YOUR GLOW UP ✦"
              onPress={() => {
                if (sel !== null) onFinish(GOALS[sel]);
              }}
              disabled={sel === null}
            />
            <Text style={styles.freeNote}>Free · No credit card required</Text>
          </View>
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
  goalList: {
    gap: 8,
  },
  goalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
  },
  radio: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 2,
    flexShrink: 0,
  },
  goalText: {
    fontFamily: 'Inter',
    fontSize: 14,
    flex: 1,
  },
  spacer: {
    flex: 1,
  },
  ctaGroup: {
    gap: 10,
  },
  freeNote: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});
