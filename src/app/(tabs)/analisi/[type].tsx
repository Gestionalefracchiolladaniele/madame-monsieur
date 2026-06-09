import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { SubscriptionModal } from '@/components/SubscriptionModal';
import { UnlockModal } from '@/components/UnlockModal';
import { useAnalysisStore } from '@/features/analysis/analysis-store';
import type { AnalysisType, ArmocromiaResult, BodyTypeResult, GlowUpResult, SkincareResult } from '@/features/analysis/gemini-analysis';
import { gotoHomeWithPrompt } from '@/features/analysis/deeplink';
import { useRole } from '@/features/role-provider/RoleProvider';
import { T } from '@/lib/tokens';

const { width: SW, height: SH } = Dimensions.get('window');

function TryButton({ label, category, prompt, accent, photoUri }: { label: string; category: string; prompt: string; accent: string; photoUri?: string }) {
  return (
    <Pressable
      style={[styles.tryBtn, { borderColor: accent }]}
      onPress={() => gotoHomeWithPrompt(category, prompt, photoUri)}
    >
      <Text style={[styles.tryBtnText, { color: accent }]}>{label} →</Text>
    </Pressable>
  );
}

function Section({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <Animated.View style={styles.section} entering={FadeInDown.delay(delay).duration(400)}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </Animated.View>
  );
}

function ColorSwatch({ hex }: { hex: string }) {
  return <View style={[styles.swatch, { backgroundColor: hex }]} />;
}

function ArmocromiaDetail({ data, accent, photoUri }: { data: ArmocromiaResult; accent: string; photoUri?: string }) {
  return (
    <>
      <Section title="Your Season" delay={100}>
        <Text style={styles.bigLabel}>
          {data.season.charAt(0).toUpperCase() + data.season.slice(1)} · {data.subSeason}
        </Text>
      </Section>

      <Section title="Your Palette" delay={180}>
        <View style={styles.swatchRow}>
          {data.paletteTop.map((hex, i) => <ColorSwatch key={i} hex={hex} />)}
        </View>
      </Section>

      <Section title="Colors to Avoid" delay={220}>
        <View style={styles.swatchRow}>
          {data.paletteAvoid.map((hex, i) => (
            <View key={i} style={styles.swatchAvoid}>
              <ColorSwatch hex={hex} />
              <View style={styles.swatchX} pointerEvents="none">
                <Text style={styles.swatchXText}>✕</Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Makeup" delay={280}>
        <Text style={styles.adviceText}>{data.byArea.makeup}</Text>
        <TryButton label="TRY THIS LOOK" category="makeup_skin" prompt={data.byArea.makeup} accent={accent} photoUri={photoUri} />
      </Section>

      <Section title="Hair" delay={340}>
        <Text style={styles.adviceText}>{data.byArea.hair}</Text>
        <TryButton label="TRY THIS LOOK" category="hair_face" prompt={data.byArea.hair} accent={accent} photoUri={photoUri} />
      </Section>

      <Section title="Outfit" delay={400}>
        <Text style={styles.adviceText}>{data.byArea.outfit}</Text>
        <TryButton label="TRY THIS LOOK" category="style_outfit" prompt={data.byArea.outfit} accent={accent} photoUri={photoUri} />
      </Section>

      <Section title="Eyewear" delay={460}>
        <Text style={styles.adviceText}>{data.byArea.eyewear}</Text>
        <TryButton label="TRY THIS LOOK" category="style_outfit" prompt={data.byArea.eyewear} accent={accent} photoUri={photoUri} />
      </Section>
    </>
  );
}

function GlowUpDetail({ data, accent, photoUri }: { data: GlowUpResult; accent: string; photoUri?: string }) {
  return (
    <>
      <Section title="Daily Makeup" delay={100}>
        <Text style={styles.adviceText}>{data.makeupDaily}</Text>
        <TryButton label="TRY THIS LOOK" category="makeup_skin" prompt={data.makeupDaily} accent={accent} photoUri={photoUri} />
      </Section>

      <Section title="Evening Makeup" delay={160}>
        <Text style={styles.adviceText}>{data.makeupEvening}</Text>
        <TryButton label="TRY THIS LOOK" category="makeup_skin" prompt={data.makeupEvening} accent={accent} photoUri={photoUri} />
      </Section>

      <Section title="Professional Look" delay={220}>
        <Text style={styles.adviceText}>{data.makeupProfessional}</Text>
        <TryButton label="TRY THIS LOOK" category="makeup_skin" prompt={data.makeupProfessional} accent={accent} photoUri={photoUri} />
      </Section>

      <Section title="Recommended Haircuts" delay={280}>
        {data.hairCuts.map((cut, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={[styles.listBullet, { color: accent }]}>✦</Text>
            <Text style={styles.listText}>{cut}</Text>
            <Pressable onPress={() => gotoHomeWithPrompt('hair_face', cut, photoUri)} style={styles.inlineTry}>
              <Text style={[styles.inlineTryText, { color: accent }]}>Try →</Text>
            </Pressable>
          </View>
        ))}
      </Section>

      <Section title="Hair Colors" delay={340}>
        {data.hairColors.map((color, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={[styles.listBullet, { color: accent }]}>✦</Text>
            <Text style={styles.listText}>{color}</Text>
            <Pressable onPress={() => gotoHomeWithPrompt('hair_face', color, photoUri)} style={styles.inlineTry}>
              <Text style={[styles.inlineTryText, { color: accent }]}>Try →</Text>
            </Pressable>
          </View>
        ))}
      </Section>

      <Section title="Your Silhouette" delay={400}>
        <Text style={styles.adviceText}>{data.outfitSilhouette}</Text>
        <TryButton label="TRY THIS LOOK" category="style_outfit" prompt={data.outfitSilhouette} accent={accent} photoUri={photoUri} />
      </Section>

      {data.grooming && (
        <Section title="Grooming" delay={460}>
          <Text style={styles.adviceText}>{data.grooming}</Text>
          <TryButton label="TRY THIS LOOK" category="hair_face" prompt={data.grooming} accent={accent} />
        </Section>
      )}
    </>
  );
}

function BodyTypeDetail({ data, accent, photoUri }: { data: BodyTypeResult; accent: string; photoUri?: string }) {
  const shapeLabel = data.shape.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <>
      <Section title="Your Body Shape" delay={100}>
        <Text style={styles.bigLabel}>{shapeLabel}</Text>
      </Section>

      <Section title="Recommended Outfits" delay={180}>
        {data.recommendedOutfits.map((outfit, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={[styles.listBullet, { color: accent }]}>✦</Text>
            <Text style={styles.listText}>{outfit}</Text>
            <Pressable onPress={() => gotoHomeWithPrompt('style_outfit', outfit, photoUri)} style={styles.inlineTry}>
              <Text style={[styles.inlineTryText, { color: accent }]}>Try →</Text>
            </Pressable>
          </View>
        ))}
      </Section>

      <Section title="Avoid" delay={260}>
        {data.avoidOutfits.map((outfit, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={[styles.listBullet, { color: T.textSecondary }]}>✕</Text>
            <Text style={[styles.listText, { color: T.textSecondary }]}>{outfit}</Text>
          </View>
        ))}
      </Section>
    </>
  );
}

function SkincareDetail({ data, accent, rgb }: { data: SkincareResult; accent: string; rgb: string }) {
  const skinLabel = data.skinType.charAt(0).toUpperCase() + data.skinType.slice(1);
  return (
    <>
      <Section title="Your Skin Type" delay={100}>
        <Text style={styles.bigLabel}>{skinLabel}</Text>
      </Section>

      <Section title="Morning Routine" delay={180}>
        {data.routineMorning.map((step, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={[styles.listBullet, { color: accent }]}>{i + 1}.</Text>
            <Text style={styles.listText}>{step}</Text>
          </View>
        ))}
      </Section>

      <Section title="Evening Routine" delay={260}>
        {data.routineEvening.map((step, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={[styles.listBullet, { color: accent }]}>{i + 1}.</Text>
            <Text style={styles.listText}>{step}</Text>
          </View>
        ))}
      </Section>

      <Section title="Key Ingredients" delay={340}>
        <View style={styles.pillsRow}>
          {data.keyIngredients.map((ing, i) => (
            <View key={i} style={[styles.ingredientPill, { borderColor: `rgba(${rgb},0.4)` }]}>
              <Text style={[styles.ingredientText, { color: accent }]}>{ing}</Text>
            </View>
          ))}
        </View>
      </Section>
    </>
  );
}

const TITLES: Record<AnalysisType, string> = {
  armocromia: 'Color Analysis',
  glow_up: 'Glow Up Guide',
  body_type: 'Body Type',
  skincare: 'Skincare',
};

export default function AnalysisDetailScreen() {
  const { type, from } = useLocalSearchParams<{ type: AnalysisType; from?: string }>();
  const { accent, rgb, role } = useRole();

  // When opened from History, the back button must return to History (these
  // detail routes are shared, so router.back() alone can land on the wrong tab).
  const goBack = () => {
    if (from === 'history') {
      router.navigate('/(tabs)/storico');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.navigate('/(tabs)/analisi');
    }
  };
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const cache = useAnalysisStore((s) => s.cache);
  const lockedTypes = useAnalysisStore((s) => s.lockedTypes);
  const analyzedPhotos = useAnalysisStore((s) => s.analyzedPhotos);
  const result = type ? cache[type] : undefined;
  const isLocked = type ? Boolean(lockedTypes[type]) : false;
  const photoUri = type ? analyzedPhotos[type] : undefined;

  const [showUnlock, setShowUnlock] = useState(isLocked);
  const [showSubscription, setShowSubscription] = useState(false);

  if (!result) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={[styles.emptyText, { color: T.textSecondary }]}>No analysis data found.</Text>
        <Pressable onPress={goBack} style={styles.backBtn}>
          <Text style={[styles.backBtnText, { color: accent }]}>← Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="adGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="adGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.40)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.12)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.36} fill="url(#adGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.34} fill="url(#adGlow2)" />
      </Svg>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Back + Header */}
        <Animated.View style={styles.header} entering={FadeInDown.duration(350)}>
          <Pressable onPress={goBack} style={styles.backRow}>
            <Text style={[styles.backArrow, { color: accent }]}>←</Text>
            <Text style={[styles.backLabel, { color: T.textSecondary }]}>{from === 'history' ? 'History' : 'Analysis'}</Text>
          </Pressable>
          <Text style={[styles.title, { color: accent }]}>{TITLES[type!]}</Text>
        </Animated.View>

        {/* Analyzed photo */}
        {photoUri && (
          <Animated.View style={styles.photoCard} entering={FadeInDown.delay(60).duration(360)}>
            <View style={[styles.photoFrame, { borderColor: `rgba(${rgb},0.35)`, shadowColor: accent }]}>
              <Image source={{ uri: photoUri }} style={styles.photoImg} />
            </View>
            <Text style={[styles.photoCaption, { color: T.textSecondary }]}>Analyzed photo</Text>
          </Animated.View>
        )}

        {/* Locked banner */}
        {isLocked && (
          <Animated.View
            style={[styles.lockedBanner, { borderColor: T.gold, backgroundColor: `rgba(${rgb},0.10)` }]}
            entering={FadeInDown.duration(300)}
          >
            <Text style={[styles.lockedTitle, { color: T.gold }]}>🔒 Result locked</Text>
            <Text style={styles.lockedBody}>
              Unlock the full result by upgrading your plan or inviting 3 friends.
            </Text>
            <Pressable
              style={[styles.unlockBtn, { borderColor: accent, backgroundColor: `rgba(${rgb},0.18)` }]}
              onPress={() => setShowUnlock(true)}
            >
              <Text style={[styles.unlockBtnText, { color: accent }]}>UNLOCK ✦</Text>
            </Pressable>
          </Animated.View>
        )}

        {/* Detail content by type — blurred if locked */}
        <View style={isLocked ? styles.blurred : undefined} pointerEvents={isLocked ? 'none' : 'auto'}>
          {result.type === 'armocromia' && <ArmocromiaDetail data={result.data} accent={accent} photoUri={photoUri} />}
          {result.type === 'glow_up' && <GlowUpDetail data={result.data} accent={accent} photoUri={photoUri} />}
          {result.type === 'body_type' && <BodyTypeDetail data={result.data} accent={accent} photoUri={photoUri} />}
          {result.type === 'skincare' && <SkincareDetail data={result.data} accent={accent} rgb={rgb} />}
        </View>

        <View style={styles.tabSpacer} />
      </ScrollView>

      <UnlockModal
        visible={showUnlock}
        role={role}
        title="Unlock full results"
        message="Your analysis is ready, but blurred. Upgrade or invite 3 friends to see all details."
        onClose={() => setShowUnlock(false)}
        onSubscribe={() => {
          setShowUnlock(false);
          setShowSubscription(true);
        }}
      />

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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: 56,
    paddingBottom: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 4,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 6,
    paddingRight: 12,
    marginBottom: 4,
  },
  backArrow: {
    fontFamily: 'Inter',
    fontSize: 18,
  },
  backLabel: {
    fontFamily: 'Inter',
    fontSize: 13,
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 24,
    fontWeight: '700',
  },
  section: {
    marginHorizontal: 20,
    marginTop: 20,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  bigLabel: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 20,
    color: T.textPrimary,
    fontWeight: '600',
  },
  adviceText: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: T.textPrimary,
    lineHeight: 22,
  },
  tryBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginTop: 4,
  },
  tryBtnText: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  swatchAvoid: {
    position: 'relative',
  },
  swatchX: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchXText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '700',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  listBullet: {
    fontFamily: 'Inter',
    fontSize: 12,
    marginTop: 3,
    minWidth: 16,
  },
  listText: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 14,
    color: T.textPrimary,
    lineHeight: 22,
  },
  inlineTry: {
    paddingLeft: 8,
    paddingTop: 3,
  },
  inlineTryText: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '600',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ingredientPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  ingredientText: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '500',
  },
  tabSpacer: {
    height: 110,
  },
  photoCard: {
    alignItems: 'center',
    marginTop: 14,
    gap: 8,
  },
  photoFrame: {
    width: 132,
    height: 132,
    borderRadius: 22,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoCaption: {
    fontFamily: 'Inter',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  lockedBanner: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 8,
  },
  lockedTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  lockedBody: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  unlockBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1.5,
    marginTop: 4,
  },
  unlockBtnText: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  blurred: {
    opacity: 0.35,
  },
  emptyText: {
    fontFamily: 'Inter',
    fontSize: 14,
  },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backBtnText: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '600',
  },
});
