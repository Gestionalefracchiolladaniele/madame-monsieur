import React, { useEffect } from 'react';
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const { width: SCREEN_W } = Dimensions.get('window');

import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

// ── Notch ────────────────────────────────────────────────────────────────────
export function Notch() {
  return (
    <View style={styles.notch} />
  );
}

// ── Gold Divider ─────────────────────────────────────────────────────────────
export function GoldDivider() {
  return (
    <View style={styles.dividerRow}>
      <View style={styles.dividerLeft} />
      <Svg width={10} height={10} viewBox="0 0 10 10">
        <Rect x={0} y={4.3} width={10} height={1.4} fill={T.gold} transform="rotate(45 5 5)" />
        <Rect x={0} y={4.3} width={10} height={1.4} fill={T.gold} transform="rotate(-45 5 5)" />
      </Svg>
      <View style={styles.dividerRight} />
    </View>
  );
}

// ── Progress Bar ─────────────────────────────────────────────────────────────
export function MNMProgressBar({ step, total = 4, role }: { step: number; total?: number; role?: GenderRole }) {
  const activeColor = role ? T[role].accent : T.gold;
  return (
    <View style={styles.progressRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.progressSegment,
            i < step && { backgroundColor: activeColor },
          ]}
        />
      ))}
    </View>
  );
}

// ── Step Badge ───────────────────────────────────────────────────────────────
export function StepBadge({ step, total }: { step: number; total: number }) {
  return (
    // paddingLeft leaves room for the absolute-positioned back arrow in onboarding.
    <Text style={[styles.stepBadge, { paddingLeft: 24 }]}>
      {String(step).padStart(2, '0')}{' '}
      <Text style={{ opacity: 0.4 }}>/ {String(total).padStart(2, '0')}</Text>
    </Text>
  );
}

// ── Logo ─────────────────────────────────────────────────────────────────────
export function MNMLogo({ size = 20, center = false }: { size?: number; center?: boolean }) {
  return (
    <Text style={[styles.logo, { fontSize: size, textAlign: center ? 'center' : 'left' }]}>
      Madame <Text style={{ color: T.gold }}>& </Text>Monsieur
    </Text>
  );
}

// ── M&M Watermark ─────────────────────────────────────────────────────────────
// Compact "M&M" mark in the same Georgia-italic style as the logo, with the gold
// ampersand. Used as a subtle overlay on generated images inside the app (the
// export pipeline burns its own watermark into the downloaded file).
export function MnMWatermark({
  size = 16,
  style,
}: {
  size?: number;
  style?: any;
}) {
  return (
    <View style={[styles.watermark, style]} pointerEvents="none">
      <Text style={[styles.watermarkText, { fontSize: size }]}>
        <Text style={{ color: T.madame.accent }}>M</Text>
        <Text style={{ color: T.gold }}>&</Text>
        <Text style={{ color: T.monsieur.accent }}>M</Text>
      </Text>
    </View>
  );
}

// ── Section Label ─────────────────────────────────────────────────────────────
export function SectionLabel({
  children,
  sub,
  role,
}: {
  children: string;
  sub?: string;
  role?: GenderRole;
}) {
  const accentColor = role ? T[role].accent : null;

  return (
    <View style={{ gap: 8 }}>
      <Text
        style={[
          styles.sectionTitle,
          accentColor ? { color: accentColor } : { color: T.textPrimary },
        ]}
      >
        {children}
      </Text>
      {sub ? (
        <Text style={styles.sectionSub}>{sub}</Text>
      ) : null}
    </View>
  );
}

// ── Gold Button ───────────────────────────────────────────────────────────────
export function GoldButton({
  children,
  onPress,
  gradientColors,
  role,
  disabled,
}: {
  children: string;
  onPress?: () => void;
  gradientColors?: [string, string];
  role?: GenderRole;
  disabled?: boolean;
}) {
  const resolvedGradient = gradientColors ?? (role ? T[role].gradient : undefined);
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const gradId = React.useId().replace(/:/g, '');

  return (
    <Pressable
      onPressIn={() => { scale.value = withSpring(0.97); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
      disabled={disabled}
    >
      <Animated.View
        style={[
          styles.goldBtnWrap,
          animStyle,
          disabled && { opacity: 0.5 },
          {
            shadowColor: resolvedGradient ? resolvedGradient[0] : T.gold,
            shadowOpacity: 0.45,
            shadowRadius: 22,
            shadowOffset: { width: 0, height: 0 },
            elevation: 10,
          },
        ]}
      >
        <View style={styles.goldBtn}>
          <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%">
            <Defs>
              <LinearGradient id={`btn-${gradId}`} x1="0" y1="0" x2="1" y2="0">
                {resolvedGradient
                  ? [
                      <Stop key="0" offset="0" stopColor={resolvedGradient[0]} />,
                      <Stop key="1" offset="1" stopColor={resolvedGradient[1]} />,
                    ]
                  : [
                      <Stop key="0" offset="0" stopColor={T.gold} />,
                      <Stop key="1" offset="1" stopColor={T.gold} />,
                    ]}
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" rx="30" ry="30" fill={`url(#btn-${gradId})`} />
          </Svg>
          <Text style={resolvedGradient ? styles.goldBtnTextGradient : styles.goldBtnText}>
            {children}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

// ── Role Glow Overlay (reusable: gradient fill + synchronized shimmer band) ───
// All RoleGlowOverlay instances share the SAME shared value, so every shimmer
// is perfectly in phase. The animation is started once at module load.
import { makeMutable } from 'react-native-reanimated';
const SHIMMER_SV = makeMutable(0);
let SHIMMER_STARTED = false;
function ensureShimmerStarted() {
  if (SHIMMER_STARTED) return;
  SHIMMER_STARTED = true;
  SHIMMER_SV.value = withRepeat(
    withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.ease) }),
    -1,
    false,
  );
}

export function RoleGlowOverlay({
  role,
  borderRadius,
  intensity = 'active',
  diagonal = false,
  shimmerOnly = false,
}: {
  role: GenderRole;
  borderRadius: number;
  intensity?: 'idle' | 'active';
  diagonal?: boolean;
  shimmerOnly?: boolean;
}) {
  const tok = T[role];
  useEffect(() => { ensureShimmerStarted(); }, []);
  const gradId = React.useId().replace(/:/g, '');
  const alpha0 = intensity === 'active' ? '1' : '0.55';
  const alpha1 = intensity === 'active' ? '1' : '0.55';

  const shimmerAnim = useAnimatedStyle(() => ({
    transform: [
      { translateX: -200 + SHIMMER_SV.value * (SCREEN_W + 200) },
      { skewX: '-20deg' },
    ],
  }));

  return (
    <>
      {!shimmerOnly && (
        <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%" pointerEvents="none">
          <Defs>
            <LinearGradient
              id={`rgo-${gradId}`}
              x1="0"
              y1="0"
              x2={diagonal ? '1' : '1'}
              y2={diagonal ? '1' : '0'}
            >
              <Stop offset="0" stopColor={tok.gradient[0]} stopOpacity={alpha0} />
              <Stop offset="1" stopColor={tok.gradient[1]} stopOpacity={alpha1} />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx={borderRadius}
            ry={borderRadius}
            fill={`url(#rgo-${gradId})`}
          />
        </Svg>
      )}
      <Animated.View style={[roleBtnStyles.shimmer, shimmerAnim]} pointerEvents="none" />
    </>
  );
}

// ── Role Glow Button (shimmer + role gradient, used for primary CTAs) ─────────
export function RoleGlowButton({
  label,
  role,
  onPress,
  disabled,
  height = 62,
  fontSize = 17,
}: {
  label: string;
  role: GenderRole;
  onPress?: () => void;
  disabled?: boolean;
  height?: number;
  fontSize?: number;
}) {
  const tok = T[role];
  const scale = useSharedValue(1);

  const scaleAnim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      onPressIn={() => { scale.value = withSpring(0.96); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
      disabled={disabled}
    >
      <Animated.View
        style={[
          roleBtnStyles.btn,
          scaleAnim,
          { height, shadowColor: tok.accent },
          disabled && { opacity: 0.5 },
        ]}
      >
        <RoleGlowOverlay role={role} borderRadius={height / 2} intensity="active" />
        <Text style={[roleBtnStyles.label, { fontSize }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const roleBtnStyles = StyleSheet.create({
  btn: {
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.55,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 80,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  label: {
    fontFamily: 'Georgia',
    fontWeight: '700',
    letterSpacing: 1.8,
    color: '#0D0A1E',
    zIndex: 1,
  },
});

// ── Glass Card ────────────────────────────────────────────────────────────────
export function GlassCard({
  children,
  role,
  style,
}: {
  children: React.ReactNode;
  role?: GenderRole;
  style?: object;
}) {
  const rgb = role ? T[role].rgb : '234,200,74';
  return (
    <View
      style={[
        styles.glassCard,
        { borderColor: `rgba(${rgb},0.22)` },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ── Avatar Slot ───────────────────────────────────────────────────────────────
export function AvatarSlot({
  size = 120,
  role,
  onPress,
  uri,
}: {
  size?: number;
  role?: GenderRole;
  onPress?: () => void;
  uri?: string;
}) {
  const color = role ? T[role].accent : T.gold;

  return (
    <Pressable onPress={onPress}>
      <View
        style={[
          styles.avatarSlot,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: color,
            backgroundColor: T.surface,
            shadowColor: color,
            shadowOpacity: 0.4,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
            overflow: 'hidden',
          },
        ]}
      >
        {uri ? (
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
        ) : (
          <>
            <Text style={[styles.avatarPlus, { color }]}>+</Text>
            <Text style={styles.avatarLabel}>Photo</Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

// ── Tab Icons (SVG) ───────────────────────────────────────────────────────────
export function IconHome({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 10.5L12 3l9 7.5V21a1 1 0 01-1 1H5a1 1 0 01-1-1V10.5z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M9 22V13h6v9" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

export function IconAnalisi({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2l2.09 6.43H21l-5.47 3.97 2.09 6.43L12 14.86l-5.62 4.08 2.09-6.43L3 8.43h6.91L12 2z" stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
    </Svg>
  );
}

export function IconStorico({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={3} width={7.5} height={7.5} rx={1.5} stroke={color} strokeWidth={1.8} />
      <Rect x={13.5} y={3} width={7.5} height={7.5} rx={1.5} stroke={color} strokeWidth={1.8} />
      <Rect x={3} y={13.5} width={7.5} height={7.5} rx={1.5} stroke={color} strokeWidth={1.8} />
      <Rect x={13.5} y={13.5} width={7.5} height={7.5} rx={1.5} stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

export function IconImpostazioni({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.8} />
      <Path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke={color}
        strokeWidth={1.8}
      />
    </Svg>
  );
}

// ── Score Ring ────────────────────────────────────────────────────────────────
export function ScoreRing({ score, role }: { score: number; role: GenderRole }) {
  const accentColor = T[role].accent;
  const r = 80;
  const circ = 2 * Math.PI * r;
  const filled = (score / 100) * circ;

  return (
    <View style={styles.scoreRingWrap}>
      <Svg width={200} height={200} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <LinearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={T.gold} />
            <Stop offset="100%" stopColor={accentColor} />
          </LinearGradient>
        </Defs>
        <Circle cx={100} cy={100} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={10} />
        <Circle
          cx={100}
          cy={100}
          r={r}
          fill="none"
          stroke={T.gold}
          strokeWidth={10}
          strokeDasharray={`${filled} ${circ - filled}`}
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.scoreInner}>
        <Text style={[styles.scoreNumber, { color: accentColor }]}>{score}</Text>
        <Text style={styles.scoreLabel}>Glow Up Score</Text>
      </View>
    </View>
  );
}

// ── Image Placeholder ─────────────────────────────────────────────────────────
export function ImagePlaceholder({
  width,
  height,
  label,
  role,
  style,
}: {
  width: number | string;
  height: number | string;
  label?: string;
  role?: GenderRole | null;
  style?: object;
}) {
  const rgb = role ? T[role].rgb : '234,200,74';
  return (
    <View
      style={[
        {
          width: width as number,
          height: height as number,
          backgroundColor: `rgba(${rgb},0.08)`,
          borderWidth: 1.5,
          borderColor: `rgba(${rgb},0.25)`,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" style={{ opacity: 0.4 }}>
        <Rect x={3} y={3} width={18} height={18} rx={4} stroke={`rgba(${rgb},1)`} strokeWidth={1.5} />
        <Circle cx={8.5} cy={8.5} r={1.5} stroke={`rgba(${rgb},1)`} strokeWidth={1.5} />
        <Path d="M3 16l5-5 4 4 3-3 6 6" stroke={`rgba(${rgb},1)`} strokeWidth={1.5} strokeLinejoin="round" />
      </Svg>
      {label ? (
        <Text
          style={{
            fontFamily: 'Inter',
            fontSize: 10,
            color: `rgba(${rgb},0.6)`,
            letterSpacing: 1,
            textTransform: 'uppercase',
            marginTop: 6,
          }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

// ── Ornamental Corner ─────────────────────────────────────────────────────────
export function OrnamentalFrame({
  topOffset = 50,
  bottomOffset = 20,
  color,
}: {
  topOffset?: number;
  bottomOffset?: number;
  color?: string;
}) {
  const g = color ?? T.gold;
  const CornerSVG = () => (
    <Svg width={48} height={48} viewBox="0 0 48 48" fill="none">
      <Path d="M 4 44 L 4 4 L 44 4" stroke={g} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M 12 36 L 12 12 L 36 12" stroke={g} strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      <Circle cx={4} cy={4} r={3} fill={g} />
      <Circle cx={4} cy={4} r={5.5} fill="none" stroke={g} strokeWidth={0.6} opacity={0.35} />
      <Circle cx={4} cy={38} r={1.4} fill={g} opacity={0.7} />
      <Circle cx={38} cy={4} r={1.4} fill={g} opacity={0.7} />
    </Svg>
  );
  return (
    <>
      <View style={[styles.corner, { top: topOffset, left: 12 }]}><CornerSVG /></View>
      <View style={[styles.corner, { top: topOffset, right: 12, transform: [{ scaleX: -1 }] }]}><CornerSVG /></View>
      <View style={[styles.corner, { bottom: bottomOffset, left: 12, transform: [{ scaleY: -1 }] }]}><CornerSVG /></View>
      <View style={[styles.corner, { bottom: bottomOffset, right: 12, transform: [{ scaleX: -1 }, { scaleY: -1 }] }]}><CornerSVG /></View>
    </>
  );
}

const styles = StyleSheet.create({
  notch: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 126,
    height: 34,
    backgroundColor: '#000',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    zIndex: 100,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 10,
    opacity: 0.75,
  },
  dividerLeft: {
    flex: 1,
    height: 1,
    backgroundColor: T.gold,
    opacity: 0.5,
  },
  dividerRight: {
    flex: 1,
    height: 1,
    backgroundColor: T.gold,
    opacity: 0.5,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 32,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.13)',
  },

  stepBadge: {
    fontFamily: 'Inter',
    fontSize: 11,
    letterSpacing: 2,
    color: T.gold,
    textTransform: 'uppercase',
    opacity: 0.85,
  },
  logo: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    color: T.textPrimary,
    letterSpacing: 0.5,
  },
  watermark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 25,
    alignItems: 'center',
  },
  watermarkText: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontWeight: '700',
    color: 'rgba(242,236,255,0.92)',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  sectionTitle: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
  },
  sectionSub: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: T.textSecondary,
    lineHeight: 20,
  },
  goldBtnWrap: {
    borderRadius: 50,
    overflow: 'hidden',
    shadowColor: T.gold,
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  goldBtn: {
    height: 60,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  goldBtnText: {
    fontFamily: 'Georgia',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: '#0D0A1E',
  },
  goldBtnTextGradient: {
    fontFamily: 'Georgia',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: '#fff',
  },
  glassCard: {
    margin: 16,
    marginBottom: 32,
    flex: 1,
    backgroundColor: 'rgba(10,8,24,0.52)',
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    gap: 16,
    overflow: 'hidden',
  },
  avatarSlot: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  avatarPlus: {
    fontSize: 30,
  },
  avatarLabel: {
    fontSize: 10,
    color: T.textSecondary,
    fontFamily: 'Inter',
    letterSpacing: 0.5,
  },
  scoreRingWrap: {
    width: 200,
    height: 200,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreInner: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontFamily: 'Georgia',
    fontSize: 52,
    fontWeight: '700',
    lineHeight: 56,
  },
  scoreLabel: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: T.gold,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  corner: {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: 50,
  },
});
