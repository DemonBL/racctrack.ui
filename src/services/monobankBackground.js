import { Platform } from 'react-native';
import monobankService from './monobankService';
import useAuthStore from '../store/authStore';

// Native-only (динамічно, щоб web не ламався)
let BackgroundTask = null;
let TaskManager = null;

const TASK_NAME = 'MONOBANK_SYNC_TASK';

if (Platform.OS !== 'web') {
  BackgroundTask = require('expo-background-task');
  TaskManager = require('expo-task-manager');

  // defineTask має бути в global scope
  TaskManager.defineTask(TASK_NAME, async () => {
    try {
      // Перевіряємо авторизацію
      const authToken = useAuthStore.getState().token;
      if (!authToken) {
        console.log('[mono-bg] no auth token -> NoData');
        return BackgroundTask.BackgroundTaskResult.NoData;
      }

      // Перевіряємо, чи є mono token у локальному сховищі (умова з ТЗ)
      const monoToken = await monobankService.getStoredToken();
      if (!monoToken) {
        console.log('[mono-bg] no mono token -> NoData');
        return BackgroundTask.BackgroundTaskResult.NoData;
      }

      console.log('[mono-bg] running background sync...');
      const res = await monobankService.syncNow({ silent: true, reason: 'background-task' });

      if (res) return BackgroundTask.BackgroundTaskResult.Success;
      return BackgroundTask.BackgroundTaskResult.NoData;
    } catch (e) {
      console.log('[mono-bg] task failed:', e);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

let intervalId = null;

export async function startMonobankScheduler() {
  console.log('[mono-bg] startMonobankScheduler()');

  // 1) Foreground/web interval (раз на 1 годину)
  if (!intervalId) {
    intervalId = setInterval(async () => {
      const token = useAuthStore.getState().token;
      if (!token) return;

      const monoToken = await monobankService.getStoredToken();
      if (!monoToken) return;

      console.log('[mono-bg] interval tick -> sync');
      await monobankService.syncNow({ silent: true, reason: 'interval' });
    }, 60 * 60 * 1000);
  }

  // 2) Native background task
  if (Platform.OS !== 'web' && BackgroundTask && TaskManager) {
    const status = await BackgroundTask.getStatusAsync();
    console.log('[mono-bg] BackgroundTask status:', status);

    const registered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (!registered) {
      console.log('[mono-bg] registering task...');
      await BackgroundTask.registerTaskAsync(TASK_NAME, {
        minimumInterval: 60, // minutes (≈ 1 година). ОС може запускати пізніше. :contentReference[oaicite:5]{index=5}
      });
    } else {
      console.log('[mono-bg] task already registered');
    }
  }
}

export async function stopMonobankScheduler() {
  console.log('[mono-bg] stopMonobankScheduler()');

  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }

  if (Platform.OS !== 'web' && BackgroundTask && TaskManager) {
    const registered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (registered) {
      console.log('[mono-bg] unregistering task...');
      await BackgroundTask.unregisterTaskAsync(TASK_NAME);
    }
  }
}

// DEV: ручний тригер для тестів (працює лише в dev) :contentReference[oaicite:6]{index=6}
export async function triggerMonobankTaskForTesting() {
  if (Platform.OS === 'web' || !BackgroundTask) return false;
  console.log('[mono-bg] triggerTaskWorkerForTestingAsync()');
  return await BackgroundTask.triggerTaskWorkerForTestingAsync();
}
