# PrismArt — Android & Offline APK Setup Guide

**PrismArt — 3D Color by Number Studio** (*Imagine • Color • Create*) is built as an offline-first Android coloring game using locally bundled fonts, 125+ built-in 3D coloring artworks across 13 categories, 12 rotating welcome scenes, 10 bundled background music tracks, IndexedDB persistence, a Web Worker local photo-to-3D coloring engine, PWA precaching, and Capacitor Android integration.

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

## 2. Packaging for Android APK (Capacitor)

### Prerequisites
- Node.js 24+ (required by Capacitor 9 CLI)
- JDK 21
- Android Studio / Android SDK (API 34+ / 37 recommended, `minSdk` 26 / Android 8.0+)

### Add & Sync Android Project
```bash
npm install -D @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
```

### Required Android Permissions (`android/app/src/main/AndroidManifest.xml`)
Ensure the following permissions are present for camera photo capture and gallery photo import on Android 10+:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
```

### App Icon & Splash Screen
Generate adaptive Android launcher icons and splash screens matching PrismArt's deep indigo launch screen (`#1E1B4B`):
```bash
npx @capacitor/assets generate --iconBackgroundColor '#1E1B4B' --splashBackgroundColor '#1E1B4B'
```

### Build Debug APK Locally
```bash
cd android
./gradlew assembleDebug
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## 3. Automated GitHub Actions APK Builds

Because Android SDK / Gradle are not installed inside web preview containers, the included workflow at `.github/workflows/android-build.yml` automatically compiles `prismart-debug-apk` on GitHub Actions on every push or pull request (and via manual `workflow_dispatch`).

To also enable **Signed Release APK** builds, add these optional Repository Secrets in GitHub Settings → Secrets and variables → Actions:
- `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` keystore file
- `ANDROID_KEYSTORE_PASSWORD`: Keystore password
- `ANDROID_KEY_ALIAS`: Signing key alias
- `ANDROID_KEY_PASSWORD`: Signing key password
