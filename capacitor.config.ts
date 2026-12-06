import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.frencharcade.app',
  appName: 'French Arcade',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    backgroundColor: '#000000',
    allowMixedContent: true,
  },
  plugins: {
    CapacitorUpdater: {
      // Self-hosted OTA mode: the app checks GitHub Releases ota-manifest.json manually via src/services/ota.ts
      autoUpdate: false,
      statsUrl: '',
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#00000000',
    },
  },
};

export default config;
