import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { RoleGlowButton } from '@/components/ui/MNM';
import { useAnalysisStore } from '@/features/analysis/analysis-store';
import type { AnalysisType } from '@/features/analysis/gemini-analysis';
import { MACRO_CATEGORIES, getVisibleSubs } from '@/features/generation/categories';
import { useRole } from '@/features/role-provider/RoleProvider';
import { useAuthStore } from '@/lib/auth-store';
import { notify } from '@/lib/dialog';
import { T } from '@/lib/tokens';

// Style-advice cards: one per macro category (skip the free-form "mix").
// Tapping a card opens the category-advice flow focused on that area.
const ADVICE_CARDS: { macro: string; icon: string }[] = [
  { macro: 'hair_face', icon: '💇' },
  { macro: 'makeup_skin', icon: '💄' },
  { macro: 'style_outfit', icon: '👗' },
  { macro: 'body_art', icon: '🎨' },
];

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const ANALYSIS_META: { type: AnalysisType; icon: string; title: string }[] = [
  { type: 'armocromia', icon: '🎨', title: 'Color Analysis' },
  { type: 'glow_up', icon: '✨', title: 'Glow Up Guide' },
  { type: 'body_type', icon: '🧬', title: 'Body Type' },
  { type: 'skincare', icon: '🌿', title: 'Skincare' },
];

function AnimCard({
  meta,
  isDone,
  detail,
  isRunning,
  rgb,
  accent,
  index,
  onPress,
}: {
  meta: typeof ANALYSIS_META[number];
  isDone: boolean;
  detail: string;
  isRunning: boolean;
  rgb: string;
  accent: string;
  index: number;
  onPress: () => void;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={styles.cardWrap} entering={FadeInDown.delay(150 + index * 80).duration(400)}>
      <AnimatedPressable
        style={[
          styles.card,
          anim,
          {
            borderColor: isDone ? T.gold : `rgba(${rgb},0.25)`,
            backgroundColor: isDone ? `rgba(${rgb},0.14)` : `rgba(${rgb},0.06)`,
            shadowColor: isDone ? accent : 'transparent',
            shadowOpacity: isDone ? 0.32 : 0,
            shadowRadius: 14,
            opacity: isRunning ? 0.6 : 1,
          },
        ]}
        onPressIn={() => { s.value = withSpring(0.97); }}
        onPressOut={() => { s.value = withSpring(1); }}
        onPress={onPress}
        disabled={isRunning}
      >
        <View style={styles.cardTop}>
          <Text style={styles.cardIcon}>{isRunning ? '⏳' : meta.icon}</Text>
          {isDone && (
            <View style={styles.doneBadge}>
              <Text style={styles.doneBadgeText}>✓ OK</Text>
            </View>
          )}
        </View>
        <Text style={styles.cardTitle}>{meta.title}</Text>
        <Text style={[styles.cardDetail, { color: isDone ? T.gold : T.textSecondary }]}>
          {isRunning ? 'Analyzing...' : detail}
        </Text>
      </AnimatedPressable>
    </Animated.View>
  );
}

function getDetail(type: AnalysisType, cache: ReturnType<typeof useAnalysisStore.getState>['cache']): string {
  const result = cache[type];
  if (!result) return 'Tap to analyze';
  switch (result.type) {
    case 'armocromia': return `Season: ${result.data.season.charAt(0).toUpperCase() + result.data.season.slice(1)}`;
    case 'glow_up': return '12 active tips';
    case 'body_type': return `Shape: ${result.data.shape.replace('_', ' ')}`;
    case 'skincare': return `Skin: ${result.data.skinType}`;
  }
}

function mostRecentDate(lastUpdated: Partial<Record<AnalysisType, string>>): string | null {
  const dates = Object.values(lastUpdated).filter(Boolean) as string[];
  if (!dates.length) return null;
  return dates.sort().at(-1)!;
}

export default function AnalisiScreen() {
  const { accent, rgb, role } = useRole();
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const user = useAuthStore((s) => s.user);
  const cache = useAnalysisStore((s) => s.cache);
  const lastUpdated = useAnalysisStore((s) => s.lastUpdated);
  const isRunning = useAnalysisStore((s) => s.isRunning);
  const error = useAnalysisStore((s) => s.error);
  const loadAll = useAnalysisStore((s) => s.loadAll);
  const runAnalysis = useAnalysisStore((s) => s.runAnalysis);
  const clearError = useAnalysisStore((s) => s.clearError);

  const [confirmType, setConfirmType] = useState<AnalysisType | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (error) {
      notify('Analysis Error', error);
      clearError();
    }
  }, [error]);

  const handleCardPress = (type: AnalysisType) => {
    if (cache[type]) {
      // Already analyzed → show result
      router.push({ pathname: '/(tabs)/analisi/[type]', params: { type } });
    } else {
      // Not yet analyzed → go to photo picker screen
      router.push({ pathname: '/analysis-photo/[type]', params: { type } });
    }
  };

  const handleAdvicePress = (macroId: string, subId: string, label: string) => {
    router.push({
      pathname: '/category-advice/[sub]',
      params: { sub: subId, category: macroId, label },
    });
  };

  // Legacy: still kept in case the modal is ever needed.
  const handleConfirmAnalysis = async () => {
    if (!confirmType) return;
    const type = confirmType;
    setConfirmType(null);
    router.push({ pathname: '/analysis-photo/[type]', params: { type } });
  };

  const latestDate = mostRecentDate(lastUpdated);
  const subtitleText = latestDate
    ? `Updated ${new Date(latestDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
    : 'Start your first analysis';

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="anGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="anGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.36} fill="url(#anGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.34} fill="url(#anGlow2)" />
      </Svg>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Animated.View style={styles.header} entering={FadeInDown.duration(400)}>
          <Text style={[styles.title, { color: accent }]}>Your AI Consultation</Text>
          <Text style={styles.subtitle}>{subtitleText}</Text>
        </Animated.View>

        {/* Credits info */}
        {user && (
          <Animated.View style={styles.creditsRow} entering={FadeInDown.delay(120).duration(400)}>
            <Text style={[styles.creditsText, { color: T.textSecondary }]}>
              {user.analyses_remaining} analysis credit{user.analyses_remaining !== 1 ? 's' : ''} remaining
            </Text>
          </Animated.View>
        )}

        {/* 2×2 cards */}
        <View style={styles.grid}>
          {ANALYSIS_META.map((meta, i) => (
            <AnimCard
              key={meta.type}
              meta={meta}
              isDone={!!cache[meta.type]}
              detail={getDetail(meta.type, cache)}
              isRunning={isRunning === meta.type}
              rgb={rgb}
              accent={accent}
              index={i}
              onPress={() => handleCardPress(meta.type)}
            />
          ))}
        </View>

        {/* Style advice by category — same look & cards as Home, but returns
            constructive advice instead of an image. */}
        <Animated.View style={styles.adviceHeader} entering={FadeInDown.delay(360).duration(400)}>
          <Text style={[styles.adviceTitle, { color: accent }]}>Style Advice</Text>
          <Text style={styles.adviceSubtitle}>Pick an area — get tips on what suits you</Text>
        </Animated.View>

        {ADVICE_CARDS.map((group, gi) => {
          const macro = MACRO_CATEGORIES.find((m) => m.id === group.macro);
          if (!macro) return null;
          const subs = getVisibleSubs(macro.id, role);
          if (subs.length === 0) return null;
          return (
            <Animated.View
              key={macro.id}
              style={styles.adviceGroup}
              entering={FadeInDown.delay(420 + gi * 70).duration(400)}
            >
              <Text style={styles.adviceGroupLabel}>{group.icon}  {macro.label}</Text>
              <View style={styles.adviceRow}>
                {subs.map((sub) => (
                  <Pressable
                    key={sub.id}
                    style={[
                      styles.adviceCard,
                      { borderColor: `rgba(${rgb},0.25)`, backgroundColor: `rgba(${rgb},0.06)` },
                    ]}
                    onPress={() => handleAdvicePress(macro.id, sub.id, sub.label)}
                  >
                    <Text style={styles.adviceCardLabel}>{sub.label}</Text>
                    <Text style={[styles.adviceCardCta, { color: T.gold }]}>Get advice →</Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          );
        })}

        <View style={styles.tabSpacer} />
      </ScrollView>

      {/* Confirm modal */}
      <Modal
        visible={confirmType !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmType(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setConfirmType(null)}>
          <Animated.View
            style={[styles.modalCard, { borderColor: `rgba(${rgb},0.30)` }]}
            entering={FadeInDown.duration(250)}
          >
            <Text style={[styles.modalTitle, { color: accent }]}>Run Analysis?</Text>
            <Text style={styles.modalBody}>
              This will use 1 analysis credit from your plan.
              {'\n\n'}
              {confirmType
                ? ANALYSIS_META.find((m) => m.type === confirmType)?.icon + ' ' +
                  ANALYSIS_META.find((m) => m.type === confirmType)?.title
                : ''}
            </Text>
            <View style={styles.modalButtons}>
              <Pressable style={styles.modalCancel} onPress={() => setConfirmType(null)}>
                <Text style={[styles.modalCancelText, { color: T.textSecondary }]}>Cancel</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <RoleGlowButton
                  role={role}
                  label="ANALYZE ✦"
                  onPress={handleConfirmAnalysis}
                  height={48}
                  fontSize={13}
                />
              </View>
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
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
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 4,
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
    marginTop: 4,
  },
  ringWrap: {
    alignItems: 'center',
    marginTop: 12,
  },
  creditsRow: {
    alignItems: 'center',
    marginTop: 8,
  },
  creditsText: {
    fontFamily: 'Inter',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 24,
    gap: 12,
  },
  cardWrap: {
    width: '46%',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 18,
    gap: 8,
    minHeight: 120,
    shadowOffset: { width: 0, height: 0 },
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardIcon: {
    fontSize: 22,
  },
  doneBadge: {
    backgroundColor: T.gold,
    borderRadius: 20,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  doneBadgeText: {
    fontFamily: 'Inter',
    fontSize: 8,
    fontWeight: '700',
    color: '#0D0A1E',
    letterSpacing: 0.5,
  },
  cardTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 14,
    fontWeight: '600',
    color: T.textPrimary,
  },
  cardDetail: {
    fontFamily: 'Inter',
    fontSize: 10,
  },
  adviceHeader: {
    paddingHorizontal: 24,
    marginTop: 32,
    gap: 2,
  },
  adviceTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 20,
    fontWeight: '700',
  },
  adviceSubtitle: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
  },
  adviceGroup: {
    paddingHorizontal: 20,
    marginTop: 16,
    gap: 8,
  },
  adviceGroupLabel: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '600',
    color: T.textSecondary,
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  adviceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  adviceCard: {
    minWidth: '30%',
    flexGrow: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 6,
  },
  adviceCardLabel: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 14,
    fontWeight: '600',
    color: T.textPrimary,
  },
  adviceCardCta: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  tabSpacer: {
    height: 110,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#0D0A1E',
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 24,
    width: '100%',
    gap: 16,
  },
  modalTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalBody: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: T.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  modalCancel: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontFamily: 'Inter',
    fontSize: 14,
  },
  modalConfirm: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
