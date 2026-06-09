import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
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

interface Props {
  role: GenderRole;
  avatarUri: string | null;
  name: string;
  onFinish: (referralCode: string | null) => void;
}

export function ReferralStep({ role, avatarUri, name, onFinish }: Props) {
  const [code, setCode] = useState('');
  const accent = T[role].accent;
  const rgb = T[role].rgb;
  const glow1 = role === 'madame' ? '232,77,216' : '34,193,245';
  const glow2 = role === 'madame' ? '169,108,245' : '61,122,238';

  const formatted = code.replace(/\D/g, '').slice(0, 6);
  const isValid = formatted.length === 6;
  const isEmpty = formatted.length === 0;

  const handleContinue = () => {
    onFinish(isValid ? formatted : null);
  };

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="rfGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="rfGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={SW * 0.12} cy={0} rx={SW * 0.75} ry={SH * 0.36} fill="url(#rfGlow1)" />
        <Ellipse cx={SW * 0.88} cy={SH} rx={SW * 0.70} ry={SH * 0.34} fill="url(#rfGlow2)" />
      </Svg>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.meta}>
          <StepBadge step={2} total={5} />
        </View>
        <View style={styles.progress}>
          <MNMProgressBar step={2} total={5} role={role} />
        </View>

        <GlassCard role={role}>
          <SectionLabel sub={name ? `Hey ${name} ✦ got a friend who invited you?` : 'Got a friend who invited you?'} role={role}>
            Referral Code
          </SectionLabel>

          {/* Big Avatar */}
          <Animated.View
            style={styles.avatarWrap}
            entering={FadeInDown.delay(80).duration(420)}
          >
            <View
              style={[
                styles.avatarBig,
                { borderColor: accent, shadowColor: accent, backgroundColor: `rgba(${rgb},0.12)` },
              ]}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
              ) : (
                <Text style={[styles.avatarEmoji, { color: accent }]}>✦</Text>
              )}
            </View>
          </Animated.View>

          <GoldDivider />

          {/* Referral input */}
          <Animated.View entering={FadeInDown.delay(160).duration(420)} style={styles.referralBlock}>
            <Text style={[styles.referralTitle, { color: accent }]}>Have a 6-digit code?</Text>
            <Text style={styles.referralSub}>
              Enter your friend's code to give them rewards.{'\n'}
              You'll get +1 free generation on the house ✦
            </Text>

            <View
              style={[
                styles.inputWrap,
                {
                  borderColor: isValid ? accent : `rgba(${rgb},0.25)`,
                  shadowColor: isValid ? accent : 'transparent',
                  backgroundColor: `rgba(${rgb},0.06)`,
                },
              ]}
            >
              <TextInput
                style={[styles.input, { color: accent }]}
                placeholder="------"
                placeholderTextColor={`rgba(${rgb},0.35)`}
                value={formatted}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                textAlign="center"
                autoCorrect={false}
              />
            </View>

            <Text style={styles.skipHint}>You can skip this step.</Text>
          </Animated.View>
        </GlassCard>

        {/* CTA */}
        <View style={styles.ctaWrap}>
          <RoleGlowButton
            role={role}
            label={isEmpty ? 'SKIP & CONTINUE ✦' : isValid ? 'APPLY & CONTINUE ✦' : 'ENTER 6 DIGITS'}
            onPress={handleContinue}
            disabled={!isEmpty && !isValid}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
  },
  meta: {
    paddingTop: 64,
    paddingHorizontal: 32,
    paddingBottom: 8,
  },
  progress: {
    paddingBottom: 4,
  },
  avatarWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  avatarBig: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.55,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarEmoji: {
    fontSize: 56,
    fontFamily: 'Georgia',
  },
  referralBlock: {
    gap: 10,
  },
  referralTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  referralSub: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  inputWrap: {
    height: 60,
    borderRadius: 16,
    borderWidth: 1.5,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 6,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
  },
  input: {
    fontFamily: 'Georgia',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 10,
    textAlign: 'center',
  },
  skipHint: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 2,
  },
  ctaWrap: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
});
