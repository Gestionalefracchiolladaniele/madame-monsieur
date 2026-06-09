import React, { useEffect, useState } from 'react';
import { Dimensions, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { GoldDivider, MNMLogo, RoleGlowOverlay } from '@/components/ui/MNM';
import { notify } from '@/lib/dialog';
import { T } from '@/lib/tokens';
import { supabase } from '@/lib/supabase';

const { width, height } = Dimensions.get('window');

// Native Google Sign-In is only available on iOS/Android. On web we keep the
// OAuth web-redirect flow, since the native module isn't bundled there.
const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

export default function AuthScreen() {
  const [pressed, setPressed] = useState(false);

  // Auth state changes are handled centrally in app/_layout.tsx (single source of truth).
  // Adding another listener here would race the layout listener and produce a flash to /home
  // before role_completed is checked.

  useEffect(() => {
    if (!isNative) return;
    // Configure once. webClientId is the OAuth "Web" client ID; it's what
    // Supabase validates the returned idToken against.
    const { GoogleSignin } = require('@react-native-google-signin/google-signin');
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    });
  }, []);

  const handleLogin = async () => {
    try {
      if (isNative) {
        const { GoogleSignin } = require('@react-native-google-signin/google-signin');
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const response = await GoogleSignin.signIn();
        const idToken = response?.data?.idToken ?? response?.idToken;
        if (!idToken) {
          notify('Errore login', 'Nessun token ricevuto da Google');
          return;
        }
        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: idToken,
        });
        if (error) notify('Errore login', error.message);
        return;
      }

      // Web fallback: OAuth redirect.
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) notify('Errore login', error.message);
    } catch (e: any) {
      // User-cancelled sign-in shouldn't surface as an error.
      if (e?.code === 'SIGN_IN_CANCELLED' || e?.code === '-5') return;
      notify('Errore', e?.message ?? 'Accesso fallito');
    }
  };

  return (
    <View style={styles.screen}>
      {/* Star field + Radial glows */}
      <Svg style={StyleSheet.absoluteFillObject} width={width} height={height}>
        <Defs>
          {/* Madame rosa (top-left) — faster fade for dark center */}
          <RadialGradient id="glowMadameTopLeft" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(232,77,216,0.70)" />
            <Stop offset="35%" stopColor="rgba(232,77,216,0.20)" />
            <Stop offset="75%" stopColor="rgba(232,77,216,0)" />
          </RadialGradient>
          {/* Monsieur cyan (top-right) */}
          <RadialGradient id="glowMonsieurTopRight" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(34,193,245,0.60)" />
            <Stop offset="35%" stopColor="rgba(34,193,245,0.18)" />
            <Stop offset="75%" stopColor="rgba(34,193,245,0)" />
          </RadialGradient>
          {/* Monsieur navy (bottom-left) */}
          <RadialGradient id="glowNavyBottomLeft" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(61,122,238,0.55)" />
            <Stop offset="35%" stopColor="rgba(61,122,238,0.16)" />
            <Stop offset="75%" stopColor="rgba(61,122,238,0)" />
          </RadialGradient>
          {/* Madame viola (bottom-right) */}
          <RadialGradient id="glowViolaBottomRight" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor="rgba(169,108,245,0.65)" />
            <Stop offset="35%" stopColor="rgba(169,108,245,0.19)" />
            <Stop offset="75%" stopColor="rgba(169,108,245,0)" />
          </RadialGradient>
        </Defs>

        {/* Corner glows — smaller ellipses, more concentrated at corners */}
        <Ellipse cx={0} cy={0} rx={width * 0.70} ry={height * 0.38} fill="url(#glowMadameTopLeft)" />
        <Ellipse cx={width} cy={0} rx={width * 0.70} ry={height * 0.38} fill="url(#glowMonsieurTopRight)" />
        <Ellipse cx={0} cy={height} rx={width * 0.62} ry={height * 0.34} fill="url(#glowNavyBottomLeft)" />
        <Ellipse cx={width} cy={height} rx={width * 0.62} ry={height * 0.34} fill="url(#glowViolaBottomRight)" />
      </Svg>

      {/* Logo */}
      <View style={styles.logoArea}>
        <MNMLogo size={32} center />
        <Text style={styles.logoSub}>AI Beauty &amp; Style</Text>
      </View>

      <View style={styles.dividerWrap}>
        <GoldDivider />
      </View>

      {/* Center G button */}
      <View style={styles.center}>
        <Pressable
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          onPress={handleLogin}
        >
          {/* Wide radial halo glow behind */}
          <View style={styles.gHalo} pointerEvents="none">
            <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%">
              <Defs>
                <RadialGradient id="gHaloGrad" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
                  <Stop offset="0%" stopColor="#A96CF5" stopOpacity="0.55" />
                  <Stop offset="40%" stopColor="#A96CF5" stopOpacity="0.20" />
                  <Stop offset="100%" stopColor="#A96CF5" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx="50%" cy="50%" r="120" fill="url(#gHaloGrad)" />
            </Svg>
          </View>

          <View style={[styles.gCircle, pressed && styles.gCirclePressed]}>
            {/* Full gradient background fill (rosa → viola → cyan) */}
            <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%">
              <Defs>
                <LinearGradient id="gBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#E84DD8" />
                  <Stop offset="50%" stopColor="#A96CF5" />
                  <Stop offset="100%" stopColor="#22C1F5" />
                </LinearGradient>
              </Defs>
              <Circle cx="50%" cy="50%" r="74" fill="url(#gBgGrad)" />
            </Svg>
            {/* Synchronized shimmer */}
            <RoleGlowOverlay role="madame" borderRadius={74} shimmerOnly />
            {/* G letter — white, Georgia italic, perfectly centered */}
            <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%" viewBox="0 0 148 148">
              <SvgText
                x="74"
                y="108"
                textAnchor="middle"
                fontFamily="Georgia"
                fontStyle="italic"
                fontWeight="700"
                fontSize="100"
                fill="#fff"
              >
                G
              </SvgText>
            </Svg>
          </View>
        </Pressable>

        <Text style={styles.loginLabel}>Sign in with Google</Text>

        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === 1 && styles.dotActive,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Accedendo accetti i nostri{' '}
          <Text style={{ color: T.gold }}>Termini di servizio</Text>
          {' '}e la{' '}
          <Text style={{ color: T.gold }}>Privacy Policy</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
    position: 'relative',
    overflow: 'hidden',
  },
  logoArea: {
    marginTop: 88,
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoSub: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: T.textSecondary,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginTop: 10,
  },
  dividerWrap: {
    marginTop: 28,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  gHalo: {
    position: 'absolute',
    width: 280,
    height: 280,
    left: -66,
    top: -66,
  },
  gCircle: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#A96CF5',
    shadowOpacity: 0.65,
    shadowRadius: 50,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  gCirclePressed: {
    transform: [{ scale: 0.93 }],
    shadowOpacity: 0.25,
  },
  loginLabel: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: T.textSecondary,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(234,200,74,0.25)',
  },
  dotActive: {
    width: 18,
    backgroundColor: T.gold,
  },
  footer: {
    paddingBottom: 48,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  footerText: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: T.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
  },
});
