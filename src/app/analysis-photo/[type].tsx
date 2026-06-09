import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { AnalysisLoadingOverlay } from '@/components/AnalysisLoadingOverlay';
import { RoleGlowButton } from '@/components/ui/MNM';
import { choose, notify } from '@/lib/dialog';
import { SubscriptionModal } from '@/components/SubscriptionModal';
import { UnlockModal } from '@/components/UnlockModal';
import { useAnalysisStore } from '@/features/analysis/analysis-store';
import type { AnalysisType } from '@/features/analysis/gemini-analysis';
import type { GenderRole } from '@/types';
import { useAuthStore } from '@/lib/auth-store';
import { T } from '@/lib/tokens';

const { width: SW, height: SH } = Dimensions.get('window');

const META: Record<AnalysisType, { title: string; icon: string; requirement: string; tip: string }> = {
  armocromia: {
    title: 'Color Analysis',
    icon: '🎨',
    requirement: 'Selfie with natural light',
    tip: 'Face the window, no filters, no heavy makeup.',
  },
  glow_up: {
    title: 'Glow Up Guide',
    icon: '✨',
    requirement: 'Clear front-facing selfie',
    tip: 'Hair visible, neutral expression, good lighting.',
  },
  body_type: {
    title: 'Body Type',
    icon: '🧬',
    requirement: 'Full body photo',
    tip: 'Standing straight, fitted clothing, plain background.',
  },
  skincare: {
    title: 'Skincare',
    icon: '🌿',
    requirement: 'Bare skin selfie',
    tip: 'No makeup, natural light, neutral expression.',
  },
};

export default function AnalysisPhotoScreen() {
  const { type } = useLocalSearchParams<{ type: AnalysisType }>();
  const user = useAuthStore((s) => s.user);
  // Outside the (tabs) layout → no RoleProvider. Read role from the store so
  // the theme matches the active role (Madame vs Monsieur).
  const role: GenderRole = (user?.active_role ?? 'madame') as GenderRole;
  const accent = T[role].accent;
  const rgb = T[role].rgb;
  const runAnalysis = useAnalysisStore((s) => s.runAnalysis);
  const isRunning = useAnalysisStore((s) => s.isRunning);

  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const meta = type ? META[type] : null;

  const [photoUri, setPhotoUri] = useState<string | null>(user?.avatar_url ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);

  if (!meta || !type) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={{ color: T.textSecondary }}>Invalid analysis type</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={[styles.backBtnText, { color: accent }]}>← Go back</Text>
        </Pressable>
      </View>
    );
  }

  const aspect: [number, number] = type === 'body_type' ? [3, 4] : [1, 1];

  const pickImage = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          notify('Permission required', 'Camera access is needed to take a photo.');
          return;
        }
        const r = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.85,
          allowsEditing: Platform.OS !== 'web',
          aspect,
        });
        if (!r.canceled && r.assets[0]) setPhotoUri(r.assets[0].uri);
      } else {
        if (Platform.OS !== 'web') {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            notify('Permission required', 'Photo library access is needed.');
            return;
          }
        }
        const r = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.85,
          allowsEditing: Platform.OS !== 'web',
          aspect,
        });
        if (!r.canceled && r.assets[0]) setPhotoUri(r.assets[0].uri);
      }
    } catch (e: any) {
      console.error('[analysis-photo] pickImage failed:', e);
      notify('Error', e?.message ?? 'Could not open the picker.');
    }
  };

  const handlePickPhoto = async () => {
    // On web, native cameras aren't reliable: go straight to library.
    if (Platform.OS === 'web') {
      pickImage('library');
      return;
    }
    const source = await choose('Add Photo', 'Where do you want to get the photo from?', [
      { label: 'Take Photo', value: 'camera' as const },
      { label: 'Choose from Gallery', value: 'library' as const },
    ]);
    if (source) pickImage(source);
  };

  const handleAnalyze = async () => {
    if (!photoUri) {
      notify('Photo Required', 'Please add a photo to continue.');
      return;
    }
    setSubmitting(true);
    try {
      await runAnalysis(type, photoUri);
      // success (locked or unlocked) → go to detail; locked state shows blurred result + paywall
      router.replace({ pathname: '/(tabs)/analisi/[type]', params: { type } });
    } catch (e: any) {
      const msg = e?.message ?? 'Could not run analysis.';
      notify('Analysis Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="apGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="apGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.36} fill="url(#apGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.34} fill="url(#apGlow2)" />
      </Svg>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={styles.header} entering={FadeInDown.duration(360)}>
          <Pressable onPress={() => router.back()} style={styles.backRow}>
            <Text style={[styles.backArrow, { color: accent }]}>←</Text>
            <Text style={[styles.backLabel, { color: T.textSecondary }]}>Analysis</Text>
          </Pressable>
          <Text style={[styles.title, { color: accent }]}>
            {meta.icon}  {meta.title}
          </Text>
          <Text style={styles.subtitle}>{meta.requirement}</Text>
        </Animated.View>

        {/* Photo card */}
        <Animated.View
          style={styles.photoSection}
          entering={FadeInDown.delay(100).duration(420)}
        >
          <Pressable
            onPress={handlePickPhoto}
            style={[
              styles.photoBox,
              {
                borderColor: photoUri ? accent : `rgba(${rgb},0.35)`,
                backgroundColor: `rgba(${rgb},0.08)`,
                shadowColor: accent,
                shadowOpacity: photoUri ? 0.4 : 0.15,
              },
            ]}
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.photoImg} />
            ) : (
              <View style={styles.photoEmpty}>
                <Text style={[styles.photoPlus, { color: accent }]}>+</Text>
                <Text style={[styles.photoEmptyLabel, { color: T.textSecondary }]}>
                  Tap to add photo
                </Text>
              </View>
            )}
          </Pressable>

          {photoUri && (
            <Pressable onPress={handlePickPhoto} style={styles.changeBtn}>
              <Text style={[styles.changeBtnText, { color: accent }]}>Change photo</Text>
            </Pressable>
          )}
        </Animated.View>

        {/* Tip */}
        <Animated.View
          style={[styles.tipCard, { borderColor: `rgba(${rgb},0.22)` }]}
          entering={FadeInDown.delay(180).duration(420)}
        >
          <Text style={[styles.tipLabel, { color: T.gold }]}>✦ TIP</Text>
          <Text style={styles.tipText}>{meta.tip}</Text>
        </Animated.View>

        {/* Credits */}
        {user && (
          <Animated.View entering={FadeInDown.delay(240).duration(420)}>
            <Text style={[styles.creditsText, { color: T.textSecondary }]}>
              {user.analyses_remaining} analysis credit{user.analyses_remaining !== 1 ? 's' : ''} remaining · 1 will be used
            </Text>
          </Animated.View>
        )}

        {/* CTA */}
        <Animated.View
          style={styles.ctaWrap}
          entering={FadeInDown.delay(300).duration(420)}
        >
          <RoleGlowButton
            role={role}
            label={submitting ? 'ANALYZING...' : 'ANALYZE ✦'}
            onPress={handleAnalyze}
            disabled={!photoUri || submitting}
          />
        </Animated.View>

        <View style={styles.tabSpacer} />
      </ScrollView>

      <AnalysisLoadingOverlay
        visible={submitting || isRunning === type}
        photoUri={photoUri}
        role={role}
      />

      <UnlockModal
        visible={showUnlock}
        role={role}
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
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: 56,
    paddingHorizontal: 20,
    gap: 18,
  },
  header: {
    gap: 4,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 6,
    paddingRight: 12,
    marginBottom: 6,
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
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textSecondary,
    marginTop: 2,
  },
  photoSection: {
    alignItems: 'center',
    gap: 10,
  },
  photoBox: {
    width: SW - 80,
    height: SW - 80,
    maxWidth: 320,
    maxHeight: 320,
    borderRadius: 24,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoEmpty: {
    alignItems: 'center',
    gap: 6,
  },
  photoPlus: {
    fontSize: 60,
    fontFamily: 'Georgia',
  },
  photoEmptyLabel: {
    fontFamily: 'Inter',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  changeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  changeBtnText: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  tipCard: {
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  tipLabel: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  tipText: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textPrimary,
    lineHeight: 20,
  },
  creditsText: {
    fontFamily: 'Inter',
    fontSize: 11,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  ctaWrap: {
    paddingTop: 4,
  },
  tabSpacer: {
    height: 110,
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
