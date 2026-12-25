import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { StatusBar, Style } from '@capacitor/status-bar';

export async function initNativeLandscapeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.hide();
  } catch {
    /* Optional */
  }
  try {
    await ScreenOrientation.lock({ orientation: 'landscape' });
  } catch {
    /* Optional */
  }
}

export function vibrate(kind: 'light' | 'success' | 'error', enabled: boolean) {
  if (!enabled) return;
  if (Capacitor.isNativePlatform()) {
    if (kind === 'success') Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    else if (kind === 'error') Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
    else Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(kind === 'success' ? [12, 30, 18] : 8);
  }
}
