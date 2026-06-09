import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Dimensions, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { useRole } from '@/features/role-provider/RoleProvider';
import { useAuthStore } from '@/lib/auth-store';
import { supabase } from '@/lib/supabase';
import { T } from '@/lib/tokens';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { Analysis, Generation } from '@/types';

type HistoryFilter = 'all' | 'generations' | 'analyses' | 'favorites';

interface HistoryItemData {
  kind: 'generation' | 'analysis';
  id: string;
  created_at: string;
  // generation
  generated_photo?: string | null;
  original_photo?: string | null;
  category?: string;
  subcategory?: string | null;
  // analysis
  analysis_type?: 'armocromia' | 'glow_up' | 'body_type' | 'skincare';
}

const ANALYSIS_ICONS: Record<string, string> = {
  armocromia: '🎨',
  glow_up: '✨',
  body_type: '🧬',
  skincare: '🌿',
};

const ANALYSIS_LABELS: Record<string, string> = {
  armocromia: 'Color Analysis',
  glow_up: 'Glow Up',
  body_type: 'Body Type',
  skincare: 'Skincare',
};

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function HistoryItem({
  item,
  index,
  rgb,
  accent,
}: {
  item: HistoryItemData;
  index: number;
  rgb: string;
  accent: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const dateStr = new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const isAnalysis = item.kind === 'analysis';
  const label = isAnalysis
    ? ANALYSIS_LABELS[item.analysis_type ?? ''] ?? 'Analysis'
    : (item.subcategory ?? item.category ?? '').replace('_', ' ');

  const onPress = () => {
    if (isAnalysis) {
      // Mark the origin so the detail's back button returns to History, not to
      // the Analisi tab stack (these detail routes are shared between flows).
      router.push({ pathname: '/(tabs)/analisi/[type]', params: { type: item.analysis_type!, from: 'history' } });
    } else {
      router.push({ pathname: '/(tabs)/storico/[id]', params: { id: item.id } });
    }
  };

  return (
    <Animated.View entering={FadeInDown.delay(100 + index * 70).duration(380)}>
      <AnimatedPressable
        style={[styles.item, anim, { borderColor: `rgba(${rgb},0.3)`, shadowColor: accent }]}
        onPressIn={() => { s.value = withSpring(0.96); }}
        onPressOut={() => { s.value = withSpring(1); }}
        onPress={onPress}
      >
        {isAnalysis ? (
          <View style={[styles.itemImage, styles.analysisCard, { backgroundColor: `rgba(${rgb},0.10)` }]}>
            <Text style={styles.analysisIcon}>{ANALYSIS_ICONS[item.analysis_type ?? ''] ?? '✦'}</Text>
            <Text style={[styles.analysisCardLabel, { color: accent }]} numberOfLines={2}>{label}</Text>
          </View>
        ) : item.generated_photo ? (
          <Image
            source={{ uri: item.generated_photo }}
            style={styles.itemImage}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.itemImage, styles.itemPlaceholder, { backgroundColor: `rgba(${rgb},0.08)` }]}>
            <Text style={{ color: T.textSecondary, fontSize: 22 }}>🖼</Text>
          </View>
        )}
        <View style={styles.itemOverlay}>
          <View style={styles.itemOverlayRow}>
            <View style={[styles.categoryBadge, { backgroundColor: `rgba(${rgb},0.2)`, borderColor: `rgba(${rgb},0.35)` }]}>
              <Text style={[styles.categoryText, { color: accent }]} numberOfLines={1}>
                {isAnalysis ? `✦ ${label}` : label}
              </Text>
            </View>
            <Text style={styles.dateText}>{dateStr}</Text>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

export default function StoricoScreen() {
  const { accent, rgb, role } = useRole();
  const user = useAuthStore((s) => s.user);
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const [items, setItems] = useState<HistoryItemData[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const fetchHistory = useCallback(async () => {
    if (!user) return;
    const activeRole = user.active_role ?? 'madame';

    // 'favorites' shows only favorited generations (analyses can't be favorited).
    const wantGenerations = filter !== 'analyses';
    const wantAnalyses = filter !== 'generations' && filter !== 'favorites';

    let genQuery = supabase
      .from('generations')
      .select('*')
      .eq('user_id', user.id)
      .eq('role', activeRole)
      .order('created_at', { ascending: false });
    if (filter === 'favorites') genQuery = genQuery.eq('is_favorite', true);

    const [genRes, anaRes] = await Promise.all([
      wantGenerations ? genQuery : Promise.resolve({ data: [] as Generation[] }),
      wantAnalyses
        ? supabase
            .from('analyses')
            .select('*')
            .eq('user_id', user.id)
            .eq('role', activeRole)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] as Analysis[] }),
    ]);

    const generations: HistoryItemData[] = (genRes.data ?? []).map((g: any) => ({
      kind: 'generation',
      id: g.id,
      created_at: g.created_at,
      generated_photo: g.generated_photo,
      original_photo: g.original_photo,
      category: g.category,
      subcategory: g.subcategory,
    }));

    const analyses: HistoryItemData[] = (anaRes.data ?? []).map((a: any) => ({
      kind: 'analysis',
      id: a.id,
      created_at: a.created_at,
      analysis_type: a.type,
    }));

    // Merge + sort by date desc
    const merged = [...generations, ...analyses].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

    setItems(merged);
  }, [user, filter]);

  // Reload every time the tab regains focus, so favorites toggled on the detail
  // screen (and new generations) show up immediately without a manual refresh.
  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [fetchHistory]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchHistory();
    setRefreshing(false);
  };

  const leftCol = items.filter((_, i) => i % 2 === 0);
  const rightCol = items.filter((_, i) => i % 2 === 1);

  return (
    <View style={styles.screen}>
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="hsGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.45)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.14)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="hsGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.40)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.12)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.34} fill="url(#hsGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.32} fill="url(#hsGlow2)" />
      </Svg>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent} />}
      >
        <Animated.View style={styles.header} entering={FadeInDown.duration(400)}>
          <Text style={[styles.title, { color: accent }]}>Your History</Text>
          <Text style={[styles.counter, { color: T.gold }]}>{items.length} item{items.length !== 1 ? 's' : ''}</Text>
        </Animated.View>

        {/* Filter tabs */}
        <Animated.View
          style={styles.filterRow}
          entering={FadeInDown.delay(50).duration(380)}
        >
          {(['all', 'generations', 'analyses', 'favorites'] as HistoryFilter[]).map((f) => {
            const active = filter === f;
            const labelMap: Record<HistoryFilter, string> = {
              all: 'All',
              generations: 'Generations',
              analyses: 'Analyses',
              favorites: '★ Favorites',
            };
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={[
                  styles.filterTab,
                  {
                    borderColor: active ? accent : `rgba(${rgb},0.25)`,
                    backgroundColor: active ? `rgba(${rgb},0.22)` : `rgba(${rgb},0.06)`,
                    shadowColor: accent,
                    shadowOpacity: active ? 0.4 : 0,
                  },
                ]}
              >
                <Text style={[styles.filterText, { color: active ? accent : T.textSecondary }]}>
                  {labelMap[f]}
                </Text>
              </Pressable>
            );
          })}
        </Animated.View>

        {items.length === 0 ? (
          <Animated.View style={styles.empty} entering={FadeInDown.delay(100).duration(400)}>
            <Text style={styles.emptyIcon}>✦</Text>
            <Text style={[styles.emptyTitle, { color: T.textSecondary }]}>No looks yet</Text>
            <Text style={[styles.emptySubtitle, { color: T.textSecondary }]}>
              Generate your first look to see it here
            </Text>
          </Animated.View>
        ) : (
          <View style={styles.masonry}>
            <View style={styles.column}>
              {leftCol.map((item, i) => (
                <HistoryItem key={`${item.kind}-${item.id}`} item={item} index={i * 2} rgb={rgb} accent={accent} />
              ))}
            </View>
            <View style={styles.column}>
              {rightCol.map((item, i) => (
                <HistoryItem key={`${item.kind}-${item.id}`} item={item} index={i * 2 + 1} rgb={rgb} accent={accent} />
              ))}
            </View>
          </View>
        )}

        <View style={styles.tabSpacer} />
      </ScrollView>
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
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 24,
    fontWeight: '700',
  },
  counter: {
    fontFamily: 'Inter',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingBottom: 14,
    gap: 6,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  filterText: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  analysisCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  analysisIcon: {
    fontSize: 38,
  },
  analysisCardLabel: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  masonry: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    gap: 10,
  },
  column: {
    flex: 1,
    gap: 10,
  },
  item: {
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  itemImage: {
    width: '100%',
    height: 140,
  },
  itemPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(10,8,24,0.7)',
    padding: 10,
    paddingTop: 20,
  },
  itemOverlayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: '65%',
  },
  categoryText: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: '600',
  },
  dateText: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: T.textSecondary,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 32,
    color: T.gold,
  },
  emptyTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 18,
  },
  emptySubtitle: {
    fontFamily: 'Inter',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  tabSpacer: {
    height: 110,
  },
});
