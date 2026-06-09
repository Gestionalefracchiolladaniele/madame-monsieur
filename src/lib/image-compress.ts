/**
 * Compress an image to JPEG to keep Supabase storage small while preserving
 * visually-identical quality (JPEG ~0.85 is indistinguishable for photos but
 * up to ~10× smaller than the PNG the image model returns).
 *
 * Native implementation (expo-image-manipulator). The web build uses
 * image-compress.web.ts (canvas-based) — Metro picks the right file per platform.
 *
 * Returns a `data:image/jpeg;base64,…` URI so the existing upload pipeline,
 * which already accepts data URIs, keeps working unchanged. On any failure it
 * returns the original URI so a compression hiccup never blocks a generation.
 */
export async function compressToJpeg(uri: string, quality = 0.85): Promise<string> {
  try {
    // Loaded lazily so it's never bundled into the web build.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ImageManipulator = require('expo-image-manipulator');
    const result = await ImageManipulator.manipulateAsync(uri, [], {
      compress: quality,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    });
    if (result?.base64) {
      return `data:image/jpeg;base64,${result.base64}`;
    }
    return result?.uri ?? uri;
  } catch (e) {
    console.warn('[image-compress] failed, using original:', e);
    return uri;
  }
}
