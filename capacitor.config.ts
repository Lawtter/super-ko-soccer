import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lawgames.superkosoccer',
  appName: 'Super KO Soccer',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#070b14',
    allowMixedContent: true,
  },
  ios: {
    backgroundColor: '#070b14',
    contentInset: 'never',
  },
};

export default config;
