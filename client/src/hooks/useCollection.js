import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db, createRecord, updateRecord, deleteRecord } from '../lib/db.js';

/**
 * Live, offline-first access to a resource collection.
 *
 * - `items` is reactive (updates instantly from IndexedDB via useLiveQuery),
 *   so every mutation is optimistic by nature.
 * - `loading` is true only on the very first read.
 * - CRUD helpers enqueue sync changes automatically.
 */
export function useCollection(resource, { pageSize = 10 } = {}) {
  const all = useLiveQuery(() => db.table(resource).toArray(), [resource]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!all) return [];
    if (!query.trim()) return all;
    const q = query.toLowerCase();
    return all.filter((row) =>
      Object.values(row).some((v) => v != null && String(v).toLowerCase().includes(q))
    );
  }, [all, query]);

  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  return {
    loading: all === undefined,
    items: all || [],
    filtered,
    paged,
    total,
    pageCount,
    page: safePage,
    setPage,
    query,
    setQuery,
    create: (record) => createRecord(resource, record),
    update: (id, patch) => updateRecord(resource, id, patch),
    remove: (id) => deleteRecord(resource, id),
  };
}

/** Subscribe to a whole collection (no pagination) reactively. */
export function useAll(resource) {
  const items = useLiveQuery(() => db.table(resource).toArray(), [resource]);
  return { items, loading: items === undefined };
}

/** Live count of a resource. */
export function useCount(resource) {
  return useLiveQuery(() => db.table(resource).count(), [resource], 0);
}
