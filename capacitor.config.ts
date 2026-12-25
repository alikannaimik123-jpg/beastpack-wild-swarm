import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.beastpack.wildswarm',
  appName: 'Beastpack',
  webDir: 'dist',
  backgroundColor: '#141a24',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#141a24',
      overlaysWebView: true,
    },
    SplashScreen: {
      launchShowDuration: 900,
      backgroundColor: '#141a24',
      showSpinner: false,
    },
  },
};

export default config;
