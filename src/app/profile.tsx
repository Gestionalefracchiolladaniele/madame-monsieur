import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { RoleGlowButton } from '@/components/ui/MNM';
import { notify } from '@/lib/dialog';
import { useAuth, useAuthStore } from '@/lib/auth-store';
import { uploadToSupabaseStorage } from '@/lib/storage';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const { width: SW, height: SH } = Dimensions.get('window');

function formatDob(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  const parts = [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)].filter(Boolean);
  return parts.join('-');
}

function isValidDob(value: string): boolean {
  if (!value) return true; // optional
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() >= 1900 && d <= now;
}

export default function ProfileScreen() {
  const { user, session } = useAuth();

  const role: GenderRole = (user?.active_role ?? 'madame') as GenderRole;
  const tok = T[role];
  const accent = tok.accent;
  const rgb = tok.rgb;
  const isM = role === 'madame';
  const glow1 = isM ? '232,77,216' : '34,193,245';
  const glow2 = isM ? '169,108,245' : '61,122,238';

  const [name, setName] = useState(user?.name ?? '');
  const [dob, setDob] = useState(user?.date_of_birth ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(user?.avatar_url ?? null);
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [saving, setSaving] = useState(false);

  const pickAvatar = async () => {
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          notify('Permission required', 'Please allow photo access to update your avatar.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setAvatarUri(result.assets[0].uri);
        setAvatarChanged(true);
      }
    } catch (e: any) {
      notify('Error', e?.message ?? 'Could not pick image');
    }
  };

  const handleSave = async () => {
    if (!session) {
      notify('Error', 'Session expired. Please log in again.');
      return;
    }
    if (!name.trim()) {
      notify('Missing name', 'Please enter a name.');
      return;
    }
    if (!isValidDob(dob)) {
      notify('Invalid date', 'Date of birth must be in format YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      let avatarUrl: string | null = user?.avatar_url ?? null;
      if (avatarChanged && avatarUri) {
        const uploadedUrl = await uploadToSupabaseStorage(
          'user-photos',
          avatarUri,
          `${session.user.id}/${role}/avatar.jpg`,
        );
        // The storage path is fixed (avatar.jpg), so the public URL never
        // changes between uploads and the old image stays cached. Append a
        // cache-busting version so the new photo actually shows everywhere.
        avatarUrl = `${uploadedUrl}?v=${Date.now()}`;
      }

      await useAuthStore.getState().updateUser({
        name: name.trim(),
        date_of_birth: dob || null,
        avatar_url: avatarUrl,
      });

      router.back();
    } catch (e: any) {
      console.error('[profile] save failed', e);
      notify('Error', e?.message ?? 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Svg style={StyleSheet.absoluteFillObject} width={SW} height={SH}>
        <Defs>
          <RadialGradient id="prGlow1" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow1},0.48)`} />
            <Stop offset="35%" stopColor={`rgba(${glow1},0.15)`} />
            <Stop offset="75%" stopColor={`rgba(${glow1},0)`} />
          </RadialGradient>
          <RadialGradient id="prGlow2" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
            <Stop offset="0%" stopColor={`rgba(${glow2},0.42)`} />
            <Stop offset="35%" stopColor={`rgba(${glow2},0.13)`} />
            <Stop offset="75%" stopColor={`rgba(${glow2},0)`} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={isM ? SW * 0.08 : SW * 0.92} cy={0} rx={SW * 0.75} ry={SH * 0.34} fill="url(#prGlow1)" />
        <Ellipse cx={isM ? SW * 0.92 : SW * 0.08} cy={SH} rx={SW * 0.70} ry={SH * 0.32} fill="url(#prGlow2)" />
      </Svg>

      <Animated.View style={styles.header} entering={FadeIn.duration(400)}>
        <Pressable hitSlop={12} onPress={() => router.back()} style={styles.headerBack}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path d="M15 18l-6-6 6-6" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          <Text style={[styles.headerBackText, { color: accent }]}>Back</Text>
        </Pressable>
      </Animated.View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(420)}>
          <Text style={[styles.title, { color: accent }]}>Edit profile</Text>
          <Text style={styles.subtitle}>Update your photo, name and date of birth.</Text>
        </Animated.View>

        <Animated.View style={styles.avatarWrap} entering={FadeInDown.delay(80).duration(420)}>
          <Pressable onPress={pickAvatar}>
            <View
              style={[
                styles.avatar,
                {
                  borderColor: accent,
                  backgroundColor: `rgba(${rgb},0.15)`,
                  shadowColor: accent,
                },
              ]}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (
                <Text style={[styles.avatarPlus, { color: accent }]}>+</Text>
              )}
            </View>
            <Text style={[styles.changePhoto, { color: accent }]}>Change photo</Text>
          </Pressable>
        </Animated.View>

        <Animated.View style={styles.inputGroup} entering={FadeInDown.delay(140).duration(420)}>
          <Text style={[styles.inputLabel, { color: accent }]}>Name</Text>
          <TextInput
            style={[styles.input, { borderColor: `rgba(${rgb},0.30)` }]}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={T.textSecondary}
          />
        </Animated.View>

        <Animated.View style={styles.inputGroup} entering={FadeInDown.delay(200).duration(420)}>
          <Text style={[styles.inputLabel, { color: accent }]}>Date of birth</Text>
          <TextInput
            style={[styles.input, { borderColor: `rgba(${rgb},0.30)` }]}
            value={dob}
            onChangeText={(v) => setDob(formatDob(v))}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={T.textSecondary}
            keyboardType="number-pad"
            maxLength={10}
          />
        </Animated.View>

        <Animated.View style={styles.inputGroup} entering={FadeInDown.delay(260).duration(420)}>
          <Text style={[styles.inputLabel, { color: T.textSecondary }]}>Email</Text>
          <View style={[styles.input, styles.inputReadonly]}>
            <Text style={styles.inputReadonlyText}>{user?.email ?? '—'}</Text>
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <RoleGlowButton
            role={role}
            label={saving ? 'SAVING...' : 'SAVE CHANGES'}
            onPress={handleSave}
            disabled={saving}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
  },
  header: {
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  headerBackText: {
    fontFamily: 'Inter',
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 60,
    gap: 16,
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
    marginTop: 4,
  },
  avatarWrap: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarPlus: {
    fontSize: 48,
    fontFamily: 'Georgia',
  },
  changePhoto: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  inputGroup: {
    gap: 7,
  },
  inputLabel: {
    fontFamily: 'Inter',
    fontSize: 10,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.05)',
    color: T.textPrimary,
    fontFamily: 'Inter',
    fontSize: 15,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  inputReadonly: {
    borderColor: 'rgba(255,255,255,0.08)',
  },
  inputReadonlyText: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: T.textSecondary,
  },
  footer: {
    paddingTop: 16,
  },
});

