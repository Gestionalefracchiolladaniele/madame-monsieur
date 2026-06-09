import React, { useEffect, useState } from 'react';
import { Dimensions, Image, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  FadeOut,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Reanimated's layout (entering/exiting) animations are fragile on React DOM:
// when a node is unmounted mid-animation, React has already removed it and
// Reanimated's own removeChild throws "node to be removed is not a child of
// this node". We only opt into them on native, where they're reliable.
const isWeb = Platform.OS === 'web';
const enter = (a: any) => (isWeb ? undefined : a);

// Geometry ----------------------------------------------------------------
const STAGE = 188;          // overall ring stage
const OUTER = 168;          // outer gradient ring diameter
const OUTER_STROKE = 5;
const OUTER_R = (OUTER - OUTER_STROKE) / 2;
const OUTER_C = 2 * Math.PI * OUTER_R;

const INNER = 138;          // thin counter-rotating ring diameter
const INNER_STROKE = 1.5;
const INNER_R = (INNER - INNER_STROKE) / 2;
const INNER_C = 2 * Math.PI * INNER_R;

const PHOTO = 116;          // photo circle diameter
const ORBIT_R = OUTER / 2 + 4; // orbit radius for the gold particles

const ANALYSIS_PHASES = [
  'Reading your features',
  'Studying your tones',
  'Crafting your advice',
  'Almost ready',
];

// Milestones a 4-phase flow walks through. The bar snaps to PROGRESS[phase]
// then creeps toward CREEP[phase] over the phase's duration, so progress tracks
// the real phase (not a blind timer) and never "completes" before the result is
// back — the overlay unmounting is the real 100%. Indices clamp to the last
// entry when a flow has more phases than milestones.
const PHASE_PROGRESS = [0.06, 0.3, 0.58, 0.82];
const PHASE_CREEP = [0.24, 0.52, 0.78, 0.94];

const ORBIT_DOTS = [0, 120, 240]; // starting angles (deg)

const clampIdx = (i: number, len: number) => Math.min(i, len - 1);

/**
 * A bespoke, on-brand loading overlay. The user's own photo sits inside a
 * softly-glowing double ring: an outer rotating gradient arc, a thin
 * counter-rotating inner ring, three orbiting gold particles and a gradient
 * scan line. A real progress bar and cross-fading status lines make it feel
 * alive and premium rather than a plain spinner.
 *
 * Shared by the analysis and generation flows — pass `title`, `phases` and
 * `phaseMs` to tailor the copy and pacing to each (generation is slower).
 */
export function AnalysisLoadingOverlay({
  visible,
  photoUri,
  role = 'madame',
  title = 'Analyzing your photo',
  phases = ANALYSIS_PHASES,
  phaseMs = 1900,
  lastCreepMs = 9000,
}: {
  visible: boolean;
  photoUri?: string | null;
  role?: GenderRole;
  title?: string;
  phases?: string[];
  phaseMs?: number;
  /** How long the final phase slowly creeps toward ~94% before the result lands. */
  lastCreepMs?: number;
}) {
  const accent = T[role].accent;
  const accent2 = T[role].accent2;
  const rgb = T[role].rgb;

  const spin = useSharedValue(0);       // outer ring rotation
  const spin2 = useSharedValue(0);      // inner ring counter-rotation
  const orbit = useSharedValue(0);      // gold particles orbit
  const dash = useSharedValue(0.18);    // outer arc length pulse
  const breathe = useSharedValue(0);    // photo + glow breathing
  const scan = useSharedValue(0);       // scan line position
  const progress = useSharedValue(0);   // bottom progress bar (0..1)

  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!visible) return;

    spin.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1, false);
    spin2.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.linear }), -1, false);
    orbit.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.linear }), -1, false);
    dash.value = withRepeat(
      withSequence(
        withTiming(0.66, { duration: 1500, easing: Easing.inOut(Easing.cubic) }),
        withTiming(0.18, { duration: 1500, easing: Easing.inOut(Easing.cubic) }),
      ),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
    scan.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.ease) }), -1, true);

    setPhase(0);
    progress.value = 0;
    const id = setInterval(() => setPhase((p) => Math.min(p + 1, phases.length - 1)), phaseMs);

    return () => {
      clearInterval(id);
      cancelAnimation(spin);
      cancelAnimation(spin2);
      cancelAnimation(orbit);
      cancelAnimation(dash);
      cancelAnimation(breathe);
      cancelAnimation(scan);
      cancelAnimation(progress);
    };
  }, [visible]);

  // Progress follows the actual phase: jump to the phase's milestone, then
  // creep toward the next one over the phase's duration. On the last phase it
  // eases toward ~94% and holds there until the result returns (overlay
  // unmounts), so the bar reflects real state instead of a blind countdown.
  useEffect(() => {
    if (!visible) return;
    const isLast = phase === phases.length - 1;
    const mi = clampIdx(phase, PHASE_PROGRESS.length);
    progress.value = withSequence(
      withTiming(PHASE_PROGRESS[mi], { duration: 320, easing: Easing.out(Easing.cubic) }),
      withTiming(PHASE_CREEP[mi], {
        duration: isLast ? lastCreepMs : phaseMs,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [phase, visible]);

  const outerSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));
  const innerSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-spin2.value * 360}deg` }],
  }));
  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbit.value * 360}deg` }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + breathe.value * 0.4,
    transform: [{ scale: 0.94 + breathe.value * 0.12 }],
  }));
  const photoBreatheStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.985 + breathe.value * 0.03 }],
  }));
  const scanStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -PHOTO / 2 + scan.value * PHOTO }],
    opacity: 0.35 + (1 - Math.abs(scan.value - 0.5) * 2) * 0.65,
  }));
  const outerDash = useAnimatedProps(() => ({
    strokeDashoffset: OUTER_C * (1 - dash.value),
  }));
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (!visible) return null;

  return (
    <Animated.View style={styles.overlay} entering={enter(FadeIn.duration(260))} exiting={enter(FadeOut.duration(240))}>
      {/* Ambient role glow behind everything */}
      <Svg style={StyleSheet.absoluteFill} width={SW} height={SH} pointerEvents="none">
        <Defs>
          <RadialGradient id="anlAmbient" cx="50%" cy="42%" rx="60%" ry="45%">
            <Stop offset="0%" stopColor={`rgba(${rgb},0.22)`} />
            <Stop offset="55%" stopColor={`rgba(${rgb},0.06)`} />
            <Stop offset="100%" stopColor={`rgba(${rgb},0)`} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={SW} height={SH} fill="url(#anlAmbient)" />
      </Svg>

      <View style={styles.center}>
        <View style={styles.stage}>
          {/* Soft pulsing radial halo (no flat disc) */}
          <Animated.View style={[styles.haloWrap, glowStyle]} pointerEvents="none">
            <Svg width={STAGE} height={STAGE}>
              <Defs>
                <RadialGradient id="anlHalo" cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0%" stopColor={`rgba(${rgb},0.55)`} />
                  <Stop offset="45%" stopColor={`rgba(${rgb},0.22)`} />
                  <Stop offset="100%" stopColor={`rgba(${rgb},0)`} />
                </RadialGradient>
              </Defs>
              <Ellipse cx={STAGE / 2} cy={STAGE / 2} rx={STAGE / 2} ry={STAGE / 2} fill="url(#anlHalo)" />
            </Svg>
          </Animated.View>

          {/* Photo + scan line (breathing) */}
          <Animated.View style={photoBreatheStyle}>
            <View style={[styles.photoCircle, { borderColor: `rgba(${rgb},0.45)`, shadowColor: accent }]}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.photoFallback, { backgroundColor: `rgba(${rgb},0.18)` }]}>
                  <Text style={styles.photoFallbackIcon}>✦</Text>
                </View>
              )}
              {/* Gradient scan line */}
              <Animated.View style={[styles.scanWrap, scanStyle]} pointerEvents="none">
                <Svg width={PHOTO} height={14}>
                  <Defs>
                    <LinearGradient id="anlScan" x1="0" y1="0" x2="1" y2="0">
                      <Stop offset="0%" stopColor={accent} stopOpacity={0} />
                      <Stop offset="50%" stopColor={accent} stopOpacity={0.95} />
                      <Stop offset="100%" stopColor={accent} stopOpacity={0} />
                    </LinearGradient>
                  </Defs>
                  <Rect x={0} y={6} width={PHOTO} height={2} fill="url(#anlScan)" />
                </Svg>
              </Animated.View>
            </View>
          </Animated.View>

          {/* Thin counter-rotating inner ring */}
          <Animated.View style={[StyleSheet.absoluteFill, styles.ringCenter, innerSpinStyle]} pointerEvents="none">
            <Svg width={INNER} height={INNER}>
              <Circle
                cx={INNER / 2}
                cy={INNER / 2}
                r={INNER_R}
                stroke={`rgba(${rgb},0.18)`}
                strokeWidth={INNER_STROKE}
                fill="none"
              />
              <Circle
                cx={INNER / 2}
                cy={INNER / 2}
                r={INNER_R}
                stroke={T.gold}
                strokeWidth={INNER_STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${INNER_C * 0.12} ${INNER_C * 0.88}`}
              />
            </Svg>
          </Animated.View>

          {/* Outer rotating gradient progress arc */}
          <Animated.View style={[StyleSheet.absoluteFill, styles.ringCenter, outerSpinStyle]} pointerEvents="none">
            <Svg width={OUTER} height={OUTER}>
              <Defs>
                <LinearGradient id="anlRing" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor={accent} />
                  <Stop offset="60%" stopColor={accent2} />
                  <Stop offset="100%" stopColor={T.gold} />
                </LinearGradient>
              </Defs>
              <Circle
                cx={OUTER / 2}
                cy={OUTER / 2}
                r={OUTER_R}
                stroke={`rgba(${rgb},0.14)`}
                strokeWidth={OUTER_STROKE}
                fill="none"
              />
              <AnimatedCircle
                cx={OUTER / 2}
                cy={OUTER / 2}
                r={OUTER_R}
                stroke="url(#anlRing)"
                strokeWidth={OUTER_STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={OUTER_C}
                animatedProps={outerDash}
              />
            </Svg>
          </Animated.View>

          {/* Orbiting gold particles */}
          <Animated.View style={[StyleSheet.absoluteFill, styles.ringCenter, orbitStyle]} pointerEvents="none">
            {ORBIT_DOTS.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const x = Math.cos(rad) * ORBIT_R;
              const y = Math.sin(rad) * ORBIT_R;
              return (
                <View
                  key={deg}
                  style={[
                    styles.orbitDot,
                    {
                      backgroundColor: T.gold,
                      shadowColor: T.gold,
                      transform: [{ translateX: x }, { translateY: y }],
                    },
                  ]}
                />
              );
            })}
          </Animated.View>
        </View>

        <Text style={[styles.title, { color: T.textPrimary }]}>{title}</Text>

        <Animated.Text
          key={isWeb ? undefined : phase}
          entering={enter(FadeInUp.duration(420))}
          style={[styles.phase, { color: accent }]}
        >
          {phases[phase]}{phase === phases.length - 1 ? '  ✦' : '…'}
        </Animated.Text>

        {/* Real progress bar + percentage tied to the current phase */}
        <View style={styles.progressRow}>
          <View style={[styles.progressTrack, { backgroundColor: `rgba(${rgb},0.16)` }]}>
            <Animated.View style={[styles.progressFill, progressStyle]}>
              <Svg width={160} height={6}>
                <Defs>
                  <LinearGradient id="anlBar" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0%" stopColor={accent} />
                    <Stop offset="100%" stopColor={T.gold} />
                  </LinearGradient>
                </Defs>
                <Rect x={0} y={0} width={160} height={6} rx={3} fill="url(#anlBar)" />
              </Svg>
            </Animated.View>
          </View>
          <Text style={[styles.progressPct, { color: T.textSecondary }]}>
            {Math.round(PHASE_PROGRESS[clampIdx(phase, PHASE_PROGRESS.length)] * 100)}%
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    width: SW,
    height: SH,
    backgroundColor: 'rgba(8,6,18,0.97)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  center: {
    alignItems: 'center',
    gap: 16,
  },
  stage: {
    width: STAGE,
    height: STAGE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCircle: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    overflow: 'hidden',
    borderWidth: 2,
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoFallbackIcon: {
    fontSize: 36,
    color: '#fff',
    opacity: 0.7,
  },
  scanWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 14,
    alignItems: 'center',
  },
  orbitDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  title: {
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 21,
    fontWeight: '700',
  },
  phase: {
    fontFamily: 'Inter',
    fontSize: 13,
    letterSpacing: 0.4,
    fontWeight: '500',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  progressTrack: {
    width: 160,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressPct: {
    fontFamily: 'Inter',
    fontSize: 11,
    fontWeight: '600',
    minWidth: 30,
    textAlign: 'right',
  },
});
