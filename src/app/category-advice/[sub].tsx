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
import { gotoHomeWithPrompt } from '@/features/analysis/deeplink';
import {
  analyzeCategoryAdvice,
  type CategoryAdviceResult,
} from '@/features/analysis/gemini-analysis';
import { getCategoryFocus } from '@/features/generation/categories';
import { useAuthStore } from '@/lib/auth-store';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');

export default function CategoryAdviceScreen() {
  const params = useLocalSearchParams<{ category?: string; sub?: string; label?: string }>();
  const category = params.category ?? 'mix';
  const sub = params.sub && params.sub !== '_' ? params.sub : undefined;
  const label = params.label ?? 'Advice';

  const user = useAuthStore((s) => s.user);
  // This screen lives OUTSIDE the (tabs) layout, so it isn't wrapped by
  // RoleProvider. Read the active role straight from the store instead, so the
  // theme matches the role the user is actually in (Madame vs Monsieur).
  const role: GenderRole = (user?.active_role ?? 'madame') as GenderRole;
  const accent = T[role].accent;
  const rgb = T[role].rgb;

  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const [photoUri, setPhotoUri] = useState<string | null>(user?.avatar_url ?? null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CategoryAdviceResult | null>(null);

  const focus = getCategoryFocus(category, sub);

  const pickImage = async (source: 'camera' | 'library') => {
    try {
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.85,
        allowsEditing: Platform.OS !== 'web',
        aspect: [1, 1],
      };
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          notify('Permission required', 'Camera access is needed to take a photo.');
          return;
        }
        const r = await ImagePicker.launchCameraAsync(opts);
        if (!r.canceled && r.assets[0]) setPhotoUri(r.assets[0].uri);
      } else {
        if (Platform.OS !== 'web') {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            notify('Permission required', 'Photo library access is needed.');
            return;
          }
        }
        const r = await ImagePicker.launchImageLibraryAsync(opts);
        if (!r.canceled && r.assets[0]) setPhotoUri(r.assets[0].uri);
      }
    } catch (e: any) {
      console.error('[category-advice] pickImage failed:', e);
      notify('Error', e?.message ?? 'Could not open the picker.');
    }
  };

  const handlePickPhoto = async () => {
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
    setRunning(true);
    try {
      const res = await analyzeCategoryAdvice({ category, subcategory: sub, focus, photoUri, role });
      setResult(res);
    } catch (e: any) {
      console.error('[category-advice] analyze failed:', e);
      notify('Analysis Error', e?.message ?? 'Could not run analysis.');
    } finally {
      setRunning(false);
    }
  };

  const handleSeeItOnMe = () => {
    if (!result) return;
    gotoHomeWithPrompt(category, result.suggestedPrompt, photoUri);
  };

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="caGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="caGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.36} fill="url(#caGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.34} fill="url(#caGlow2)" />
      </Svg>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={styles.header} entering={FadeInDown.duration(360)}>
          <Pressable onPress={() => router.back()} style={styles.backRow}>
            <Text style={[styles.backArrow, { color: accent }]}>←</Text>
            <Text style={[styles.backLabel, { color: T.textSecondary }]}>Analysis</Text>
          </Pressable>
          <Text style={[styles.title, { color: accent }]}>{label} advice</Text>
          <Text style={styles.subtitle}>Personalized tips for your {focus}</Text>
        </Animated.View>

        {!result ? (
          <>
            {/* Photo picker */}
            <Animated.View style={styles.photoSection} entering={FadeInDown.delay(100).duration(420)}>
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
                    <Text style={[styles.photoEmptyLabel, { color: T.textSecondary }]}>Tap to add photo</Text>
                  </View>
                )}
              </Pressable>
              {photoUri && (
                <Pressable onPress={handlePickPhoto} style={styles.changeBtn}>
                  <Text style={[styles.changeBtnText, { color: accent }]}>Change photo</Text>
                </Pressable>
              )}
            </Animated.View>

            <Animated.View style={[styles.tipCard, { borderColor: `rgba(${rgb},0.22)` }]} entering={FadeInDown.delay(180).duration(420)}>
              <Text style={[styles.tipLabel, { color: T.gold }]}>✦ TIP</Text>
              <Text style={styles.tipText}>
                Use a clear, well-lit photo where your {focus} is visible. This gives the most accurate advice.
              </Text>
            </Animated.View>

            <Animated.View style={styles.ctaWrap} entering={FadeInDown.delay(260).duration(420)}>
              <RoleGlowButton
                role={role}
                label={running ? 'ANALYZING...' : 'GET ADVICE ✦'}
                onPress={handleAnalyze}
                disabled={!photoUri || running}
              />
            </Animated.View>
          </>
        ) : (
          <>
            {/* Result */}
            <Animated.View style={[styles.bestCard, { borderColor: accent }]} entering={FadeInDown.duration(420)}>
              <Text style={[styles.bestLabel, { color: T.gold }]}>✦ BEST FOR YOU</Text>
              <Text style={styles.bestPick}>{result.bestPick}</Text>
            </Animated.View>

            <Animated.View style={[styles.section, { borderColor: `rgba(${rgb},0.22)` }]} entering={FadeInDown.delay(80).duration(420)}>
              <Text style={[styles.sectionTitle, { color: accent }]}>Why it suits you</Text>
              {result.advice.map((a, i) => (
                <View key={i} style={styles.bullet}>
                  <Text style={[styles.bulletDot, { color: T.gold }]}>✦</Text>
                  <Text style={styles.bulletText}>{a}</Text>
                </View>
              ))}
            </Animated.View>

            {result.avoid?.length > 0 && (
              <Animated.View style={[styles.section, { borderColor: `rgba(${rgb},0.22)` }]} entering={FadeInDown.delay(140).duration(420)}>
                <Text style={[styles.sectionTitle, { color: accent }]}>Better to avoid</Text>
                {result.avoid.map((a, i) => (
                  <View key={i} style={styles.bullet}>
                    <Text style={[styles.bulletDot, { color: T.textSecondary }]}>✕</Text>
                    <Text style={styles.bulletText}>{a}</Text>
                  </View>
                ))}
              </Animated.View>
            )}

            {/* Flow → Home */}
            <Animated.View style={styles.ctaWrap} entering={FadeInDown.delay(200).duration(420)}>
              <RoleGlowButton role={role} label="✦ SEE IT ON ME" onPress={handleSeeItOnMe} />
              <Pressable onPress={() => setResult(null)} style={styles.againBtn}>
                <Text style={[styles.againText, { color: T.textSecondary }]}>Try another photo</Text>
              </Pressable>
            </Animated.View>
          </>
        )}

        <View style={styles.tabSpacer} />
      </ScrollView>

      <AnalysisLoadingOverlay visible={running} photoUri={photoUri} role={role} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0818', overflow: 'hidden', width: '100%', height: '100%' },
  scroll: { flex: 1 },
  content: { paddingTop: 56, paddingHorizontal: 20, gap: 18 },
  header: { gap: 4 },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 6,
    paddingRight: 12,
    marginBottom: 6,
  },
  backArrow: { fontFamily: 'Inter', fontSize: 18 },
  backLabel: { fontFamily: 'Inter', fontSize: 13 },
  title: { fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 26, fontWeight: '700' },
  subtitle: { fontFamily: 'Inter', fontSize: 13, color: T.textSecondary, marginTop: 2 },
  photoSection: { alignItems: 'center', gap: 10 },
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
  photoImg: { width: '100%', height: '100%' },
  photoEmpty: { alignItems: 'center', gap: 6 },
  photoPlus: { fontSize: 60, fontFamily: 'Georgia' },
  photoEmptyLabel: { fontFamily: 'Inter', fontSize: 12, letterSpacing: 0.8 },
  changeBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  changeBtnText: { fontFamily: 'Inter', fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
  tipCard: { backgroundColor: 'rgba(10,8,24,0.52)', borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
  tipLabel: { fontFamily: 'Inter', fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  tipText: { fontFamily: 'Inter', fontSize: 13, color: T.textPrimary, lineHeight: 20 },
  ctaWrap: { paddingTop: 4, gap: 12 },
  bestCard: {
    backgroundColor: 'rgba(10,8,24,0.6)',
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 18,
    gap: 6,
  },
  bestLabel: { fontFamily: 'Inter', fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  bestPick: { fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 20, fontWeight: '700', color: T.textPrimary, lineHeight: 28 },
  section: {
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 15, fontWeight: '600' },
  bullet: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  bulletDot: { fontFamily: 'Inter', fontSize: 12, marginTop: 2 },
  bulletText: { flex: 1, fontFamily: 'Inter', fontSize: 13, color: T.textPrimary, lineHeight: 20 },
  againBtn: { alignItems: 'center', paddingVertical: 6 },
  againText: { fontFamily: 'Inter', fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
  tabSpacer: { height: 110 },
});
