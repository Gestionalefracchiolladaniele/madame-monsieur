import * as Clipboard from 'expo-clipboard';
import React from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { RoleGlowButton } from '@/components/ui/MNM';
import { useAuthStore } from '@/lib/auth-store';
import { notify } from '@/lib/dialog';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');

interface Props {
  visible: boolean;
  role: GenderRole;
  /** Title shown at the top of the modal. */
  title?: string;
  /** Sub-message: what's locked / why. */
  message?: string;
  onClose: () => void;
  onSubscribe: () => void;
}

export function UnlockModal({ visible, role, title, message, onClose, onSubscribe }: Props) {
  const user = useAuthStore((s) => s.user);
  const accent = T[role].accent;
  const rgb = T[role].rgb;
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const referralCode = user?.referral_code ?? null;

  const handleCopyReferral = async () => {
    if (!referralCode) {
      notify('Referral Code', 'Your referral code is not ready yet.');
      return;
    }
    try {
      await Clipboard.setStringAsync(referralCode);
      notify(
        'Copied ✦',
        `${referralCode}\n\nShare it with 3 friends to unlock an analysis,\nor 1 friend to unlock a generation.`,
      );
    } catch {
      notify('Your Code', referralCode);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
          <Defs>
            <RadialGradient id="umGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
              <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
              <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
              <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
            </RadialGradient>
            <RadialGradient id="umGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
              <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
              <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
              <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={SW * 0.15} cy={SH * 0.2} rx={SW * 0.6} ry={SH * 0.3} fill="url(#umGlow1)" />
          <Ellipse cx={SW * 0.85} cy={SH * 0.85} rx={SW * 0.55} ry={SH * 0.3} fill="url(#umGlow2)" />
        </Svg>

        <Animated.View
          style={[styles.card, { borderColor: `rgba(${rgb},0.30)` }]}
          entering={FadeInDown.duration(280)}
        >
          <Animated.View entering={FadeIn.duration(380)} style={styles.iconWrap}>
            <Text style={[styles.lockIcon, { color: T.gold }]}>ðŸ”’</Text>
          </Animated.View>

          <Text style={[styles.title, { color: accent }]}>
            {title ?? 'Unlock your full result'}
          </Text>
          <Text style={styles.body}>
            {message ??
              'Your result is ready, but blurred until you unlock it. Choose how to unlock it.'}
          </Text>

          {/* Option 1: Upgrade */}
          <Pressable
            onPress={onSubscribe}
            style={[styles.option, { borderColor: T.gold, backgroundColor: 'rgba(234,200,74,0.10)' }]}
          >
            <Text style={[styles.optionIcon, { color: T.gold }]}>✦</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.optionTitle, { color: T.gold }]}>Upgrade Plan</Text>
              <Text style={styles.optionSub}>Unlock unlimited results instantly</Text>
            </View>
            <Text style={[styles.optionChev, { color: T.gold }]}>›</Text>
          </Pressable>

          {/* Option 2: Invite friends */}
          <Pressable
            onPress={handleCopyReferral}
            style={[styles.option, { borderColor: accent, backgroundColor: `rgba(${rgb},0.10)` }]}
          >
            <Text style={[styles.optionIcon, { color: accent }]}>ðŸŽ</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.optionTitle, { color: accent }]}>
                Invite 3 friends · Unlock 1 analysis
              </Text>
              <Text style={styles.optionSub}>
                Your code: {referralCode ?? '------'} (tap to copy)
              </Text>
            </View>
            <Text style={[styles.optionChev, { color: accent }]}>›</Text>
          </Pressable>

          {/* Option 3: Close */}
          <Pressable onPress={onClose} style={styles.dismiss}>
            <Text style={styles.dismissText}>Maybe later</Text>
          </Pressable>

          {/* Optional: explicit CTA at the bottom (if user wants to act on first option fast) */}
          <View style={{ height: 4 }} />
          <RoleGlowButton
            role={role}
            label="VIEW PLANS ✦"
            onPress={onSubscribe}
            height={50}
            fontSize={13}
          />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5,3,15,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#0D0A1E',
    borderRadius: 28,
    borderWidth: 1.5,
    padding: 22,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 4,
  },
  lockIcon: {
    fontSize: 38,
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 6,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  optionIcon: {
    fontSize: 22,
  },
  optionTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 14,
    fontWeight: '700',
  },
  optionSub: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: T.textSecondary,
    marginTop: 2,
  },
  optionChev: {
    fontSize: 22,
    fontWeight: '700',
  },
  dismiss: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dismissText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
    letterSpacing: 0.5,
  },
});

