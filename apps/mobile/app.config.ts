import type { ExpoConfig } from 'expo/config';

// Build-time configuration. API URL comes from the environment so dev/staging/prod builds differ
// only by env (see docs/dev-setup.md). Nothing secret belongs here — it ships inside the app.
const config: ExpoConfig = {
  name: 'كاشيرو',
  slug: 'daftarak',
  scheme: 'daftarak',
  version: process.env.APP_VERSION || '1.0.1',
  // OTA updates only within the same app version (native changes always need a store build).
  runtimeVersion: { policy: 'appVersion' },
  updates: process.env.EAS_PROJECT_ID ? { url: `https://u.expo.dev/${process.env.EAS_PROJECT_ID}` } : undefined,
  orientation: 'default',
  icon: './assets/icon.png',
  // The app follows the system only when the owner picks "automatic" in المظهر.
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: process.env.IOS_BUNDLE_ID || 'app.daftarak',
    // Store build number (GitHub Actions run number; EAS manages its own remotely).
    buildNumber: process.env.BUILD_NUMBER || '1',
    // iPhone only: an iPad build would also need iPad screenshots and iPad review.
    supportsTablet: false,
    infoPlist: {
      NSFaceIDUsageDescription: 'لفتح كاشيرو ببصمة الوش بدل الرقم السري',
      NSCameraUsageDescription: 'لقراءة الباركود وتصوير المنتجات',
      NSBluetoothAlwaysUsageDescription: 'للطباعة على طابعة الفواتير بالبلوتوث',
      CFBundleAllowMixedLocalizations: true,
      // Only standard encryption (HTTPS, the encrypted database): exempt, so TestFlight builds need no compliance answer.
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'app.daftarak',
    versionCode: Number(process.env.BUILD_NUMBER || 1),
    adaptiveIcon: {
      backgroundColor: '#0F4CC7',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Data stays on the phone and in our own encrypted backups (Phase 6), never in Google auto-backup.
    allowBackup: false,
    // Location only for Bluetooth scanning on Android ≤ 11 (added by react-native-ble-plx with maxSdkVersion 30).
    // REQUEST_INSTALL_PACKAGES: in-app updates outside the store (removed from Play builds: STORE_BUILD=1).
    permissions: ['CAMERA', 'BLUETOOTH', 'BLUETOOTH_ADMIN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_SCAN', ...(process.env.STORE_BUILD === '1' ? [] : ['REQUEST_INSTALL_PACKAGES'])],
    // Never ask for what the app does not use (store review + customer trust).
    blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.SYSTEM_ALERT_WINDOW', 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK'],
  },
  plugins: [
    'expo-router',
    ['expo-sqlite', { useSQLCipher: true, enableFTS: true }],
    'expo-secure-store',
    ['expo-localization', { supportedLocales: { ios: ['ar', 'en'], android: ['ar', 'en'] } }],
    'expo-font',
    ['expo-local-authentication', { faceIDPermission: 'لفتح كاشيرو ببصمة الوش بدل الرقم السري' }],
    ['expo-image-picker', { cameraPermission: 'لقراءة الباركود وتصوير المنتجات', photosPermission: 'لاختيار صورة المنتج', microphonePermission: false }],
    'expo-document-picker',
    ['react-native-ble-plx', { isBackgroundEnabled: false, modes: [], bluetoothAlwaysPermission: 'للطباعة على طابعة الفواتير بالبلوتوث', neverForLocation: true }],
    // Store/TestFlight builds need the production push environment (IOS_APS_MODE=production in CI).
    ['expo-notifications', { color: '#0F4CC7', mode: process.env.IOS_APS_MODE === 'production' ? 'production' : 'development' }],
    // Short UI sounds only: no microphone, no background playback (Apple rejects unused background audio).
    ['expo-audio', { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false }],
    // AdMob (free plan only, PLAN.md §18). Google's public TEST app ids unless real ids are provided at build time.
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: process.env.ADMOB_ANDROID_APP_ID || 'ca-app-pub-3940256099942544~3347511713',
        iosAppId: process.env.ADMOB_IOS_APP_ID || 'ca-app-pub-3940256099942544~1458002511',
        delayAppMeasurementInit: true,
        // No userTrackingUsageDescription: the app does not track (iOS ads are non-personalised), so there is no
        // App Tracking Transparency prompt and no NSUserTrackingUsageDescription in Info.plist.
      },
    ],
    './plugins/withReleaseSigning',
    './plugins/withLibraryBuildConfig',
    './plugins/withLegacyLocationOnly',
    './plugins/withE2ECleartext',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#0F4CC7' }],
  ],
  experiments: { typedRoutes: true },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8787',
    eas: process.env.EAS_PROJECT_ID ? { projectId: process.env.EAS_PROJECT_ID } : undefined,
    // Store billing (RevenueCat public SDK keys; empty → in-app purchase hidden, activation codes still work).
    appStoreId: process.env.APP_STORE_ID || '',
    revenuecat: { android: process.env.REVENUECAT_ANDROID_KEY || '', ios: process.env.REVENUECAT_IOS_KEY || '' },
    supportWhatsApp: process.env.SUPPORT_WHATSAPP || '',
    // Play / App Store build (STORE_BUILD=1): updates come from the store, no manual payments / activation codes.
    storeBuild: process.env.STORE_BUILD === '1',
    // Play Integrity: Google Cloud project number linked in Play Console.
    gcpProjectNumber: process.env.GCP_PROJECT_NUMBER || '',
    // Real ad unit ids are injected at release build time; empty → Google test units.
    admob: {
      bannerAndroid: process.env.ADMOB_BANNER_ANDROID || '',
      bannerIos: process.env.ADMOB_BANNER_IOS || '',
      interstitialAndroid: process.env.ADMOB_INTERSTITIAL_ANDROID || '',
      interstitialIos: process.env.ADMOB_INTERSTITIAL_IOS || '',
    },
  },
};

export default config;
