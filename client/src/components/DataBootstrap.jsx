import { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { db } from '../lib/db.js';
import { seedLocalData, isSeeded } from '../lib/seed.js';
import { pullAndMerge } from '../lib/sync.js';
import Spinner from './ui/Spinner.jsx';

const STAGES = ['Connecting', 'Loading data', 'Ready'];

/**
 * Ensures the local IndexedDB has data before the app renders its shell.
 * Priority: pull the canonical dataset from the server dashboard; if the
 * server is unreachable or empty, fall back to a locally generated demo
 * set so the app is still fully usable offline.
 */
export default function DataBootstrap({ children }) {
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const seeded = await isSeeded();
        if (!seeded) {
          setStage(1);
          // Try to pull from the online dashboard first.
          let got = 0;
          try {
            const res = await pullAndMerge();
            got = res.merged || 0;
          } catch {
            got = 0;
          }
          if (!got) {
            // Offline or empty server — generate a local demo dataset.
            await seedLocalData();
          }
        }
        // Touch each table to warm up the live queries.
        await Promise.all([
          db.students.count(),
          db.teachers.count(),
          db.classes.count(),
        ]);
        if (!cancelled) {
          setStage(2);
          setTimeout(() => !cancelled && setReady(true), 250);
        }
      } catch (e) {
        console.error('Bootstrap failed', e);
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (ready) return children;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 dark:bg-slate-950">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/30">
          <GraduationCap className="h-8 w-8" />
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-slate-900 dark:text-white">Evergreen School System</p>
          <p className="mt-1 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Spinner size={14} className="text-brand-500" />
            {STAGES[stage]}…
          </p>
        </div>
      </div>
    </div>
  );
}
