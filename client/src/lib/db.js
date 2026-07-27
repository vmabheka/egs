import Dexie from 'dexie';
import { RESOURCES } from './constants.js';

/**
 * Offline-first local database.
 *
 * Every read in the app comes from these local tables (so it works with no
 * network), and every write is mirrored into `syncQueue` so the sync engine
 * can later push it to the online admin dashboard.
 */
export const db = new Dexie('egs_school');

const schema = {
  syncQueue: '++queueId, resource, op, recordId, createdAt',
  meta: 'key',
};
for (const r of RESOURCES) schema[r] = 'id, updatedAt, *search';

db.version(1).stores(schema);

/* ----------------------------- helpers ----------------------------- */
const uid = () =>
  (crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

const now = () => Date.now();

/**
 * Generic write helpers. Each one updates the local table immediately
 * (so the UI reflects the change via useLiveQuery) AND enqueues a sync
 * change for the background engine.
 */
export async function createRecord(resource, record) {
  const ts = now();
  const full = {
    ...record,
    id: record.id || uid(),
    createdAt: record.createdAt || ts,
    updatedAt: ts,
  };
  await db.table(resource).put(full);
  await db.syncQueue.add({
    queueId: undefined,
    resource,
    op: 'put',
    recordId: full.id,
    payload: full,
    createdAt: ts,
  });
  return full;
}

export async function updateRecord(resource, id, patch) {
  const existing = (await db.table(resource).get(id)) || {};
  const updated = { ...existing, ...patch, id, updatedAt: now() };
  await db.table(resource).put(updated);
  await db.syncQueue.add({
    resource,
    op: 'put',
    recordId: id,
    payload: updated,
    createdAt: now(),
  });
  return updated;
}

export async function deleteRecord(resource, id) {
  await db.table(resource).delete(id);
  await db.syncQueue.add({
    resource,
    op: 'delete',
    recordId: id,
    createdAt: now(),
  });
}

/** Replace the whole local store (used by pull / reset). */
export async function replaceAll(records) {
  for (const r of RESOURCES) {
    const rows = records[r] || [];
    await db.transaction('rw', db.table(r), async () => {
      await db.table(r).clear();
      if (rows.length) await db.table(r).bulkPut(rows);
    });
  }
}

export async function clearAll() {
  for (const r of RESOURCES) await db.table(r).clear();
  await db.syncQueue.clear();
}

export async function getMeta(key, fallback = null) {
  const row = await db.meta.get(key);
  return row ? row.value : fallback;
}

export async function setMeta(key, value) {
  await db.meta.put({ key, value });
}

export async function pendingCount() {
  return db.syncQueue.count();
}

export default db;
