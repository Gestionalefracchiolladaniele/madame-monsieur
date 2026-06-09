import React from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
export async function captureViewWithWatermark(_viewRef: React.RefObject<any>): Promise<string> {
  throw new Error('Image capture is not available on web.');
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function saveImageToLibrary(_localUri: string): Promise<void> {
  throw new Error('Media library is not available on web.');
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function shareImage(_localUri: string): Promise<void> {
  throw new Error('Sharing is not available on web.');
}
