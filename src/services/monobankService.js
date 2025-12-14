import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import api from './api';

const MONO_TOKEN_KEY = 'monoToken';
const MONO_LAST_SYNC_KEY = 'monoLastSyncUtc';

async function setItem(key, value) {
  if (Platform.OS === 'web') localStorage.setItem(key, value);
  else await SecureStore.setItemAsync(key, value);
}

async function getItem(key) {
  if (Platform.OS === 'web') return localStorage.getItem(key);
  return await SecureStore.getItemAsync(key);
}

async function removeItem(key) {
  if (Platform.OS === 'web') localStorage.removeItem(key);
  else await SecureStore.deleteItemAsync(key);
}

function extractError(e, fallback = 'Помилка') {
  const msg =
    e?.response?.data?.error ||
    e?.response?.data?.message ||
    e?.response?.data ||
    e?.message ||
    fallback;
  return typeof msg === 'string' ? msg : JSON.stringify(msg);
}

const monobankService = {
  async getStoredToken() {
    return await getItem(MONO_TOKEN_KEY);
  },

  async setStoredToken(token) {
    await setItem(MONO_TOKEN_KEY, token);
  },

  async clearStoredToken() {
    await removeItem(MONO_TOKEN_KEY);
  },

  async getLastSyncUtc() {
    return await getItem(MONO_LAST_SYNC_KEY);
  },

  async setLastSyncUtc(iso) {
    await setItem(MONO_LAST_SYNC_KEY, iso);
  },

  async clearLastSyncUtc() {
    await removeItem(MONO_LAST_SYNC_KEY);
  },

  // Зберігає токен локально + підключає на бекенді
  async connect(token) {
    console.log('[mono] connect start');
    const t = String(token || '').trim();
    if (!t) throw new Error('Введіть токен');

    await this.setStoredToken(t);

    try {
      const res = await api.post('/Monobank/connect', { token: t });
      console.log('[mono] connect ok:', res?.data);
      return res.data;
    } catch (e) {
      // якщо бек не прийняв — чистимо локально
      await this.clearStoredToken();
      throw new Error(extractError(e, 'Не вдалося підключити Monobank'));
    }
  },

  async checkStatus() {
    console.log('[mono] checkStatus');
    try {
      const res = await api.get('/Monobank/check-status');
      return res.data;
    } catch (e) {
      throw new Error(extractError(e, 'Monobank не підключений'));
    }
  },

  async syncNow({ reason = 'manual' } = {}) {
    console.log('[mono] syncNow start, reason=', reason);
    try {
      const res = await api.post('/Monobank/sync');
      console.log('[mono] syncNow ok:', res?.data);

      const nowIso = new Date().toISOString();
      await this.setLastSyncUtc(nowIso);

      return res.data;
    } catch (e) {
      throw new Error(extractError(e, 'Помилка синхронізації'));
    }
  },

  async disconnect() {
    console.log('[mono] disconnect start');

    // ✅ Спочатку чистимо локально — щоб “відключення” було миттєвим у UI
    await this.clearStoredToken();
    await this.clearLastSyncUtc();

    try {
      const res = await api.delete('/Monobank/disconnect');
      console.log('[mono] disconnect ok:', res?.data);
      return res.data;
    } catch (e) {
      // навіть якщо бек каже "не підключено" — локально ми вже відключили
      console.log('[mono] disconnect backend error:', e?.response?.status, e?.message);
      return { message: 'Disconnected locally' };
    }
  },
};

export default monobankService;
