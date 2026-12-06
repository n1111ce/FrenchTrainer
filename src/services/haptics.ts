import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let hapticsEnabled = true;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
}

export async function hapticTap(): Promise<void> {
  if (!hapticsEnabled) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // ignore on unsupported devices
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(8);
  }
}

export async function hapticSuccess(): Promise<void> {
  if (!hapticsEnabled) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch {
      // ignore
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate([12, 30, 18]);
  }
}

export async function hapticError(): Promise<void> {
  if (!hapticsEnabled) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.notification({ type: NotificationType.Error });
    } catch {
      // ignore
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate([25, 25, 25]);
  }
}

export async function hapticCelebration(): Promise<void> {
  if (!hapticsEnabled) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
      setTimeout(() => {
        void Haptics.notification({ type: NotificationType.Success });
      }, 90);
    } catch {
      // ignore
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate([15, 35, 20, 35, 30]);
  }
}
