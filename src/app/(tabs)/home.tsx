import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { MNMLogo, RoleGlowButton } from '@/components/ui/MNM';
import { AnalysisLoadingOverlay } from '@/components/AnalysisLoadingOverlay';
import { PhotoSlot } from '@/components/PhotoSlot';
import { useRole } from '@/features/role-provider/RoleProvider';
import {
  MACRO_CATEGORIES,
  PRESETS_BY_SUB,
  getInputPlaceholder,
  getVisibleSubs,
  isFreeFormMacro,
  isMacroMixSub,
} from '@/features/generation/categories';
import { useGenerationStore } from '@/features/generation/generation-store';
import { useAuthStore } from '@/lib/auth-store';
import { T } from '@/lib/tokens';

const { width: SW, height } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Status lines for the generation loading overlay (generation is slower than
// analysis, so the phases describe the image-creation steps).
const GENERATION_PHASES = [
  'Reading your photo',
  'Designing your new look',
  'Painting the details',
  'Adding the finishing touch',
];

function Pill({
  active,
  rgb,
  accent,
  onPress,
  children,
  style,
  pressScale = 0.94,
}: {
  active: boolean;
  rgb: string;
  accent: string;
  onPress: () => void;
  children: React.ReactNode;
  style: any;
  pressScale?: number;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      style={[
        style,
        anim,
        {
          borderColor: active ? accent : `rgba(${rgb},0.25)`,
          backgroundColor: active ? `rgba(${rgb},0.25)` : `rgba(${rgb},0.07)`,
          shadowColor: accent,
          shadowOpacity: active ? 0.4 : 0,
          shadowRadius: 10,
        },
      ]}
      onPressIn={() => { s.value = withSpring(pressScale); }}
      onPressOut={() => { s.value = withSpring(1); }}
      onPress={onPress}
    >
      {children}
    </AnimatedPressable>
  );
}

export default function HomeScreen() {
  const { accent, rgb, role } = useRole();
  const user = useAuthStore((s) => s.user);
  const params = useLocalSearchParams<{ category?: string; prompt?: string }>();

  const mainPhoto = useGenerationStore((s) => s.mainPhoto);
  const referencePhotos = useGenerationStore((s) => s.referencePhotos);
  const prompt = useGenerationStore((s) => s.prompt);
  const activeCategory = useGenerationStore((s) => s.activeCategory);
  const activeSubcategory = useGenerationStore((s) => s.activeSubcategory);
  const activePreset = useGenerationStore((s) => s.activePreset);
  const isGenerating = useGenerationStore((s) => s.isGenerating);
  const lastResult = useGenerationStore((s) => s.lastResult);

  const setMainPhoto = useGenerationStore((s) => s.setMainPhoto);
  const addReferencePhoto = useGenerationStore((s) => s.addReferencePhoto);
  const removeReferencePhoto = useGenerationStore((s) => s.removeReferencePhoto);
  const setPrompt = useGenerationStore((s) => s.setPrompt);
  const setCategory = useGenerationStore((s) => s.setCategory);
  const setPreset = useGenerationStore((s) => s.setPreset);
  const setDeeplinkPrompt = useGenerationStore((s) => s.setDeeplinkPrompt);
  const generate = useGenerationStore((s) => s.generate);
  const clearLastResult = useGenerationStore((s) => s.clearLastResult);

  // Deeplinks from the analysis flow ("See it on me" / "Try this look") now
  // prefill the generation store directly (prompt + free-form macro + photo)
  // before navigating here — see gotoHomeWithPrompt — so the user only has to
  // tap GENERATE. We keep this param-based path as a backwards-compatible
  // fallback for any older links that still pass category/prompt in the URL.
  useEffect(() => {
    if (params.category && params.prompt) {
      setDeeplinkPrompt(params.category, params.prompt);
    }
  }, [params.category, params.prompt]);

  // When a generation finishes, go straight to its detail in History — that's
  // the natural home for a finished look (slider, prompt, export, favorite),
  // rather than a one-off modal over Home. Clear lastResult so re-entering Home
  // doesn't re-navigate.
  useEffect(() => {
    if (lastResult && !isGenerating) {
      const id = lastResult.id;
      clearLastResult();
      router.push({ pathname: '/(tabs)/storico/[id]', params: { id, from: 'home' } });
    }
  }, [lastResult, isGenerating]);

  // Pick (or replace) the main photo — used both for the empty placeholder and
  // the "Change photo" chip, so the user can always swap the photo.
  const pickMainPhoto = async () => {
    if (isGenerating) return;
    const ImagePicker = require('expo-image-picker');
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]) {
      setMainPhoto(result.assets[0].uri);
    }
  };

  const visibleSubs = activeCategory ? getVisibleSubs(activeCategory, role) : [];
  // Free-text combo mode: the global "All" macro, or any per-macro "Mix" sub.
  const freeForm = isFreeFormMacro(activeCategory) || isMacroMixSub(activeSubcategory);
  // The prompt/refs area is ready once a subcategory is picked, or when the
  // free-form "All" macro is active (which has no subcategories).
  const inputReady = !!activeSubcategory || isFreeFormMacro(activeCategory);
  // Presets come from the active subcategory, or from the "All" macro itself
  // (which has no subcategory but still offers total-look presets).
  const presetKey = activeSubcategory ?? (isFreeFormMacro(activeCategory) ? 'all' : null);
  const presets = presetKey ? PRESETS_BY_SUB[presetKey] ?? [] : [];

  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  return (
    <View style={styles.screen}>
      {/* Background role glows SVG */}
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={height}>
        <Defs>
          <RadialGradient id="hmGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.50)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.16)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="hmGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={height * 0.30} fill="url(#hmGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={height} rx={SW * 0.70} ry={height * 0.32} fill="url(#hmGlow2)" />
      </Svg>

      {/* Photo area — tap anywhere on the photo (or "Change photo") to replace it */}
      <Animated.View style={styles.photoArea} entering={FadeIn.duration(500)}>
        <Pressable style={styles.photo} onPress={pickMainPhoto}>
          {mainPhoto ? (
            <Image source={{ uri: mainPhoto }} style={styles.photo} />
          ) : (
            <View style={[styles.photoPlaceholder, { borderColor: `rgba(${rgb},0.3)` }]}>
              <Text style={[styles.photoPlaceholderText, { color: T.textSecondary }]}>
                Tap to select photo
              </Text>
            </View>
          )}
        </Pressable>
      </Animated.View>

      {/* Floating header */}
      <View style={styles.floatingHeader}>
        <MNMLogo size={16} />
        <View style={[styles.avatarCircle, { borderColor: T.gold, backgroundColor: `rgba(${rgb},0.2)` }]}>
          {user?.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarEmoji}>👤</Text>
          )}
        </View>
      </View>

      {/* Bottom glass card */}
      <Animated.View
        style={[styles.bottomCard, { borderColor: `rgba(${rgb},0.2)` }]}
        entering={FadeIn.duration(500).easing(Easing.out(Easing.cubic))}
      >
        <ScrollView
          style={styles.bottomScroll}
          contentContainerStyle={styles.bottomScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        {/* Macro category scroll — header row with optional Back chip */}
        <View style={styles.macroRow}>
          {activeSubcategory && (
            <Pressable
              style={[styles.backBtn, { borderColor: `rgba(${rgb},0.35)`, backgroundColor: `rgba(${rgb},0.10)` }]}
              onPress={() => setCategory(activeCategory, null)}
              hitSlop={10}
            >
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                <Path d="M15 18l-6-6 6-6" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <Text style={[styles.backBtnText, { color: accent }]}>Back</Text>
            </Pressable>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            <View style={styles.categoryRow}>
              {MACRO_CATEGORIES.map((cat) => (
                <Pill
                  key={cat.id}
                  active={activeCategory === cat.id}
                  rgb={rgb}
                  accent={accent}
                  onPress={() => setCategory(cat.id)}
                  style={styles.categoryPill}
                >
                  <Text style={[styles.categoryText, { color: activeCategory === cat.id ? T.textPrimary : T.textSecondary, fontWeight: activeCategory === cat.id ? '600' : '400' }]}>
                    {cat.label}
                  </Text>
                </Pill>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Subcategory scroll */}
        {activeCategory && visibleSubs.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subCategoryScroll}>
            <View style={styles.categoryRow}>
              {visibleSubs.map((sub) => (
                <Pill
                  key={sub.id}
                  active={activeSubcategory === sub.id}
                  rgb={rgb}
                  accent={accent}
                  onPress={() => setCategory(activeCategory, sub.id)}
                  style={styles.subCategoryPill}
                  pressScale={0.96}
                >
                  <Text style={[styles.subCategoryText, { color: activeSubcategory === sub.id ? T.textPrimary : T.textSecondary, fontWeight: activeSubcategory === sub.id ? '600' : '400' }]}>
                    {sub.label}
                  </Text>
                </Pill>
              ))}
            </View>
          </ScrollView>
        )}

        {/* Reference photos */}
        {inputReady && (
          <View style={styles.refPhotosSection}>
            <Text style={styles.refPhotosLabel}>Reference Photos (up to 5)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.refPhotosRow}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <PhotoSlot
                    key={i}
                    uri={referencePhotos[i] ?? null}
                    onSelect={addReferencePhoto}
                    onRemove={() => removeReferencePhoto(i)}
                    size={68}
                    role={role}
                    removable={!!referencePhotos[i]}
                  />
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Presets row */}
        {inputReady && presets.length > 0 && (
          <View style={styles.presetsSection}>
            <View style={styles.presetsHeader}>
              <Text style={styles.presetsLabel}>Presets</Text>
              <Text style={[styles.presetsForYou, { color: T.gold }]}>✦</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.presetsRow}>
                {presets.map((p) => (
                  <Pill
                    key={p.label}
                    active={activePreset === p.label}
                    rgb={rgb}
                    accent={accent}
                    onPress={() => setPreset(p.label, p.prompt)}
                    style={styles.presetPill}
                  >
                    <Text style={[styles.presetText, { color: activePreset === p.label ? T.textPrimary : T.textSecondary }]}>
                      {p.label}
                    </Text>
                  </Pill>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Text input — always usable once a subcategory or "Mix / All" is active */}
        {inputReady && (
          <View style={[styles.inputRow, { borderColor: `rgba(${rgb},0.22)` }]}>
            <TextInput
              style={styles.input}
              value={prompt}
              onChangeText={setPrompt}
              placeholder={getInputPlaceholder(activeCategory, activeSubcategory)}
              placeholderTextColor={T.textSecondary}
              editable={!isGenerating}
              multiline={freeForm}
            />
          </View>
        )}

        <RoleGlowButton
          role={role}
          onPress={() => generate()}
          disabled={!mainPhoto || !prompt || !inputReady || isGenerating}
          label="GENERATE ✦"
        />
        </ScrollView>
      </Animated.View>

      {/* Loading overlay — SAME component (so identical colors & design as the
          analysis overlay), only the copy and pacing differ. Generation is much
          slower than analysis, so phases advance slowly (~6s each) and the final
          phase creeps over ~22s, keeping the percentage believable, not racing
          to 80% in a couple of seconds. */}
      <AnalysisLoadingOverlay
        visible={isGenerating}
        photoUri={mainPhoto}
        role={role}
        title="Creating your look"
        phases={GENERATION_PHASES}
        phaseMs={6000}
        lastCreepMs={22000}
      />

      {/* Spacer for tab bar */}
      <View style={{ height: 90 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
    overflow: 'hidden',
  },
  photoArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.52,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
    borderWidth: 0,
    resizeMode: 'cover',
  },
  photoPlaceholder: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  photoPlaceholderText: {
    fontFamily: 'Inter',
    fontSize: 14,
  },
  floatingHeader: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarEmoji: {
    fontSize: 16,
  },
  bottomCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: height * 0.45,
    backgroundColor: 'rgba(10,8,24,0.88)',
    borderTopWidth: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    zIndex: 5,
  },
  bottomScroll: {
    flex: 1,
  },
  bottomScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 130,
    gap: 14,
  },
  macroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 50,
    borderWidth: 1,
  },
  backBtnText: {
    fontFamily: 'Inter',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  categoryScroll: {
    flexGrow: 0,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  categoryPill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 50,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
  },
  categoryText: {
    fontFamily: 'Inter',
    fontSize: 12,
  },
  subCategoryScroll: {
    flexGrow: 0,
  },
  subCategoryPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 50,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 0 },
  },
  subCategoryText: {
    fontFamily: 'Inter',
    fontSize: 11,
  },
  refPhotosSection: {
    gap: 8,
  },
  refPhotosLabel: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: T.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  refPhotosRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  presetsSection: {
    gap: 8,
  },
  presetsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetsLabel: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: T.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  presetsForYou: {
    fontFamily: 'Inter',
    fontSize: 10,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 7,
  },
  presetPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 50,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 0 },
  },
  presetText: {
    fontFamily: 'Inter',
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textPrimary,
  },
});
