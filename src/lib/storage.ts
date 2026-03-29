import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'sharebite-auth-token';

async function clearSecureToken() {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    return;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    // Some Expo canary/runtime combinations expose SecureStore without the native delete method.
    if (!message.includes('deleteValueWithKeyAsync')) {
      throw error;
    }
  }

  await SecureStore.setItemAsync(TOKEN_KEY, '');
}

async function getSecureToken() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  return token || null;
}

export const authStorage = {
  clear: clearSecureToken,
  get: getSecureToken,
  set: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
};
