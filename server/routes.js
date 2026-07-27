import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authRequired } from './auth.js';
import { RESOURCES } from './db.js';
import {
  isValidResource,
  upsertDoc,
  deleteDoc,
  getAll,
  getOne,
  count,
  getRecent,
  changedSince,
  setSyncTime,
} from './repo.js';

const router = Router();

/* ----------------------------- Health ----------------------------- */
router.get('/health', (req, res) => res.json({ ok: true, service: 'egs-server' }));

/* --------------------------- Resource REST --------------------------- */
for (const resource of RESOURCES) {
  router.get(`/${resource}`, authRequired, (req, res) => res.json(getAll(resource)));

  router.get(`/${resource}/:id`, authRequired, (req, res) => {
    const item = getOne(resource, req.params.id);
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  });

  router.post(`/${resource}`, authRequired, (req, res) => {
    const body = { ...req.body };
    if (!body.id) body.id = randomUUID();
    body.updatedAt = Date.now();
    body.createdAt = body.createdAt || Date.now();
    upsertDoc(resource, body);
    res.status(201).json(body);
  });

  router.put(`/${resource}/:id`, authRequired, (req, res) => {
    const existing = getOne(resource, req.params.id) || {};
    const body = { ...existing, ...req.body, id: req.params.id, updatedAt: Date.now() };
    upsertDoc(resource, body);
    res.json(body);
  });

  router.delete(`/${resource}/:id`, authRequired, (req, res) => {
    deleteDoc(resource, req.params.id);
    res.json({ ok: true, id: req.params.id });
  });
}

/* ------------------------------ Sync ------------------------------ */
/**
 * POST /sync  { changes: [{ resource, op, recordId, payload }] }
 * Applies a batch of offline changes pushed from the desktop app.
 */
router.post('/sync', authRequired, (req, res) => {
  const { changes = [] } = req.body || {};
  let applied = 0;
  let failed = 0;
  const now = Date.now();
  for (const change of changes) {
    try {
      if (!isValidResource(change.resource)) {
        failed++;
        continue;
      }
      if (change.op === 'delete') {
        deleteDoc(change.resource, change.recordId);
      } else if (change.payload && change.payload.id) {
        upsertDoc(change.resource, change.payload);
      } else {
        failed++;
        continue;
      }
      applied++;
      setSyncTime(change.resource, now);
    } catch (e) {
      failed++;
    }
  }
  res.json({ ok: true, applied, failed, received: changes.length, syncedAt: now });
});

/**
 * GET /sync/pull?since=<ms>
 * Returns documents changed since a timestamp so the client can reconcile.
 */
router.get('/sync/pull', authRequired, (req, res) => {
  const since = Number(req.query.since || 0);
  const result = {};
  for (const r of RESOURCES) result[r] = changedSince(r, since);
  res.json({ resources: result, serverTime: Date.now() });
});

router.get('/sync/status', authRequired, (req, res) => {
  const counts = {};
  for (const r of RESOURCES) counts[r] = count(r);
  res.json({ counts, recentStudents: getRecent('students', 5), serverTime: Date.now() });
});

export default router;
