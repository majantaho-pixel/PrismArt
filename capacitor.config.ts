const config = {
  appId: 'com.prismart.coloring',
  appName: 'PrismArt',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FFF9F5',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: false,
      backgroundColor: '#FFF9F5',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
