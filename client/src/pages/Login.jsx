import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/ui/Spinner.jsx';

export default function Login() {
  const { login, loginDemo, user, demo } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('admin@school.edu');
  const [password, setPassword] = useState('admin123');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, navigate, from]);

  const submit = async (e, creds) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const u = creds ? await loginDemo() : await login({ email, password });
      success(`Welcome back, ${u.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      error(err.offline ? 'Cannot reach the server. Please retry.' : err.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Left brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900 p-12 text-white lg:flex">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-10 right-0 h-96 w-96 rounded-full bg-brand-300/30 blur-3xl" />
        </div>
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold">Evergreen</p>
            <p className="text-sm text-white/70">School System</p>
          </div>
        </div>

        <div className="relative">
          <h1 className="max-w-md text-4xl font-bold leading-tight">
            Manage your school, anywhere — even offline.
          </h1>
          <p className="mt-4 max-w-md text-white/80">
            An offline-first platform for students, teachers, attendance, grades and fees.
            Work without a connection and sync to the admin dashboard when you're back online.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            {[
              { icon: WifiOff, label: 'Works offline' },
              { icon: ShieldCheck, label: 'Secure auth' },
              { icon: Sparkles, label: 'Live demo data' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm backdrop-blur">
                <f.icon className="h-4 w-4" />
                {f.label}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-white/60">© {new Date().getFullYear()} Evergreen School System</p>
      </div>

      {/* Right form panel */}
      <div className="flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:w-1/2">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">Evergreen</p>
              <p className="text-sm text-slate-500">School System</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Sign in to your admin dashboard.
          </p>

          <form onSubmit={(e) => submit(e)} className="mt-8 space-y-4">
            <div>
              <label className="label">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input pl-9"
                  placeholder="you@school.edu"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={show ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input pl-9 pr-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <Spinner size={16} /> : null}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            OR
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <button onClick={(e) => submit(e, true)} className="btn-secondary w-full" disabled={busy}>
            <Sparkles className="h-4 w-4 text-brand-500" />
            Explore with demo account
          </button>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="font-semibold text-slate-700 dark:text-slate-200">Demo credentials</p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Email: <span className="font-mono text-brand-600 dark:text-brand-400">{demo.email}</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              Password: <span className="font-mono text-brand-600 dark:text-brand-400">{demo.password}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
