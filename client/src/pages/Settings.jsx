import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Link2,
  RefreshCw,
  Database,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Server,
  Loader2,
} from 'lucide-react';
import { getServerConfig, saveServerConfig, api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { clearAll } from '../lib/db.js';
import { seedLocalData } from '../lib/seed.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import { Field, Input } from '../components/ui/Form.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { fmtDateTime } from '../lib/format.js';

export default function Settings() {
  const { success, error } = useToast();
  const { syncNow, status, pending, lastSyncedAt, lastError, refreshConfig, online } = useSync();
  const { user, updateCredential, getCurrentCredential } = useAuth();

  const initial = getServerConfig();
  const [serverUrl, setServerUrl] = useState(initial.saved ? initial.url : '');
  const [siteKey, setSiteKey] = useState(initial.saved ? initial.key : '');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const [credName, setCredName] = useState(getCurrentCredential().name);
  const [credEmail, setCredEmail] = useState(getCurrentCredential().email);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [reseeding, setReseeding] = useState(false);

  const saveConnection = (e) => {
    e.preventDefault();
    saveServerConfig({ url: serverUrl, key: siteKey });
    refreshConfig();
    success(serverUrl ? 'Dashboard connection saved' : 'Switched to local-only mode');
  };

  const testConnection = async () => {
    saveServerConfig({ url: serverUrl, key: siteKey });
    refreshConfig();
    setTesting(true);
    setTestResult(null);
    try {
      const data = await api.status();
      setTestResult({ ok: true, counts: data.counts });
      success('Connected — dashboard reachable');
    } catch (err) {
      setTestResult({ ok: false, message: err.message });
      error('Connection failed');
    } finally {
      setTesting(false);
    }
  };

  const saveCredentials = (e) => {
    e.preventDefault();
    if (newPw) {
      const current = getCurrentCredential();
      if (currentPw !== current.password) return error('Current password is incorrect');
      if (newPw.length < 4) return error('New password must be at least 4 characters');
    }
    updateCredential({ name: credName, email: credEmail, password: newPw || undefined });
    setCurrentPw('');
    setNewPw('');
    success('Account updated');
  };

  const reseed = async () => {
    setReseeding(true);
    try {
      await clearAll();
      await seedLocalData();
      success('Demo data regenerated');
      setTimeout(() => window.location.reload(), 800);
    } catch {
      error('Could not regenerate data');
      setReseeding(false);
    }
  };

  const wipe = async () => {
    await clearAll();
    success('All local data cleared');
    setTimeout(() => window.location.reload(), 600);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Settings" subtitle="Manage sync, your account and local data" icon={SettingsIcon} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Sync status */}
        <Card>
          <CardHeader title="Sync status" subtitle="Offline-first state" />
          <div className="space-y-3 p-5">
            <Row label="Connection">
              <span className={`inline-flex items-center gap-1.5 text-sm font-semibold capitalize ${status === 'success' ? 'text-emerald-600' : status === 'error' ? 'text-rose-600' : status === 'syncing' ? 'text-brand-600' : status === 'unconfigured' ? 'text-slate-500' : 'text-amber-600'}`}>
                {status === 'syncing' && <Loader2 className="h-4 w-4 animate-spin" />}
                {status === 'success' && <CheckCircle2 className="h-4 w-4" />}
                {status === 'error' && <XCircle className="h-4 w-4" />}
                {status === 'unconfigured' ? 'local only' : status}
              </span>
            </Row>
            <Row label="Network">{online ? <span className="text-emerald-600">Online</span> : <span className="text-amber-600">Offline</span>}</Row>
            <Row label="Pending changes">{pending}</Row>
            <Row label="Last synced">{lastSyncedAt ? fmtDateTime(lastSyncedAt) : 'never'}</Row>
            {lastError && status === 'error' && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{lastError}</p>
            )}
            <button className="btn-primary w-full" onClick={syncNow} disabled={!getServerConfig().configured || status === 'syncing'}>
              <RefreshCw className={`h-4 w-4 ${status === 'syncing' ? 'animate-spin' : ''}`} />
              Sync now
            </button>
          </div>
        </Card>

        {/* Dashboard connection */}
        <Card>
          <CardHeader
            title="Online dashboard"
            subtitle="WordPress site to sync with"
            action={<Link2 className="h-5 w-5 text-slate-400" />}
          />
          <form onSubmit={saveConnection} className="space-y-4 p-5">
            <Field label="Site base URL" hint="e.g. https://school.example.com/wp-json/egs/v1">
              <Input value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="https://yoursite.com/wp-json/egs/v1" />
            </Field>
            <Field label="Secret site key" hint="Set in the WordPress plugin (EGS → Settings)">
              <Input type="password" value={siteKey} onChange={(e) => setSiteKey(e.target.value)} placeholder="••••••••••••" />
            </Field>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1"><ShieldCheck className="h-4 w-4" /> Save</button>
              <button type="button" className="btn-secondary flex-1" onClick={testConnection} disabled={testing || !serverUrl}>
                {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Server className="h-4 w-4" />}
                Test
              </button>
            </div>
            {testResult && (
              <div className={`rounded-lg px-3 py-2 text-xs ${testResult.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'}`}>
                {testResult.ok
                  ? `Connected — ${Object.entries(testResult.counts).map(([k, v]) => `${v} ${k}`).join(', ')}`
                  : `Failed: ${testResult.message}`}
              </div>
            )}
            <p className="text-xs text-slate-400">
              Leave the URL empty to run in local-only mode. The EGS WordPress plugin must be installed and the matching secret key entered.
            </p>
          </form>
        </Card>

        {/* Account / credentials */}
        <Card>
          <CardHeader title="My account" subtitle="Local login credentials" action={<KeyRound className="h-5 w-5 text-slate-400" />} />
          <form onSubmit={saveCredentials} className="space-y-4 p-5">
            <Field label="Display name"><Input value={credName} onChange={(e) => setCredName(e.target.value)} /></Field>
            <Field label="Email"><Input type="email" value={credEmail} onChange={(e) => setCredEmail(e.target.value)} /></Field>
            <Field label="Current password" hint="Required only to change the password">
              <Input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} placeholder="••••••" />
            </Field>
            <Field label="New password"><Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Leave blank to keep current" /></Field>
            <button type="submit" className="btn-primary w-full">Update account</button>
            <p className="text-xs text-slate-400">Signed in as <span className="font-medium text-slate-500">{user?.name}</span> ({user?.role}).</p>
          </form>
        </Card>

        {/* Local data */}
        <Card>
          <CardHeader title="Local data" subtitle="Stored offline in this browser/app" action={<Database className="h-5 w-5 text-slate-400" />} />
          <div className="space-y-4 p-5">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              All school records are stored on this device using IndexedDB, so the app works fully offline. Regenerate to restore the demo dataset, or wipe to start empty.
            </p>
            <button className="btn-secondary w-full" onClick={() => setResetOpen(true)}>
              <RefreshCw className="h-4 w-4" /> Regenerate demo data
            </button>
            <button className="btn-danger w-full" onClick={wipe}>
              <Database className="h-4 w-4" /> Wipe all local data
            </button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={reseed}
        title="Regenerate demo data?"
        message="This replaces all local records with a fresh demo dataset. Any unsynced changes will be lost."
        confirmLabel="Regenerate"
        tone="danger"
      />
      {reseeding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 dark:bg-slate-900">
            <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Regenerating demo data…</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className="font-semibold text-slate-800 dark:text-slate-100">{children}</span>
    </div>
  );
}
