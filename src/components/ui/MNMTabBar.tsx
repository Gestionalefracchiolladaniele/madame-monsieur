import { usePathname, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { IconAnalisi, IconHome, IconImpostazioni, IconStorico } from '@/components/ui/MNM';
import { useRole } from '@/features/role-provider/RoleProvider';
import { useGenerationStore } from '@/features/generation/generation-store';
import { T } from '@/lib/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const TABS = [
  { name: 'home', path: '/(tabs)/home', label: 'Home', Icon: IconHome },
  { name: 'analisi', path: '/(tabs)/analisi', label: 'Analysis', Icon: IconAnalisi },
  { name: 'storico', path: '/(tabs)/storico', label: 'History', Icon: IconStorico },
  { name: 'impostazioni', path: '/(tabs)/impostazioni', label: 'Settings', Icon: IconImpostazioni },
] as const;

function TabItem({
  name,
  label,
  Icon,
  active,
  accent,
  rgb,
  gradient,
  onPress,
}: {
  name: string;
  label: string;
  Icon: typeof IconHome;
  active: boolean;
  accent: string;
  rgb: string;
  gradient: [string, string];
  onPress: () => void;
}) {
  const press = useSharedValue(1);
  const pulse = useSharedValue(0);
  const gradId = `tab-${name}`;

  useEffect(() => {
    if (active) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    } else {
      pulse.value = 0;
    }
  }, [active]);

  const pressAnim = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  const iconPulseAnim = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.08 }],
  }));

  return (
    <AnimatedPressable
      style={[
        styles.tab,
        pressAnim,
        active && {
          shadowColor: accent,
          shadowOpacity: 0.55,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
        },
      ]}
      onPressIn={() => { press.value = withSpring(0.9, { damping: 14 }); }}
      onPressOut={() => { press.value = withSpring(1, { damping: 14 }); }}
      onPress={onPress}
      layout={Layout.springify().damping(18)}
    >
      {active && (
        <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%">
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={gradient[0]} stopOpacity={0.30} />
              <Stop offset="1" stopColor={gradient[1]} stopOpacity={0.30} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" rx="20" ry="20" fill={`url(#${gradId})`} stroke={`rgba(${rgb},0.55)`} strokeWidth="1.2" />
        </Svg>
      )}
      <Animated.View style={iconPulseAnim}>
        <Icon size={20} color={active ? accent : T.textSecondary} />
      </Animated.View>
      {active && (
        <Animated.Text
          style={[styles.tabLabel, { color: accent }]}
          entering={FadeIn.duration(220)}
        >
          {label}
        </Animated.Text>
      )}
    </AnimatedPressable>
  );
}

export function MNMTabBar() {
  const { accent, rgb, gradient } = useRole();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 0) + 16;

  // Hide the tab bar while a generation is running, so the full-screen loading
  // overlay isn't broken by the floating pill on top of it.
  const isGenerating = useGenerationStore((s) => s.isGenerating);
  if (isGenerating) return null;

  return (
    <View
      style={[
        styles.pill,
        {
          bottom: bottomOffset,
          borderColor: `rgba(${rgb},0.35)`,
          shadowColor: accent,
          shadowOpacity: 0.30,
        },
      ]}
    >
      {TABS.map(({ name, path, label, Icon }) => (
        <TabItem
          key={name}
          name={name}
          label={label}
          Icon={Icon}
          active={pathname.includes(name)}
          accent={accent}
          rgb={rgb}
          gradient={gradient}
          onPress={() => router.push(path as any)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    height: 64,
    borderRadius: 28,
    backgroundColor: 'rgba(10,8,28,0.88)',
    borderWidth: 1.2,
    paddingHorizontal: 6,
    paddingVertical: 6,
    alignItems: 'center',
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
    overflow: 'hidden',
    zIndex: 100,
  },
  tab: {
    flex: 1,
    height: 52,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    gap: 3,
    overflow: 'hidden',
  },
  tabLabel: {
    fontFamily: 'Inter',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 2,
  },
});
