import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { BeforeAfterSlider } from '@/components/BeforeAfterSlider';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import { MnMWatermark } from '@/components/ui/MNM';
import { gotoHomeWithPrompt } from '@/features/analysis/deeplink';
import { captureViewWithWatermark, saveImageToLibrary, shareImage } from '@/features/export/image-export';
import { exportBeforeAfterVideo, saveVideoToLibrary, shareVideo } from '@/features/export/before-after-video';
import { useRole } from '@/features/role-provider/RoleProvider';
import { choose, confirm, notify } from '@/lib/dialog';
import { supabase } from '@/lib/supabase';
import { T } from '@/lib/tokens';
import type { Generation } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');

export default function StoracoDetailScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { accent, rgb, role } = useRole();

  // Back target depends on where we came from: a just-finished generation lands
  // here from Home, otherwise we arrived from History.
  const goBack = () => {
    if (from === 'home') {
      router.navigate('/(tabs)/home');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.navigate('/(tabs)/storico');
    }
  };
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const [generation, setGeneration] = useState<Generation | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  // Ref for watermarked image capture
  const watermarkViewRef = useRef<View>(null);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('generations')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        setGeneration(data);
        setIsFavorite(data?.is_favorite ?? false);
        setLoading(false);
      });
  }, [id]);

  const handleToggleFavorite = async () => {
    if (!generation) return;
    const next = !isFavorite;
    setIsFavorite(next);
    await supabase
      .from('generations')
      .update({ is_favorite: next })
      .eq('id', generation.id);
  };

  const handleRegenerate = () => {
    if (!generation) return;
    // Prefill Home with both the original prompt AND the original photo, so the
    // user can regenerate straight away (just tap GENERATE) — not only the text.
    gotoHomeWithPrompt(generation.category, generation.prompt, generation.original_photo);
  };

  const handleDelete = async () => {
    const ok = await confirm(
      'Delete Look',
      'Are you sure you want to delete this look? This cannot be undone.',
      'Delete',
      { destructive: true },
    );
    if (!ok || !generation) return;
    setActionMessage('Deleting...');
    setActionLoading(true);
    await supabase.from('generations').delete().eq('id', generation.id);
    setActionLoading(false);
    goBack();
  };

  const handleExportImage = async () => {
    if (!generation?.generated_photo) return;
    try {
      setActionMessage('Exporting image...');
      setActionLoading(true);
      const uri = await captureViewWithWatermark(watermarkViewRef);
      const action = await choose('Export Image', 'What would you like to do with this image?', [
        { label: 'Save to Gallery', value: 'save' as const },
        { label: 'Share', value: 'share' as const },
      ]);
      if (action === 'save') {
        try {
          await saveImageToLibrary(uri);
          notify('Saved', 'Image saved to your photo library.');
        } catch (e: any) {
          notify('Error', e?.message ?? 'Could not save image.');
        }
      } else if (action === 'share') {
        try {
          await shareImage(uri);
        } catch (e: any) {
          notify('Error', e?.message ?? 'Could not share image.');
        }
      }
      setActionLoading(false);
    } catch (e: any) {
      setActionLoading(false);
      notify('Export failed', e?.message ?? 'Could not export image.');
    }
  };

  const handleExportVideo = async () => {
    if (!generation?.original_photo || !generation?.generated_photo) {
      notify('Missing photos', 'Both before and after photos are required to export a video.');
      return;
    }
    try {
      setActionMessage('Creating video...');
      setActionLoading(true);
      const { localUri } = await exportBeforeAfterVideo(
        generation.original_photo,
        generation.generated_photo,
        4,
      );
      const action = await choose('Export Video', 'What would you like to do with this video?', [
        { label: 'Save to Gallery', value: 'save' as const },
        { label: 'Share', value: 'share' as const },
      ]);
      if (action === 'save') {
        try {
          await saveVideoToLibrary(localUri);
          notify('Saved', 'Video saved to your photo library.');
        } catch (e: any) {
          notify('Error', e?.message ?? 'Could not save video.');
        }
      } else if (action === 'share') {
        try {
          await shareVideo(localUri);
        } catch (e: any) {
          notify('Error', e?.message ?? 'Could not share video.');
        }
      }
      setActionLoading(false);
    } catch (e: any) {
      setActionLoading(false);
      if (e?.message?.includes('FFmpegKit not available')) {
        notify(
          'Native build required',
          'Video export requires a native build. Run expo prebuild and rebuild the dev client to enable this feature.',
        );
      } else {
        notify('Export failed', e?.message ?? 'Could not create video.');
      }
    }
  };

  if (loading) {
    return <LoadingOverlay visible message="Loading..." role={role} />;
  }

  if (!generation) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={{ color: T.textSecondary, fontFamily: 'Inter', fontSize: 14 }}>Look not found.</Text>
        <Pressable onPress={goBack} style={styles.backBtn}>
          <Text style={[styles.backBtnText, { color: accent }]}>← Go back</Text>
        </Pressable>
      </View>
    );
  }

  const dateStr = new Date(generation.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const label = (generation.subcategory ?? generation.category).replace('_', ' ');

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="sdGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="sdGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.40)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.12)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.36} fill="url(#sdGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.34} fill="url(#sdGlow2)" />
      </Svg>

      {/* Hidden watermark view for image capture — rendered off-screen */}
      {generation.generated_photo ? (
        <View ref={watermarkViewRef} style={styles.watermarkCapture} collapsable={false}>
          <Image source={{ uri: generation.generated_photo }} style={styles.watermarkImage} resizeMode="cover" />
          <View style={styles.watermarkBadge}>
            <Text style={styles.watermarkText}>Madame & Monsieur</Text>
          </View>
        </View>
      ) : null}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Animated.View style={styles.header} entering={FadeInDown.duration(350)}>
          <Pressable onPress={goBack} style={styles.backRow}>
            <Text style={[styles.backArrow, { color: accent }]}>←</Text>
            <Text style={[styles.backLabel, { color: T.textSecondary }]}>{from === 'home' ? 'Home' : 'History'}</Text>
          </Pressable>
          <View style={styles.headerMeta}>
            <Text style={[styles.categoryLabel, { color: accent }]}>{label}</Text>
            <Text style={styles.dateLabel}>{dateStr}</Text>
          </View>
        </Animated.View>

        {/* Before/After slider */}
        {generation.original_photo && generation.generated_photo ? (
          <Animated.View style={styles.sliderWrap} entering={FadeIn.delay(100).duration(500)}>
            <BeforeAfterSlider
              before={generation.original_photo}
              after={generation.generated_photo}
              height={420}
            />
            <MnMWatermark size={15} />
            <View style={styles.sliderLabels}>
              <Text style={[styles.sliderLabel, { color: T.textSecondary }]}>BEFORE</Text>
              <Text style={[styles.sliderLabel, { color: accent }]}>AFTER</Text>
            </View>
          </Animated.View>
        ) : (
          <View style={[styles.sliderPlaceholder, { backgroundColor: `rgba(${rgb},0.08)` }]}>
            <Text style={{ color: T.textSecondary, fontSize: 40 }}>🖼</Text>
          </View>
        )}

        {/* Prompt */}
        <Animated.View style={[styles.promptCard, { borderColor: `rgba(${rgb},0.2)` }]} entering={FadeInDown.delay(260).duration(400)}>
          <Text style={styles.promptLabel}>PROMPT</Text>
          <Text style={styles.promptText}>{generation.prompt}</Text>
        </Animated.View>

        {/* Action buttons */}
        <Animated.View style={styles.actionsGrid} entering={FadeInDown.delay(320).duration(400)}>
          {/* Favorite */}
          <Pressable
            style={[styles.actionBtn, { borderColor: isFavorite ? T.gold : `rgba(${rgb},0.25)`, backgroundColor: isFavorite ? T.goldTint : `rgba(${rgb},0.07)` }]}
            onPress={handleToggleFavorite}
          >
            <Text style={styles.actionIcon}>{isFavorite ? '⭐' : '☆'}</Text>
            <Text style={[styles.actionLabel, { color: isFavorite ? T.gold : T.textSecondary }]}>
              {isFavorite ? 'Favorited' : 'Favorite'}
            </Text>
          </Pressable>

          {/* Regenerate */}
          <Pressable
            style={[styles.actionBtn, { borderColor: `rgba(${rgb},0.25)`, backgroundColor: `rgba(${rgb},0.07)` }]}
            onPress={handleRegenerate}
          >
            <Text style={styles.actionIcon}>🔄</Text>
            <Text style={[styles.actionLabel, { color: T.textSecondary }]}>Regenerate</Text>
          </Pressable>

          {/* Export Image */}
          <Pressable
            style={[styles.actionBtn, { borderColor: `rgba(${rgb},0.25)`, backgroundColor: `rgba(${rgb},0.07)` }]}
            onPress={handleExportImage}
            disabled={!generation.generated_photo}
          >
            <Text style={styles.actionIcon}>🖼</Text>
            <Text style={[styles.actionLabel, { color: T.textSecondary }]}>Export Image</Text>
          </Pressable>

          {/* Export Video */}
          <Pressable
            style={[styles.actionBtn, { borderColor: `rgba(${rgb},0.25)`, backgroundColor: `rgba(${rgb},0.07)` }]}
            onPress={handleExportVideo}
            disabled={!generation.original_photo || !generation.generated_photo}
          >
            <Text style={styles.actionIcon}>🎬</Text>
            <Text style={[styles.actionLabel, { color: T.textSecondary }]}>Export Video</Text>
          </Pressable>
        </Animated.View>

        {/* Delete */}
        <Animated.View entering={FadeInDown.delay(380).duration(400)}>
          <Pressable style={styles.deleteBtn} onPress={handleDelete}>
            <Text style={styles.deleteBtnText}>Delete Look</Text>
          </Pressable>
        </Animated.View>

        <View style={styles.tabSpacer} />
      </ScrollView>

      <LoadingOverlay visible={actionLoading} message={actionMessage} role={role} />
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
    gap: 16,
  },
  header: {
    paddingHorizontal: 20,
    gap: 6,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backArrow: {
    fontFamily: 'Inter',
    fontSize: 18,
  },
  backLabel: {
    fontFamily: 'Inter',
    fontSize: 13,
  },
  headerMeta: {
    gap: 2,
  },
  categoryLabel: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 22,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  dateLabel: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: T.textSecondary,
  },
  sliderWrap: {
    paddingHorizontal: 18,
    gap: 8,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sliderLabel: {
    fontFamily: 'Inter',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  sliderPlaceholder: {
    marginHorizontal: 18,
    height: 280,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptCard: {
    marginHorizontal: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  promptLabel: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: T.textSecondary,
    letterSpacing: 1.5,
  },
  promptText: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textPrimary,
    lineHeight: 20,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 18,
  },
  actionBtn: {
    width: '47%',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 6,
  },
  actionIcon: {
    fontSize: 22,
  },
  actionLabel: {
    fontFamily: 'Inter',
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  deleteBtn: {
    marginHorizontal: 18,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,60,60,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,60,60,0.07)',
  },
  deleteBtnText: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,100,100,0.9)',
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
  tabSpacer: {
    height: 110,
  },
  // Hidden view used for watermark capture (off-screen position)
  watermarkCapture: {
    position: 'absolute',
    top: -9999,
    left: -9999,
    width: 1080,
    height: 1920,
  },
  watermarkImage: {
    width: 1080,
    height: 1920,
  },
  watermarkBadge: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  watermarkText: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 36,
    color: 'rgba(255,255,255,0.80)',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
});
