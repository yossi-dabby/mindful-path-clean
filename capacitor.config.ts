import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'me.mindfulpath.app',
  appName: 'Mindful Path',
  webDir: 'dist',
  ios: {
    allowsLinkPreview: false,
  },
  android: {
    buildOptions: {
      keystorePath: undefined,
      keystorePassword: undefined,
      keystoreAlias: undefined,
      keystoreAliasPassword: undefined,
      releaseType: 'AAB',
    },
  },
  plugins: {
    // Capacitor 8 supplies system-bar/cutout insets, including IME changes.
    SystemBars: {
      insetsHandling: 'css',
    },
    App: {
      disableBackButtonHandler: false,
    },
    Keyboard: {
      resizeOnFullScreen: true,
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#00000000',
      androidSplashResourceName: 'launch_splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
