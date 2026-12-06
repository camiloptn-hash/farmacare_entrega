import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.farmacare.app',
  appName: 'FARMACARE',
  webDir: 'dist',
  server: {
    url: 'http://10.204.83.159/farmacare_entrega/erp/dist/',
    cleartext: true,
    androidScheme: 'http'
  }
};

export default config;