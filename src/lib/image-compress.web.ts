/**
 * Web implementation of compressToJpeg: draw the image onto a canvas and
 * re-encode it as JPEG. Mirrors the native (expo-image-manipulator) version's
 * contract — returns a `data:image/jpeg;base64,…` URI, or the original on error.
 */
export async function compressToJpeg(uri: string, quality = 0.85): Promise<string> {
  try {
    const img = await loadImage(uri);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return uri;
    // White matte so any transparency (PNG) doesn't turn black in JPEG.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/jpeg', quality);
  } catch (e) {
    console.warn('[image-compress.web] failed, using original:', e);
    return uri;
  }
}

function loadImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for compression'));
    img.src = uri;
  });
}
