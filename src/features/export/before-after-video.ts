import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

export interface VideoExportResult {
  localUri: string;
}

// FFmpegKit is a native module — dynamic require so it doesn't crash if missing
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getFFmpeg(): Promise<{ FFmpegKit: any; ReturnCode: any } | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { FFmpegKit, ReturnCode } = require('ffmpeg-kit-react-native');
    return { FFmpegKit, ReturnCode };
  } catch {
    return null;
  }
}

/**
 * Produces a 9:16 mp4 (1080×1920) that animates the before→after reveal
 * by sliding the "before" panel left-to-right over `durationSec` seconds.
 *
 * Requires expo prebuild + native rebuild (ffmpeg-kit is native).
 */
export async function exportBeforeAfterVideo(
  beforeUri: string,
  afterUri: string,
  durationSec = 4,
): Promise<VideoExportResult> {
  const ffmpeg = await getFFmpeg();
  if (!ffmpeg) {
    throw new Error('FFmpegKit not available — run expo prebuild and rebuild the dev client.');
  }
  const { FFmpegKit, ReturnCode } = ffmpeg;

  const W = 1080;
  const H = 1920;
  const fps = 30;

  const localBefore = await ensureLocal(beforeUri, 'before');
  const localAfter = await ensureLocal(afterUri, 'after');

  const outPath = `${FileSystem.cacheDirectory}mnm_export_${Date.now()}.mp4`;

  const filter = [
    `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}[after_scaled]`,
    `[1:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}[before_scaled]`,
    `[before_scaled]crop=w='${W}*(1-t/${durationSec})':h=${H}:x=0:y=0[before_clip]`,
    `[after_scaled][before_clip]overlay=x=0:y=0[comp]`,
    `[comp]drawtext=text='Madame \\& Monsieur':fontsize=42:fontcolor=white@0.85:x=(w-text_w)/2:y=h-80:shadowcolor=black@0.6:shadowx=2:shadowy=2[out]`,
  ].join(';');

  const cmd = [
    `-y`,
    `-loop 1 -i "${localAfter}"`,
    `-loop 1 -i "${localBefore}"`,
    `-filter_complex "${filter}"`,
    `-map "[out]"`,
    `-r ${fps}`,
    `-t ${durationSec}`,
    `-c:v libx264`,
    `-preset fast`,
    `-pix_fmt yuv420p`,
    `-movflags +faststart`,
    `"${outPath}"`,
  ].join(' ');

  const session = await FFmpegKit.execute(cmd);
  const returnCode = await session.getReturnCode();

  if (!ReturnCode.isSuccess(returnCode)) {
    const logs = await session.getAllLogsAsString();
    throw new Error(`FFmpeg failed: ${logs?.slice(-500) ?? 'unknown error'}`);
  }

  return { localUri: outPath };
}

export async function saveVideoToLibrary(localUri: string): Promise<void> {
  const { status } = await MediaLibrary.requestPermissionsAsync();
  if (status !== 'granted') throw new Error('Media library permission denied');
  await MediaLibrary.saveToLibraryAsync(localUri);
}

export async function shareVideo(localUri: string): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing is not available on this device');
  await Sharing.shareAsync(localUri, { mimeType: 'video/mp4' });
}

async function ensureLocal(uri: string, label: string): Promise<string> {
  if (uri.startsWith('file://') || uri.startsWith('/')) return uri;
  const dest = `${FileSystem.cacheDirectory}mnm_${label}_${Date.now()}.jpg`;
  const result = await FileSystem.downloadAsync(uri, dest);
  if (result.status !== 200) throw new Error(`Failed to download ${label} image`);
  return dest;
}
