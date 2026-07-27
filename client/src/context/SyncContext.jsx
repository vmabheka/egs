import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db.js';
import { pushPending, pullAndMerge } from '../lib/sync.js';
import { isServerConfigured } from '../lib/api.js';
import { useToast } from './ToastContext.jsx';
import { useAuth } from './AuthContext.jsx';

const SyncContext = createContext(null);

export function SyncProvider({ children }) {
  const { user } = useAuth();
  const { success, error: errorToast } = useToast();
  const [online, setOnline] = useState(navigator.onLine);
  // idle | syncing | success | error | unconfigured
  const [status, setStatus] = useState('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [lastError, setLastError] = useState(null);
  const [configured, setConfigured] = useState(isServerConfigured());
  const running = useRef(false);

  const pending = useLiveQuery(() => db.syncQueue.count(), [], 0);

  const refreshConfig = useCallback(() => setConfigured(isServerConfigured()), []);

  useEffect(() => {
    db.meta.get('lastSyncedAt').then((row) => row && setLastSyncedAt(row.value));
  }, []);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const canSync = () => configured && navigator.onLine;

  const runSync = useCallback(
    async ({ silent = false } = {}) => {
      if (!isServerConfigured()) {
        setStatus('unconfigured');
        return { skipped: true, reason: 'unconfigured' };
      }
      if (!navigator.onLine) return { skipped: true, reason: 'offline' };
      if (running.current) return { skipped: true };
      running.current = true;
      setStatus('syncing');
      setLastError(null);
      try {
        const pushed = await pushPending();
        const pulled = await pullAndMerge();
        setLastSyncedAt(Date.now());
        setStatus('success');
        if (!silent) {
          const parts = [];
          if (pushed.pushed) parts.push(`${pushed.pushed} change${pushed.pushed > 1 ? 's' : ''} pushed`);
          if (pulled.merged) parts.push(`${pulled.merged} update${pulled.merged > 1 ? 's' : ''} pulled`);
          if (parts.length) success(`Synced to dashboard: ${parts.join(' · ')}`);
          else success('Already up to date.');
        }
        return { pushed: pushed.pushed, merged: pulled.merged };
      } catch (e) {
        setStatus('error');
        setLastError(e.message || 'Sync failed');
        if (!silent && !e.offline) errorToast(e.message);
        return { error: e.message };
      } finally {
        running.current = false;
      }
    },
    [success, errorToast]
  );

  // auto-sync when configured + online
  useEffect(() => {
    if (!user || !canSync()) return;
    runSync({ silent: true });
    const interval = setInterval(() => {
      if (isServerConfigured() && navigator.onLine) runSync({ silent: true });
    }, 45000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, configured, runSync]);

  useEffect(() => {
    if (online && user && configured) runSync({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, user, configured]);

  // kick a near-immediate sync when the queue first fills
  const prevPending = useRef(0);
  useEffect(() => {
    if (user && canSync() && pending > 0 && prevPending.current === 0) {
      const t = setTimeout(() => runSync({ silent: true }), 1200);
      return () => clearTimeout(t);
    }
    prevPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, user, configured]);

  const value = {
    pending,
    online,
    configured,
    status: configured ? status : 'unconfigured',
    lastSyncedAt,
    lastError,
    syncNow: () => runSync({ silent: false }),
    refreshConfig,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export const useSync = () => useContext(SyncContext);
