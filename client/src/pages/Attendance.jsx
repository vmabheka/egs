import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CalendarCheck,
  Check,
  X,
  Clock,
  Save,
  ChevronLeft,
  ChevronRight,
  CheckCheck,
} from 'lucide-react';
import { db, createRecord, updateRecord } from '../lib/db.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { TableSkeleton } from '../components/ui/Skeleton.jsx';
import { Field, Select } from '../components/ui/Form.jsx';
import { fmtDate, fmtPct } from '../lib/format.js';
import clsx from 'clsx';

const STATUSES = [
  { key: 'Present', icon: Check, tone: 'emerald' },
  { key: 'Late', icon: Clock, tone: 'amber' },
  { key: 'Absent', icon: X, tone: 'rose' },
];

const TONE_BTN = {
  Present: 'bg-emerald-500 text-white border-emerald-500',
  Late: 'bg-amber-500 text-white border-amber-500',
  Absent: 'bg-rose-500 text-white border-rose-500',
};

function shiftDate(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function Attendance() {
  const { success, error } = useToast();
  const classes = useLiveQuery(() => db.classes.toArray(), []) || [];
  const students = useLiveQuery(() => db.students.toArray(), []);
  const allAttendance = useLiveQuery(() => db.attendance.toArray(), []);

  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [draft, setDraft] = useState({}); // studentId -> status

  useEffect(() => {
    if (!classId && classes.length) setClassId(classes[0].id);
  }, [classes, classId]);

  const roster = useMemo(
    () => (students || []).filter((s) => s.classId === classId).sort((a, b) => String(a.name).localeCompare(String(b.name))),
    [students, classId]
  );

  // load existing attendance for this class+date into the draft
  useEffect(() => {
    if (!allAttendance || !classId) return;
    const existing = {};
    allAttendance
      .filter((a) => a.classId === classId && a.date === date)
      .forEach((a) => { existing[a.studentId] = a.status; });
    setDraft(existing);
  }, [allAttendance, classId, date]);

  const setStatus = (studentId, status) =>
    setDraft((d) => ({ ...d, [studentId]: d[studentId] === status ? undefined : status }));

  const markAll = (status) => {
    const next = {};
    roster.forEach((s) => { next[s.id] = status; });
    setDraft(next);
  };

  const counts = useMemo(() => {
    const c = { Present: 0, Late: 0, Absent: 0, unset: 0 };
    roster.forEach((s) => {
      const st = draft[s.id];
      if (st) c[st]++;
      else c.unset++;
    });
    return c;
  }, [roster, draft]);

  const rate = roster.length ? (counts.Present + counts.Late) / roster.length : 0;

  const save = async () => {
    const marked = roster.filter((s) => draft[s.id]);
    if (!marked.length) return error('Mark at least one student first');
    try {
      const cls = classes.find((c) => c.id === classId);
      for (const s of marked) {
        const existing = allAttendance?.find((a) => a.studentId === s.id && a.date === date);
        const payload = {
          studentId: s.id,
          studentName: s.name,
          classId,
          className: cls?.name || '',
          date,
          status: draft[s.id],
        };
        if (existing) await updateRecord('attendance', existing.id, payload);
        else await createRecord('attendance', payload);
      }
      success(`Attendance saved for ${marked.length} student${marked.length > 1 ? 's' : ''}`);
    } catch {
      error('Could not save attendance');
    }
  };

  const loading = students === undefined || allAttendance === undefined;
  const saved = roster.length > 0 && counts.unset < roster.length;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Attendance"
        subtitle="Mark daily attendance per class"
        icon={CalendarCheck}
      />

      <Card className="mb-4">
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-end">
          <Field label="Class" className="lg:w-64">
            <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Date">
            <div className="flex items-center gap-2">
              <button className="icon-btn" onClick={() => setDate(shiftDate(date, -1))} aria-label="Previous day"><ChevronLeft className="h-4 w-4" /></button>
              <input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="input" />
              <button className="icon-btn" onClick={() => setDate(shiftDate(date, 1))} disabled={date >= new Date().toISOString().slice(0, 10)} aria-label="Next day"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </Field>
          <div className="ml-auto flex items-center gap-2">
            {saved && <span className="text-xs font-medium text-emerald-600">Saved ✓</span>}
            <button className="btn-secondary btn-sm" onClick={() => markAll('Present')} disabled={!roster.length}>
              <CheckCheck className="h-4 w-4" /> Mark all present
            </button>
            <button className="btn-primary btn-sm" onClick={save} disabled={!roster.length}>
              <Save className="h-4 w-4" /> Save
            </button>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card><TableSkeleton rows={6} cols={3} /></Card>
      ) : roster.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarCheck}
            title="No students in this class"
            description="Assign students to this class to take attendance."
          />
        </Card>
      ) : (
        <>
          {/* Summary bar */}
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryStat label="Attendance rate" value={fmtPct(rate)} tone="brand" />
            {STATUSES.map((s) => (
              <SummaryStat key={s.key} label={s.key} value={counts[s.key]} tone={s.tone} />
            ))}
          </div>

          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Roster · {fmtDate(date, 'EEEE, MMM d')}</h3>
              <span className="text-xs text-slate-400">{roster.length} students</span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {roster.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={s.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                    <p className="text-xs text-slate-400">{s.rollNo}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {STATUSES.map((st) => {
                      const active = draft[s.id] === st.key;
                      return (
                        <button
                          key={st.key}
                          onClick={() => setStatus(s.id, st.key)}
                          className={clsx(
                            'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                            active
                              ? TONE_BTN[st.key]
                              : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                          )}
                        >
                          <st.icon className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">{st.key}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}

const TONE_TEXT = {
  brand: 'text-brand-600 dark:text-brand-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
};

function SummaryStat({ label, value, tone }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={clsx('mt-1 text-2xl font-bold', TONE_TEXT[tone])}>{value}</p>
    </Card>
  );
}
