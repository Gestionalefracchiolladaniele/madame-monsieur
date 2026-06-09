import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import {
  AvatarSlot,
  GlassCard,
  GoldDivider,
  MNMProgressBar,
  RoleGlowButton,
  SectionLabel,
  StepBadge,
} from '@/components/ui/MNM';
import { notify } from '@/lib/dialog';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');

interface Props {
  role: GenderRole;
  onNext: (name: string, dateOfBirth: string, avatarUri?: string) => void;
  /** Overrides for the step badge/progress (role-switch renumbers to /04). */
  stepNumber?: number;
  stepTotal?: number;
}

function formatDob(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  const parts = [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)].filter(Boolean);
  return parts.join('-');
}

function isValidDob(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  const minYear = 1900;
  const year = d.getFullYear();
  return year >= minYear && d <= now;
}

export function AvatarStep({ role, onNext, stepNumber = 1, stepTotal = 5 }: Props) {
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [focused, setFocused] = useState(false);
  const [dobFocused, setDobFocused] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | undefined>();
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const isM = role === 'madame';

  // Avatar pulse animation
  const avatarPulse = useSharedValue(0);
  useEffect(() => {
    avatarPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, []);
  const avatarPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + avatarPulse.value * 0.04 }],
  }));

  // Glow colors based on role
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const pickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        notify('Permission required', 'Please allow photo access to choose an avatar.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (e: any) {
      notify('Error', e?.message ?? 'Could not pick image');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Role-colored background glows SVG */}
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="avGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="avGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.40} fill="url(#avGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.36} fill="url(#avGlow2)" />
      </Svg>

      <View style={styles.meta}>
        <StepBadge step={stepNumber} total={stepTotal} />
      </View>
      <View style={styles.progress}>
        <MNMProgressBar step={stepNumber} total={stepTotal} role={role} />
      </View>

      <Animated.View style={styles.cardWrap} entering={FadeInDown.duration(450).easing(Easing.out(Easing.cubic))}>
        <GlassCard role={role} style={styles.card}>
          <SectionLabel role={role} sub="Let's start with a face for your profile">
            Your profile
          </SectionLabel>
          <GoldDivider />

          <Animated.View style={[styles.avatarWrap, avatarPulseStyle]}>
            <AvatarSlot size={108} role={role} uri={avatarUri} onPress={pickAvatar} />
          </Animated.View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: tok.accent }]}>Your name</Text>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: focused ? tok.accent : `rgba(${rgb},0.30)`,
                shadowColor: tok.accent,
                shadowOpacity: focused ? 0.25 : 0,
              },
            ]}
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="E.g. Sofia, Marco..."
            placeholderTextColor={T.textSecondary}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: tok.accent }]}>Date of birth</Text>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: dobFocused ? tok.accent : `rgba(${rgb},0.30)`,
                shadowColor: tok.accent,
                shadowOpacity: dobFocused ? 0.25 : 0,
              },
            ]}
            value={dob}
            onChangeText={(v) => setDob(formatDob(v))}
            onFocus={() => setDobFocused(true)}
            onBlur={() => setDobFocused(false)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={T.textSecondary}
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>

        <View style={[styles.hint, { borderColor: `rgba(${rgb},0.18)`, backgroundColor: `rgba(${rgb},0.07)` }]}>
          <Text style={styles.hintText}>
            ✦ Your photo helps our AI personalize every transformation for your real face.
          </Text>
        </View>

          <View style={styles.spacer} />
          <RoleGlowButton
            role={role}
            label="CONTINUE →"
            onPress={() => {
              if (!name.trim()) {
                notify('Missing name', 'Please enter your name to continue.');
                return;
              }
              if (!avatarUri) {
                notify('Missing photo', 'Please choose a profile photo to continue.');
                return;
              }
              if (!isValidDob(dob)) {
                notify('Invalid date', 'Please enter your date of birth in format YYYY-MM-DD.');
                return;
              }
              onNext(name.trim(), dob, avatarUri);
            }}
          />
        </GlassCard>
      </Animated.View>
    </KeyboardAvoidingView>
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
  avatarWrap: {
    alignItems: 'center',
    paddingTop: 4,
  },
  inputGroup: {
    gap: 7,
  },
  inputLabel: {
    fontFamily: 'Inter',
    fontSize: 10,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.05)',
    color: T.textPrimary,
    fontFamily: 'Inter',
    fontSize: 16,
    paddingHorizontal: 18,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 8,
  },
  hint: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  hintText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
    lineHeight: 19,
  },
  spacer: {
    flex: 1,
  },
});

