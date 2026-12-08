'use client';

import { useEffect, useState } from 'react';
import { SyncClient } from '@/lib/offline/sync-client';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

export function PwaRegister() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState({ orders: 0, payments: 0 });
  const [isSyncing, setIsSyncing] = useState(false);

  const checkPending = async () => {
    try {
      const counts = await SyncClient.getPendingCounts();
      setPendingCount(counts);
    } catch {}
  };

  const handleManualSync = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    try {
      await SyncClient.syncPendingData();
      await checkPending();
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsOnline(navigator.onLine);

    // In development mode, unregister any active service workers to prevent ChunkLoadError and webpack HMR timeout
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'development') {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const registration of registrations) {
            registration.unregister().then(() => {
              console.log('Unregistered dev service worker to prevent chunk conflict');
            });
          }
        });
      } else {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => console.log('PWA ServiceWorker active with scope:', reg.scope))
          .catch((err) => console.warn('PWA ServiceWorker registration failed:', err));
      }
    }

    // Cache server data initially if online
    if (navigator.onLine) {
      SyncClient.cacheServerData();
    }
    checkPending();

    const handleOnline = async () => {
      setIsOnline(true);
      setIsSyncing(true);
      try {
        await SyncClient.syncPendingData();
        await checkPending();
      } finally {
        setIsSyncing(false);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const interval = setInterval(checkPending, 10000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  const totalPending = pendingCount.orders + pendingCount.payments;

  return (
    <div className="no-print flex items-center gap-2 text-xs">
      {isOnline ? (
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Wifi className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Online</span>
        </span>
      ) : (
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline (Local Mode)</span>
        </span>
      )}

      {totalPending > 0 && (
        <button
          onClick={handleManualSync}
          disabled={!isOnline || isSyncing}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30 transition-colors"
          title="Click to sync pending data"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{totalPending} unsynced</span>
        </button>
      )}
    </div>
  );
}
