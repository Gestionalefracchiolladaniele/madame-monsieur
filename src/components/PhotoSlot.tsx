import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';

import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PhotoSlot({
  uri,
  onSelect,
  size = 80,
  role = 'madame',
  removable = false,
  onRemove,
}: {
  uri: string | null;
  onSelect: (uri: string) => void;
  size?: number;
  role?: GenderRole;
  removable?: boolean;
  onRemove?: () => void;
}) {
  const scale = useSharedValue(1);
  const accentColor = T[role].accent;

  const handlePress = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      onSelect(result.assets[0].uri);
    }
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[
        styles.slot,
        animStyle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: accentColor,
          backgroundColor: uri ? T.surface : `rgba(${T[role].rgb},0.08)`,
          shadowColor: accentColor,
        },
      ]}
      onPressIn={() => { scale.value = withSpring(0.92); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={handlePress}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <View style={styles.placeholder}>
          <View style={[styles.plusIcon, { width: size * 0.4, height: 3, backgroundColor: accentColor }]} />
          <View style={[styles.plusIcon, { width: 3, height: size * 0.4, backgroundColor: accentColor }]} />
        </View>
      )}
      {removable && uri && (
        <Pressable
          style={[styles.removeBtn, { backgroundColor: accentColor }]}
          onPress={() => onRemove?.()}
        >
          <View style={styles.removeIcon} />
        </Pressable>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  slot: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  plusIcon: {
    position: 'absolute',
    borderRadius: 1.5,
  },
  removeBtn: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  removeIcon: {
    width: 16,
    height: 2,
    backgroundColor: '#fff',
    borderRadius: 1,
  },
});
