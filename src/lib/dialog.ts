import { Alert, type AlertButton, Platform } from 'react-native';

/**
 * Cross-platform dialogs.
 *
 * React Native Web's `Alert.alert` renders a single-button browser dialog and
 * does NOT reliably fire callbacks for multi-button alerts. These helpers fall
 * back to the native `window.confirm` / `window.alert` on web so confirmations
 * and choice menus actually work in the browser, while keeping the proper
 * native `Alert` UI on iOS/Android.
 */

const isWeb = Platform.OS === 'web';

/** Informational dialog with a single dismiss button. */
export function notify(title: string, message?: string): void {
  if (isWeb) {
    if (typeof window !== 'undefined') window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

/**
 * Yes/No confirmation. Resolves true if the user confirmed.
 * `destructive` only affects native styling.
 */
export function confirm(
  title: string,
  message: string,
  confirmLabel = 'OK',
  opts?: { destructive?: boolean; cancelLabel?: string },
): Promise<boolean> {
  if (isWeb) {
    const ok = typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`);
    return Promise.resolve(ok);
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: opts?.cancelLabel ?? 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmLabel,
        style: opts?.destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ]);
  });
}

export interface ChoiceOption<T> {
  label: string;
  value: T;
  destructive?: boolean;
}

/**
 * A small action menu. Resolves the chosen value, or null if cancelled.
 * On web, falls back to a sequence of confirms (one per option) since the
 * browser has no native multi-choice sheet.
 */
export function choose<T>(
  title: string,
  message: string,
  options: ChoiceOption<T>[],
): Promise<T | null> {
  if (isWeb) {
    for (const opt of options) {
      // eslint-disable-next-line no-alert
      const ok = typeof window !== 'undefined' && window.confirm(`${title}\n\n${opt.label}?`);
      if (ok) return Promise.resolve(opt.value);
    }
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const buttons: AlertButton[] = options.map((opt) => ({
      text: opt.label,
      style: opt.destructive ? 'destructive' : 'default',
      onPress: () => resolve(opt.value),
    }));
    buttons.push({ text: 'Cancel', style: 'cancel', onPress: () => resolve(null) });
    Alert.alert(title, message, buttons);
  });
}
