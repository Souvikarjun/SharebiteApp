import Constants from 'expo-constants';

function normalizeBaseUrl(url: string) {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

export const API_BASE_URL = normalizeBaseUrl(
  (process.env.EXPO_PUBLIC_API_BASE_URL as string | undefined) ??
    (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ??
    'http://10.0.2.2:4000/api',
);
