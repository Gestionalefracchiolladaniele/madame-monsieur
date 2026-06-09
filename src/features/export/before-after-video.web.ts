export interface VideoExportResult {
  localUri: string;
}

export async function exportBeforeAfterVideo(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _beforeUri: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _afterUri: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _durationSec = 4,
): Promise<VideoExportResult> {
  throw new Error('Video export is not available on web.');
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function saveVideoToLibrary(_localUri: string): Promise<void> {
  throw new Error('Media library is not available on web.');
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function shareVideo(_localUri: string): Promise<void> {
  throw new Error('Sharing is not available on web.');
}
