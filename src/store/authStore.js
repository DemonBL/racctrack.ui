import { create } from 'zustand';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const JWT_KEY = 'jwtToken';

async function saveJwt(token) {
  if (Platform.OS === 'web') localStorage.setItem(JWT_KEY, token);
  else await SecureStore.setItemAsync(JWT_KEY, token);
}

async function loadJwt() {
  if (Platform.OS === 'web') return localStorage.getItem(JWT_KEY);
  return await SecureStore.getItemAsync(JWT_KEY);
}

async function clearJwt() {
  if (Platform.OS === 'web') localStorage.removeItem(JWT_KEY);
  else await SecureStore.deleteItemAsync(JWT_KEY);
}

const useAuthStore = create((set) => ({
  user: null,
  token: null,

  // login/logout можна викликати як і раніше
  login: (token, user) => {
    console.log('[authStore] login()');
    set({ token, user });
    saveJwt(token).catch((e) => console.log('[authStore] saveJwt error:', e));
  },

  logout: async () => {
    console.log('[authStore] logout()');
    await clearJwt();
    set({ token: null, user: null });
  },

  init: () => {
    console.log('[authStore] init() loading token...');
    loadJwt()
      .then((token) => {
        if (token) {
          console.log('[authStore] token loaded');
          set({ token });
        } else {
          console.log('[authStore] no token');
        }
      })
      .catch((e) => console.log('[authStore] init error:', e));
  },
}));

export default useAuthStore;
