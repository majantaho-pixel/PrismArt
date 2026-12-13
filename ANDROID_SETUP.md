# PrismArt — Android & PWA Setup Guide

PrismArt is built as an offline-first React + Vite + TypeScript application using locally bundled fonts, 55+ built-in 3D coloring artworks, IndexedDB persistence, a Web Worker local photo-to-3D animation engine, PWA precaching, and Capacitor Android readiness.

## 1. Local Web & PWA Development

```bash
npm install
npm run dev
```

Build the production offline bundle (generates `dist/` with Workbox precached service worker):

```bash
npm run build
npm run preview
```

## 2. Packaging for Android (Capacitor)

### Prerequisites
- Node.js 20+
- JDK 21
- Android Studio / Android SDK (API 34+ recommended, minSdk 29 / Android 10+)

### Add & Sync Android Project
```bash
npm install -D @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
```

### Required Android Permissions (`android/app/src/main/AndroidManifest.xml`)
Ensure the following permissions are present for camera photo capture and gallery access on Android 10+:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
```

### App Icon & Splash Screen
Copy `public/pwa-512x512.png` to your Android mipmap/drawable resources or run `@capacitor/assets`:
```bash
npx @capacitor/assets generate --iconBackgroundColor '#FFF9F5' --splashBackgroundColor '#FFF9F5'
```

### Build APK Locally
```bash
cd android
./gradlew assembleDebug
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## 3. Automated GitHub Actions APK Builds

The included workflow at `.github/workflows/android-build.yml` automatically builds `prismart-debug-apk` on every push or pull request.

To also enable **Signed Release APK** builds, add these optional Repository Secrets in GitHub Settings → Secrets and variables → Actions:
- `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` keystore file
- `ANDROID_KEYSTORE_PASSWORD`: Keystore password
- `ANDROID_KEY_ALIAS`: Signing key alias
- `ANDROID_KEY_PASSWORD`: Signing key password
