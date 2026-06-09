import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import React from 'react';
import { captureRef } from 'react-native-view-shot';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function captureViewWithWatermark(viewRef: React.RefObject<any>): Promise<string> {
  return captureRef(viewRef, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
}

export async function saveImageToLibrary(localUri: string): Promise<void> {
  const { status } = await MediaLibrary.requestPermissionsAsync();
  if (status !== 'granted') throw new Error('Media library permission denied');
  await MediaLibrary.saveToLibraryAsync(localUri);
}

export async function shareImage(localUri: string): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing is not available on this device');
  await Sharing.shareAsync(localUri, { mimeType: 'image/jpeg' });
}
