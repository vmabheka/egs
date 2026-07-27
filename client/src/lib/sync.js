import { db, setMeta, getMeta } from './db.js';
import { api } from './api.js';

/**
 * Push all queued local changes to the server and return how many were
 * applied. Safe to call repeatedly — it flushes whatever is pending.
 */
export async function pushPending() {
  const pending = await db.syncQueue.orderBy('createdAt').toArray();
  if (!pending.length) return { pushed: 0, failed: 0 };

  const changes = pending.map((q) => ({
    resource: q.resource,
    op: q.op,
    recordId: q.recordId,
    payload: q.payload,
  }));

  const result = await api.pushSync(changes);
  // Only remove the entries the server actually accepted.
  const applied = Math.min(result.applied || 0, pending.length);
  const toRemove = pending.slice(0, applied).map((q) => q.queueId);
  if (toRemove.length) await db.syncQueue.bulkDelete(toRemove);

  await setMeta('lastSyncedAt', Date.now());
  return {
    pushed: applied,
    failed: result.failed || 0,
    received: result.received || changes.length,
  };
}

/**
 * Pull server-side changes since the last sync and merge them locally.
 * Server wins ties by updatedAt (newer wins), so multi-admin edits resolve
 * to the most recent write.
 */
export async function pullAndMerge() {
  const since = (await getMeta('lastPullAt', 0)) || 0;
  const data = await api.pull(since);
  let merged = 0;
  for (const [resource, docs] of Object.entries(data.resources || {})) {
    if (!docs.length) continue;
    await db.transaction('rw', db.table(resource), async () => {
      for (const doc of docs) {
        const local = await db.table(resource).get(doc.id);
        if (doc._deleted) {
          if (local) await db.table(resource).delete(doc.id);
          continue;
        }
        // Newer server record wins unless we have a newer local write still
        // queued (i.e. not yet synced).
        if (!local || (doc.updatedAt || 0) >= (local.updatedAt || 0)) {
          const { _deleted, ...clean } = doc;
          await db.table(resource).put(clean);
          merged++;
        }
      }
    });
  }
  await setMeta('lastPullAt', data.serverTime || Date.now());
  return { merged };
}

export async function fullSync() {
  const pushResult = await pushPending();
  const pullResult = await pullAndMerge();
  return { ...pushResult, ...pullResult };
}

export async function pendingCount() {
  return db.syncQueue.count();
}
