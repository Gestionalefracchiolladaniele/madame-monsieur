import { Platform } from 'react-native';

import { supabase } from './supabase';

export type BucketName = 'user-photos' | 'generations' | 'reference-photos' | 'exports';

function makeMMKVStorage() {
  if (Platform.OS === 'web') {
    return {
      getString: (key: string): string | undefined => localStorage.getItem(key) ?? undefined,
      set: (key: string, value: string): void => localStorage.setItem(key, value),
      delete: (key: string): void => localStorage.removeItem(key),
      contains: (key: string): boolean => localStorage.getItem(key) !== null,
    };
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { MMKV } = require('react-native-mmkv');
  const mmkv = new MMKV({ id: 'madame-monsieur' });
  return {
    getString: (key: string): string | undefined => mmkv.getString(key),
    set: (key: string, value: string): void => mmkv.set(key, value),
    delete: (key: string): void => mmkv.delete(key),
    contains: (key: string): boolean => mmkv.contains(key),
  };
}

export const Storage = makeMMKVStorage();

// Decode base64 without atob (not available in all RN environments)
function base64ToBytes(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/=+$/, '');
  const bytes = new Uint8Array(Math.floor(clean.length * 0.75));
  let byteIndex = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const b0 = chars.indexOf(clean[i]);
    const b1 = chars.indexOf(clean[i + 1]);
    const b2 = clean[i + 2] ? chars.indexOf(clean[i + 2]) : 0;
    const b3 = clean[i + 3] ? chars.indexOf(clean[i + 3]) : 0;
    bytes[byteIndex++] = (b0 << 2) | (b1 >> 4);
    if (clean[i + 2]) bytes[byteIndex++] = ((b1 & 0xf) << 4) | (b2 >> 2);
    if (clean[i + 3]) bytes[byteIndex++] = ((b2 & 0x3) << 6) | b3;
  }
  return bytes.slice(0, byteIndex);
}

async function readLocalFileAsBytes(localUri: string): Promise<{ bytes: Uint8Array; contentType: string }> {
  if (Platform.OS === 'web') {
    // On web, localUri is typically a blob: or data: URL coming from the picker.
    const response = await fetch(localUri);
    if (!response.ok) throw new Error(`Failed to read picked file: ${response.status}`);
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    return {
      bytes: new Uint8Array(arrayBuffer),
      contentType: blob.type || 'image/jpeg',
    };
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const FileSystem = require('expo-file-system/legacy');
  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return { bytes: base64ToBytes(base64), contentType: 'image/jpeg' };
}

export async function uploadToSupabaseStorage(
  bucket: BucketName,
  localUri: string,
  pathInBucket: string,
): Promise<string> {
  const { bytes, contentType } = await readLocalFileAsBytes(localUri);

  const { error } = await supabase.storage
    .from(bucket)
    .upload(pathInBucket, bytes, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Storage upload failed (bucket=${bucket}, path=${pathInBucket}): ${error.message}`);
  }

  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(pathInBucket);
  return publicData.publicUrl;
}

export async function downloadFromUrl(url: string, destLocalPath: string): Promise<void> {
  if (Platform.OS === 'web') {
    throw new Error('downloadFromUrl is not supported on web');
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const FileSystem = require('expo-file-system/legacy');
  const result = await FileSystem.downloadAsync(url, destLocalPath);
  if (result.status !== 200) {
    throw new Error(`Download failed: status ${result.status}`);
  }
}
