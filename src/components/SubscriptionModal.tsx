import React, { useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { MNMLogo, RoleGlowButton } from '@/components/ui/MNM';
import { useAuthStore } from '@/lib/auth-store';
import { notify } from '@/lib/dialog';
import { supabase } from '@/lib/supabase';
import { T } from '@/lib/tokens';
import type { GenderRole, SubscriptionTier } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Plan {
  tier: SubscriptionTier;
  name: string;
  price: string;
  per: string;
  features: string[];
  highlight?: boolean;
}

const PLANS: Plan[] = [
  {
    tier: 'starter',
    name: 'Starter',
    price: '€4.99',
    per: '/month',
    features: ['20 generations / month', '1 AI analysis', '1K output, saved looks'],
  },
  {
    tier: 'pro',
    name: 'Pro',
    price: '€9.99',
    per: '/month',
    features: ['100 generations / month', 'Unlimited analyses', '2K output, priority queue'],
    highlight: true,
  },
  {
    tier: 'vip',
    name: 'VIP',
    price: '€19.99',
    per: '/month',
    features: ['Unlimited generations', 'Unlimited analyses', '4K output, no watermark'],
  },
  {
    tier: 'free',
    name: 'Free',
    price: '€0',
    per: 'forever',
    features: ['3 generations / month', '512px output', 'No AI analysis'],
  },
];

interface Props {
  visible: boolean;
  /** If true, user cannot dismiss without picking a plan (used in onboarding). */
  mandatory?: boolean;
  /** Explicit role override (used when modal is shown outside RoleProvider, e.g. in onboarding). */
  role: GenderRole;
  onClose: () => void;
  onSelected?: (tier: SubscriptionTier) => void;
}

function PlanCard({
  plan,
  selected,
  accent,
  rgb,
  onPress,
  index,
}: {
  plan: Plan;
  selected: boolean;
  accent: string;
  rgb: string;
  onPress: () => void;
  index: number;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const borderColor = selected ? accent : plan.highlight ? T.gold : `rgba(${rgb},0.22)`;
  return (
    <AnimatedPressable
      style={[
        styles.planCard,
        anim,
        {
          borderColor,
          backgroundColor: selected ? `rgba(${rgb},0.14)` : 'rgba(10,8,24,0.62)',
          shadowColor: selected ? accent : plan.highlight ? T.gold : 'transparent',
          shadowOpacity: selected ? 0.45 : plan.highlight ? 0.25 : 0,
          shadowRadius: 14,
        },
      ]}
      onPressIn={() => { s.value = withSpring(0.97); }}
      onPressOut={() => { s.value = withSpring(1); }}
      onPress={onPress}
      entering={FadeInDown.delay(index * 70).duration(360)}
    >
      {plan.highlight && (
        <View style={[styles.popularBadge, { backgroundColor: T.gold }]}>
          <Text style={styles.popularText}>MOST POPULAR</Text>
        </View>
      )}
      <View style={styles.planHeader}>
        <Text style={[styles.planName, { color: selected ? accent : T.textPrimary }]}>{plan.name}</Text>
        <View style={styles.priceRow}>
          <Text style={[styles.planPrice, { color: selected ? accent : T.textPrimary }]}>{plan.price}</Text>
          <Text style={styles.planPer}>{plan.per}</Text>
        </View>
      </View>
      <View style={styles.featuresList}>
        {plan.features.map((f, i) => (
          <View key={i} style={styles.featureRow}>
            <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
              <Path d="M5 12l5 5L20 7" stroke={selected ? accent : T.gold} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.featureText}>{f}</Text>
          </View>
        ))}
      </View>
    </AnimatedPressable>
  );
}

export function SubscriptionModal({ visible, mandatory, role, onClose, onSelected }: Props) {
  const accent = T[role].accent;
  const rgb = T[role].rgb;
  const session = useAuthStore((s) => s.session);
  const [selected, setSelected] = useState<SubscriptionTier>('starter');
  const [submitting, setSubmitting] = useState(false);

  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const handleConfirm = async () => {
    if (!session) {
      notify('Error', 'Session expired. Please log in again.');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.rpc('refill_subscription', {
        p_user_id: session.user.id,
        p_tier: selected,
      });
      if (error) throw error;

      await useAuthStore.getState().refreshUser();

      onSelected?.(selected);
      onClose();
    } catch (e: any) {
      console.error('[subscription] refill failed', e);
      notify('Error', e?.message ?? 'Could not activate plan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={mandatory ? undefined : onClose}>
      <View style={styles.screen}>
        <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
          <Defs>
            <RadialGradient id="subGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
              <Stop offset="0%" stopColor={`rgba(${glow1},0.55)`} />
              <Stop offset="35%" stopColor={`rgba(${glow1},0.18)`} />
              <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
            </RadialGradient>
            <RadialGradient id="subGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
              <Stop offset="0%" stopColor={`rgba(${glow2},0.50)`} />
              <Stop offset="35%" stopColor={`rgba(${glow2},0.16)`} />
              <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.40} fill="url(#subGlow1)" />
          <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.36} fill="url(#subGlow2)" />
        </Svg>

        <Animated.View style={styles.headerRow} entering={FadeIn.duration(400)}>
          <MNMLogo size={14} />
          {!mandatory && (
            <Pressable hitSlop={12} onPress={onClose}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path d="M6 6l12 12M18 6L6 18" stroke={T.textSecondary} strokeWidth="2" strokeLinecap="round" />
              </Svg>
            </Pressable>
          )}
        </Animated.View>

        <Animated.View style={styles.titleWrap} entering={FadeInDown.duration(420)}>
          <Text style={[styles.title, { color: accent }]}>Choose your plan</Text>
          <Text style={styles.subtitle}>
            Unlock the full Madame & Monsieur experience.
          </Text>
        </Animated.View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {PLANS.map((plan, i) => (
            <PlanCard
              key={plan.tier}
              plan={plan}
              selected={selected === plan.tier}
              accent={accent}
              rgb={rgb}
              onPress={() => setSelected(plan.tier)}
              index={i}
            />
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <RoleGlowButton
            role={role}
            onPress={handleConfirm}
            disabled={submitting}
            label={submitting ? 'ACTIVATING...' : selected === 'free' ? 'CONTINUE WITH FREE ✦' : `ACTIVATE ${PLANS.find((p) => p.tier === selected)?.name?.toUpperCase()} ✦`}
          />
          <Text style={styles.disclaimer}>
            Auto-renews monthly. Cancel anytime from settings.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
    paddingTop: 56,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  titleWrap: {
    paddingTop: 12,
    paddingBottom: 16,
    gap: 6,
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textSecondary,
    lineHeight: 19,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 24,
  },
  planCard: {
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    right: 14,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
  },
  popularText: {
    fontFamily: 'Inter',
    fontSize: 9,
    fontWeight: '700',
    color: '#0D0A1E',
    letterSpacing: 0.6,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  planName: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 20,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  planPrice: {
    fontFamily: 'Georgia',
    fontSize: 20,
    fontWeight: '700',
  },
  planPer: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: T.textSecondary,
  },
  featuresList: {
    gap: 6,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textPrimary,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 28,
    gap: 8,
  },
  disclaimer: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});
