import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import type { OtaManifest, OtaStatus } from '../types';

const OTA_REPO =
  (import.meta.env.VITE_OTA_REPO as string | undefined)?.trim() || 'n1111ce/FrenchTrainer';

export const APP_BUNDLE_VERSION =
  (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() || '1.0.0';

export const OTA_MANIFEST_URL = `https://github.com/${OTA_REPO}/releases/download/ota-latest/ota-manifest.json`;

/**
 * Must be called early during app startup so Capgo marks the active bundle healthy
 * and does not roll back to the built-in bundle on the next launch.
 */
export async function notifyOtaAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Ignore when running outside native updater context
  }
}

export async function getActiveBundleVersion(): Promise<string> {
  if (!Capacitor.isNativePlatform()) {
    return APP_BUNDLE_VERSION;
  }
  try {
    const current = await CapacitorUpdater.current();
    return current.bundle?.version && current.bundle.version !== 'builtin'
      ? current.bundle.version
      : APP_BUNDLE_VERSION;
  } catch {
    return APP_BUNDLE_VERSION;
  }
}

async function fetchManifest(url: string): Promise<OtaManifest> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({ url });
    if (res.status < 200 || res.status >= 400) {
      throw new Error(`No OTA release found (HTTP ${res.status})`);
    }
    return typeof res.data === 'string'
      ? (JSON.parse(res.data) as OtaManifest)
      : (res.data as OtaManifest);
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`No OTA release found (HTTP ${res.status})`);
  }
  return (await res.json()) as OtaManifest;
}

export async function checkAndApplyOtaUpdate(
  onProgress?: (status: OtaStatus) => void
): Promise<OtaStatus> {
  const currentVersion = await getActiveBundleVersion();
  const checkedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  onProgress?.({
    currentVersion,
    latestVersion: null,
    state: 'checking',
    message: 'Checking GitHub Releases...',
    lastChecked: checkedAt,
  });

  try {
    const manifest = await fetchManifest(`${OTA_MANIFEST_URL}?t=${Date.now()}`);
    if (!manifest.version || !manifest.url) {
      throw new Error('Invalid ota-manifest.json');
    }

    if (manifest.version === currentVersion) {
      const upToDate: OtaStatus = {
        currentVersion,
        latestVersion: manifest.version,
        state: 'up-to-date',
        message: 'App shell is up to date.',
        lastChecked: checkedAt,
      };
      onProgress?.(upToDate);
      return upToDate;
    }

    if (!Capacitor.isNativePlatform()) {
      const webOnly: OtaStatus = {
        currentVersion,
        latestVersion: manifest.version,
        state: 'web-only',
        message: `Latest OTA bundle is v${manifest.version} (applies automatically on Android APK).`,
        lastChecked: checkedAt,
      };
      onProgress?.(webOnly);
      return webOnly;
    }

    onProgress?.({
      currentVersion,
      latestVersion: manifest.version,
      state: 'downloading',
      message: `Downloading v${manifest.version}...`,
      lastChecked: checkedAt,
    });

    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version,
    });

    await CapacitorUpdater.set(bundle);

    const ready: OtaStatus = {
      currentVersion: manifest.version,
      latestVersion: manifest.version,
      state: 'ready',
      message: `Updated to v${manifest.version}!`,
      lastChecked: checkedAt,
    };
    onProgress?.(ready);
    return ready;
  } catch (err) {
    const errorStatus: OtaStatus = {
      currentVersion,
      latestVersion: null,
      state: 'error',
      message: err instanceof Error ? err.message : 'OTA check failed',
      lastChecked: checkedAt,
    };
    onProgress?.(errorStatus);
    return errorStatus;
  }
}
