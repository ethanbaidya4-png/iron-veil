# Android release checklist

The project includes a Capacitor wrapper configuration, not a compiled APK/AAB. Build on a machine with Node.js 20+, Android Studio and Android SDK:

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio: set release signing credentials, build an APK for internal device testing or an AAB for Play distribution. Before release, vendor the Three.js dependency and game assets locally (the current prototype uses a CDN), configure HTTPS/WSS API endpoints, test touch controls and thermal/performance behavior on low-, mid- and high-tier Android phones, and verify lifecycle, audio focus, network loss/reconnect and safe-area handling.
