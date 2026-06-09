import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { SubscriptionModal } from '@/components/SubscriptionModal';
import { RoleGlowOverlay } from '@/components/ui/MNM';
import { useRole } from '@/features/role-provider/RoleProvider';
import { useAuth } from '@/lib/auth-store';
import { confirm, notify } from '@/lib/dialog';
import { T } from '@/lib/tokens';
import type { GenderRole, SubscriptionTier } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const TIER_LABEL: Record<SubscriptionTier, string> = {
  free: 'Free',
  starter: 'Starter',
  pro: 'Pro',
  vip: 'VIP',
};

function ChevronRight() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={T.textSecondary} strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

function PressItem({ children, style, onPress }: { children: React.ReactNode; style: any; onPress?: () => void }) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      style={[style, anim]}
      onPressIn={() => { s.value = withSpring(0.98); }}
      onPressOut={() => { s.value = withSpring(1); }}
      onPress={onPress}
    >
      {children}
    </AnimatedPressable>
  );
}

export default function ImpostazioniScreen() {
  const { role, setRole, isSwitching, accent, rgb } = useRole();
  const { user, signOut } = useAuth();
  const [showSubscription, setShowSubscription] = useState(false);
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const handleLogout = async () => {
    const ok = await confirm('Log Out', 'Are you sure you want to log out?', 'Log Out', {
      destructive: true,
    });
    if (ok) signOut();
  };

  const currentTierLabel = TIER_LABEL[user?.subscription_tier ?? 'free'];

  const referralCode = user?.referral_code ?? null;
  const referralAvailable = user?.referral_available ?? 0;
  const referralTotal = user?.referral_total ?? 0;

  const handleCopyReferral = async () => {
    if (!referralCode) {
      notify('Referral Code', 'Your referral code is not ready yet.');
      return;
    }
    try {
      await Clipboard.setStringAsync(referralCode);
      notify(
        'Copied ✦',
        `${referralCode}\n\n1 invite = +1 generation\n3 invites = +1 analysis`,
      );
    } catch {
      notify('Your Code', referralCode);
    }
  };

  const settingsItems = [
    { icon: '🌐', label: 'Language', value: 'English', onPress: undefined as undefined | (() => void) },
    { icon: '🔔', label: 'Notifications', value: 'On', onPress: undefined as undefined | (() => void) },
    {
      icon: '✦',
      label: 'Subscription',
      value: currentTierLabel,
      onPress: () => setShowSubscription(true),
      accent: true,
    },
    {
      icon: '🎁',
      label: 'Referral Code',
      badge: `${referralAvailable}/${referralTotal}`,
      value: referralCode ?? '------',
      onPress: handleCopyReferral,
      accent: true,
    },
    { icon: '🔒', label: 'Privacy', value: '', onPress: undefined as undefined | (() => void) },
    { icon: '💬', label: 'Contact Us', value: '', onPress: undefined as undefined | (() => void) },
  ];

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="stGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.48)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.15)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="stGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.42)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.13)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.34} fill="url(#stGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.32} fill="url(#stGlow2)" />
      </Svg>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={styles.header} entering={FadeInDown.duration(400)}>
          <Text style={[styles.title, { color: accent }]}>Settings</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(420)}>
          <PressItem
            style={[styles.profileCard, { borderColor: `rgba(${rgb},0.22)` }]}
            onPress={() => router.push('/profile' as any)}
          >
            <View style={[styles.avatar, { borderColor: accent, backgroundColor: `rgba(${rgb},0.15)`, shadowColor: accent }]}>
              {user?.avatar_url ? (
                <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarEmoji}>👤</Text>
              )}
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name ?? 'Your Name'}</Text>
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumText}>✦ {currentTierLabel.toUpperCase()}</Text>
              </View>
            </View>
            <ChevronRight />
          </PressItem>
        </Animated.View>

        <Animated.View
          style={[styles.toggleCard, { borderColor: 'rgba(234,200,74,0.22)' }]}
          entering={FadeInDown.delay(160).duration(420)}
        >
          <Text style={styles.toggleLabel}>
            Active Mode{isSwitching ? ' · Switching…' : ''}
          </Text>
          <View style={[styles.togglePill, isSwitching && { opacity: 0.6 }]}>
            {(['madame', 'monsieur'] as GenderRole[]).map((r) => {
              const active = role === r;
              return (
                <Pressable
                  key={r}
                  disabled={isSwitching}
                  style={[
                    styles.toggleTab,
                    active && {
                      shadowColor: r === 'madame' ? T.madame.accent : T.monsieur.accent,
                      shadowOpacity: 0.55,
                      shadowRadius: 14,
                    },
                  ]}
                  onPress={() => setRole(r)}
                >
                  {active && <RoleGlowOverlay role={r} borderRadius={22} intensity="active" />}
                  <Text style={[styles.toggleTabText, { opacity: active ? 1 : 0.45, zIndex: 1 }]}>
                    {r === 'madame' ? 'Madame' : 'Monsieur'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View
          style={[styles.listCard, { borderColor: `rgba(${rgb},0.18)` }]}
          entering={FadeInDown.delay(240).duration(420)}
        >
          {settingsItems.map((item, i) => (
            <PressItem
              key={i}
              style={[
                styles.listItem,
                i < settingsItems.length - 1 && styles.listItemBorder,
              ]}
              onPress={item.onPress}
            >
              <Text style={[styles.listIcon, item.accent && { color: T.gold }]}>{item.icon}</Text>
              <Text style={styles.listLabel}>{item.label}</Text>
              {(item as any).badge ? (
                <View style={[styles.inlineBadge, { borderColor: T.gold, backgroundColor: `rgba(${rgb},0.15)` }]}>
                  <Text style={[styles.inlineBadgeText, { color: T.gold }]}>
                    {(item as any).badge}
                  </Text>
                </View>
              ) : null}
              <View style={{ flex: 1 }} />
              {item.value ? (
                <Text style={[styles.listValue, item.accent && { color: T.gold, fontWeight: '600' }]}>
                  {item.value}
                </Text>
              ) : null}
              <ChevronRight />
            </PressItem>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(320).duration(420)}>
          <PressItem style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log Out</Text>
          </PressItem>
        </Animated.View>

        <View style={styles.tabSpacer} />
      </ScrollView>

      <SubscriptionModal
        visible={showSubscription}
        role={role}
        onClose={() => setShowSubscription(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
    overflow: 'hidden',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: 64,
    paddingHorizontal: 20,
    gap: 16,
  },
  header: {
    paddingBottom: 4,
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 24,
    fontWeight: '700',
  },
  profileCard: {
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarEmoji: {
    fontSize: 26,
  },
  profileInfo: {
    flex: 1,
    gap: 6,
  },
  profileName: {
    fontFamily: 'Georgia',
    fontSize: 18,
    color: T.textPrimary,
    fontWeight: '600',
  },
  premiumBadge: {
    alignSelf: 'flex-start',
    backgroundColor: T.gold,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  premiumText: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: '700',
    color: '#0D0A1E',
    letterSpacing: 0.5,
  },
  toggleCard: {
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  toggleLabel: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  togglePill: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 26,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(234,200,74,0.2)',
    gap: 4,
  },
  toggleTab: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
  },
  toggleTabText: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#fff',
  },
  referralCard: {
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  referralHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  referralLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  referralIcon: {
    fontSize: 22,
  },
  referralLabel: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: T.textPrimary,
    fontWeight: '500',
  },
  referralBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  referralBadgeText: {
    fontFamily: 'Inter',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  referralCodeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    minWidth: 110,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  referralCodeText: {
    fontFamily: 'Georgia',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 2,
  },
  referralCopyHint: {
    fontFamily: 'Inter',
    fontSize: 8,
    letterSpacing: 0.8,
    marginTop: 1,
    textTransform: 'uppercase',
  },
  listCard: {
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  listItem: {
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  listIcon: {
    fontSize: 17,
  },
  listLabel: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: T.textPrimary,
  },
  inlineBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 8,
  },
  inlineBadgeText: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  listValue: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
  },
  logoutBtn: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    backgroundColor: 'rgba(239,68,68,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(239,68,68,0.8)',
  },
  tabSpacer: {
    height: 110,
  },
});
