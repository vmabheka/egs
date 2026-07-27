/**
 * Lightweight auth for the dev mock server.
 *
 * The production online dashboard is a WordPress plugin (see /wordpress)
 * protected by WordPress's own user auth + an application secret. This mock
 * mirrors that contract by accepting a shared secret in the `X-EGS-Key`
 * header, so the offline app's sync code is identical against both targets.
 */
const SITE_KEY = process.env.EGS_SITE_KEY || 'egs-local-dev-key';

export function authRequired(req, res, next) {
  const key = req.get('X-EGS-Key');
  if (!key || key !== SITE_KEY) {
    return res.status(401).json({ error: 'Invalid or missing site key (X-EGS-Key header).' });
  }
  next();
}

export const expectedKey = SITE_KEY;
