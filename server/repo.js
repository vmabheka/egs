import { getStore, save, RESOURCES } from './db.js';

export function isValidResource(r) {
  return RESOURCES.includes(r);
}

function table(resource) {
  return getStore()[resource];
}

/** Upsert a document (from a sync change or a direct API call). */
export function upsertDoc(resource, record) {
  const id = record.id;
  if (!id) throw new Error('record.id is required');
  const list = table(resource);
  const now = Date.now();
  record.updatedAt = record.updatedAt || now;
  const idx = list.findIndex((d) => d.id === id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...record, id, _deleted: false };
  } else {
    list.push({ ...record, id, _deleted: false, createdAt: record.createdAt || now });
  }
  save();
  return record;
}

export function deleteDoc(resource, id) {
  const list = table(resource);
  const idx = list.findIndex((d) => d.id === id);
  const now = Date.now();
  if (idx >= 0) {
    list[idx]._deleted = true;
    list[idx].updatedAt = now;
  } else {
    list.push({ id, _deleted: true, updatedAt: now });
  }
  save();
}

export function getAll(resource) {
  return table(resource)
    .filter((d) => !d._deleted)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function getOne(resource, id) {
  const doc = table(resource).find((d) => d.id === id && !d._deleted);
  return doc ? { ...doc } : null;
}

export function count(resource) {
  return table(resource).filter((d) => !d._deleted).length;
}

export function getRecent(resource, limit = 5) {
  return table(resource)
    .filter((d) => !d._deleted)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, limit)
    .map((d) => ({ ...d }));
}

export function changedSince(resource, since = 0) {
  return table(resource)
    .filter((d) => (d.updatedAt || 0) > since)
    .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0))
    .map((d) => ({ ...d }));
}

export function setSyncTime(resource, ts) {
  getStore().syncState[resource] = ts;
  save();
}
