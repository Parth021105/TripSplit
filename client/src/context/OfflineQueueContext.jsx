import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { expenseApi } from '../api/expenseApi';
import { useToast } from './ToastContext';

const OfflineQueueContext = createContext(null);
const QUEUE_KEY = 'tripsplit_offline_expenses';

function readQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function OfflineQueueProvider({ children }) {
  const { showToast } = useToast();
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [queue, setQueue] = useState(readQueue);
  const [syncing, setSyncing] = useState(false);

  const persistQueue = useCallback((nextQueue) => {
    setQueue(nextQueue);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(nextQueue));
  }, []);

  const enqueueExpense = useCallback(
    (tripId, payload) => {
      const clientTempId =
        payload.clientTempId || `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = {
        clientTempId,
        tripId,
        payload: { ...payload, clientTempId },
        queuedAt: new Date().toISOString(),
      };
      const next = [...readQueue(), entry];
      persistQueue(next);
      return entry;
    },
    [persistQueue]
  );

  const syncQueue = useCallback(async () => {
    const current = readQueue();
    if (current.length === 0 || !navigator.onLine) return 0;

    setSyncing(true);
    const remaining = [];
    let syncedCount = 0;

    for (const item of current) {
      try {
        await expenseApi.create(item.tripId, item.payload);
        syncedCount += 1;
      } catch (error) {
        // Keep in queue only on network failures; drop invalid 4xx payloads
        if (!error.response) {
          remaining.push(item);
        }
      }
    }

    persistQueue(remaining);
    setSyncing(false);

    if (syncedCount > 0) {
      showToast(
        `Synced ${syncedCount} offline expense${syncedCount > 1 ? 's' : ''}!`,
        'success'
      );
      window.dispatchEvent(new CustomEvent('tripsplit:synced'));
    }

    return syncedCount;
  }, [persistQueue, showToast]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (navigator.onLine && readQueue().length > 0) {
      syncQueue();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncQueue]);

  return (
    <OfflineQueueContext.Provider
      value={{
        isOnline,
        queue,
        pendingCount: queue.length,
        syncing,
        enqueueExpense,
        syncQueue,
      }}
    >
      {children}
    </OfflineQueueContext.Provider>
  );
}

export function useOfflineQueue() {
  const ctx = useContext(OfflineQueueContext);
  if (!ctx) throw new Error('useOfflineQueue must be used inside OfflineQueueProvider');
  return ctx;
}

