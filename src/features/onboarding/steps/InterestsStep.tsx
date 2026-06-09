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

const CHIPS = ['Hair', 'Makeup', 'Outfit', 'Skincare', 'Color', 'Tattoos', 'Eyewear', 'Everything'];

interface Props {
  role: GenderRole;
  onNext: (interests: string[]) => void;
  /** Overrides for the step badge/progress (role-switch renumbers to /04). */
  stepNumber?: number;
  stepTotal?: number;
}

function ChipBtn({
  chip,
  active,
  rgb,
  accent,
  onPress,
}: {
  chip: string;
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
        styles.chip,
        anim,
        {
          borderColor: active ? accent : `rgba(${rgb},0.28)`,
          backgroundColor: active ? `rgba(${rgb},0.28)` : `rgba(${rgb},0.08)`,
          shadowColor: accent,
          shadowOpacity: active ? 0.4 : 0,
          shadowRadius: 8,
        },
      ]}
      onPressIn={() => { scale.value = withSpring(0.92); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
    >
      <Text style={[styles.chipText, { color: active ? T.textPrimary : T.textSecondary, fontWeight: active ? '600' : '400' }]}>
        {chip}
      </Text>
    </AnimatedPressable>
  );
}

export function InterestsStep({ role, onNext, stepNumber = 3, stepTotal = 5 }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const toggle = (chip: string) => {
    const s = new Set(selected);
    if (chip === 'Everything') {
      s.clear();
      s.add('Everything');
    } else {
      s.delete('Everything');
      s.has(chip) ? s.delete(chip) : s.add(chip);
    }
    setSelected(s);
  };

  const handleNext = () => {
    onNext(Array.from(selected));
  };

  return (
    <View style={styles.screen}>
      {/* Background glows SVG */}
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="intGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="intGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.40} fill="url(#intGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.36} fill="url(#intGlow2)" />
      </Svg>

      <View style={styles.meta}>
        <StepBadge step={stepNumber} total={stepTotal} />
      </View>
      <View style={styles.progress}>
        <MNMProgressBar step={stepNumber} total={stepTotal} role={role} />
      </View>

      <Animated.View style={styles.cardWrap} entering={FadeInDown.duration(450).easing(Easing.out(Easing.cubic))}>
        <GlassCard role={role} style={styles.card}>
          <SectionLabel role={role} sub="Select everything you want to explore">
            What do you want to transform?
          </SectionLabel>
          <GoldDivider />

          <View style={styles.chips}>
            {CHIPS.map((chip) => (
              <ChipBtn
                key={chip}
                chip={chip}
                active={selected.has(chip)}
                rgb={rgb}
                accent={tok.accent}
                onPress={() => toggle(chip)}
              />
            ))}
          </View>

          {selected.size > 0 && (
            <Animated.View
              entering={FadeInDown.duration(250)}
              style={[styles.selectionInfo, { backgroundColor: `rgba(${rgb},0.14)`, borderColor: `rgba(${rgb},0.35)` }]}
            >
              <Text style={[styles.selectionText, { color: tok.accent }]}>
                {selected.size === 1 && selected.has('Everything')
                  ? '✦ We\'ll explore everything together!'
                  : `✦ ${selected.size} ${selected.size === 1 ? 'area selected' : 'areas selected'}`}
              </Text>
            </Animated.View>
          )}

          <View style={styles.spacer} />
          <RoleGlowButton role={role} label="CONTINUE →" onPress={handleNext} disabled={selected.size === 0} />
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 50,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
  },
  chipText: {
    fontFamily: 'Inter',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  selectionInfo: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  selectionText: {
    fontFamily: 'Inter',
    fontSize: 13,
    fontWeight: '500',
  },
  spacer: {
    flex: 1,
  },
});
