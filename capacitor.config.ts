const config = {
  appId: 'com.prismart.coloring',
  appName: 'PrismArt',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#1E1B4B',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: false,
      backgroundColor: '#1E1B4B',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#1E1B4B',
    },
  },
};

export default config;
