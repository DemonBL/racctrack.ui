import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const JWT_KEY = 'jwtToken';

async function getJwt() {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(JWT_KEY);
    return await SecureStore.getItemAsync(JWT_KEY);
  } catch (e) {
    console.log('[api] getJwt error:', e);
    return null;
  }
}

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5016/api',
  timeout: 15000,
});

// ✅ JWT і для web, і для mobile
api.interceptors.request.use(async (config) => {
  const token = await getJwt();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
