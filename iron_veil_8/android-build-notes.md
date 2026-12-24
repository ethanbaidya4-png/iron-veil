# Android wrapper notes

This project includes a Capacitor configuration scaffold; it is not a compiled APK. To generate an Android Studio project, install Node.js 20+, Android Studio and the Android SDK, then run:

```bash
npm install
npx cap add android
npm run android:sync
npm run android:open
```

Build a signed release APK/AAB from Android Studio after testing on physical devices. The game currently loads Three.js from a CDN, so a network connection is required unless the dependency is vendored locally. Configure the production API/WebSocket URL and HTTPS before release.
