import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  GraduationCap,
  Users,
  School,
  CalendarCheck,
  Wallet,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { db } from '../lib/db.js';
import StatCard from '../components/ui/StatCard.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { fmtCurrency, fmtPct, fmtDate } from '../lib/format.js';
import { useSync } from '../context/SyncContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const PIE_COLORS = { Paid: '#10b981', Pending: '#f59e0b', Overdue: '#f43f5e' };

export default function Dashboard() {
  const { user } = useAuth();
  const { pending, lastSyncedAt, configured } = useSync();

  const students = useLiveQuery(() => db.students.toArray(), []);
  const teachers = useLiveQuery(() => db.teachers.toArray(), []);
  const classes = useLiveQuery(() => db.classes.toArray(), []);
  const attendance = useLiveQuery(() => db.attendance.toArray(), []);
  const fees = useLiveQuery(() => db.fees.toArray(), []);

  const loading = !students || !teachers || !classes;

  const stats = useMemo(() => {
    const activeStudents = (students || []).filter((s) => s.status !== 'Inactive').length;
    const today = new Date().toISOString().slice(0, 10);
    const todays = (attendance || []).filter((a) => a.date === today);
    const present = todays.filter((a) => a.status === 'Present').length;
    const attendanceRate = todays.length ? present / todays.length : null;

    const feeStatus = (fees || []).reduce(
      (acc, f) => {
        acc[f.status] = (acc[f.status] || 0) + 1;
        return acc;
      },
      { Paid: 0, Pending: 0, Overdue: 0 }
    );
    const collected = (fees || []).reduce((sum, f) => sum + (f.paid || 0), 0);
    const outstanding = (fees || [])
      .filter((f) => f.status !== 'Paid')
      .reduce((sum, f) => sum + ((f.amount || 0) - (f.paid || 0)), 0);

    return { activeStudents, attendanceRate, feeStatus, collected, outstanding, todaysCount: todays.length };
  }, [students, attendance, fees]);

  const byClass = useMemo(() => {
    if (!classes) return [];
    return [...classes]
      .map((c) => ({
        name: c.name,
        students: (students || []).filter((s) => s.classId === c.id).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [classes, students]);

  const attendanceTrend = useMemo(() => {
    if (!attendance || !attendance.length) return [];
    const byDate = {};
    for (const a of attendance) {
      if (!byDate[a.date]) byDate[a.date] = { date: a.date, present: 0, total: 0 };
      byDate[a.date].total++;
      if (a.status === 'Present') byDate[a.date].present++;
    }
    return Object.values(byDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((d) => ({
        date: fmtDate(d.date, 'MMM d'),
        rate: d.total ? Math.round((d.present / d.total) * 100) : 0,
      }));
  }, [attendance]);

  const feePie = useMemo(
    () => [
      { name: 'Paid', value: stats.feeStatus.Paid },
      { name: 'Pending', value: stats.feeStatus.Pending },
      { name: 'Overdue', value: stats.feeStatus.Overdue },
    ],
    [stats]
  );

  const recentStudents = useMemo(
    () =>
      [...(students || [])]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 6),
    [students]
  );

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="animate-fade-in">
      {/* Greeting */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-600 dark:text-brand-400">
            {greeting}, {firstName} 👋
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            School Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Here's what's happening across your school today.
          </p>
        </div>
        {!configured && (
          <Link to="/settings" className="btn-secondary btn-sm self-start">
            <TrendingUp className="h-4 w-4" />
            Link online dashboard
          </Link>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Students"
          value={loading ? '—' : (students || []).length}
          hint={`${stats.activeStudents} active`}
          icon={GraduationCap}
          accent="brand"
          loading={loading}
        />
        <StatCard
          label="Teachers"
          value={loading ? '—' : (teachers || []).length}
          hint={`${(teachers || []).filter((t) => t.status === 'Active').length} active staff`}
          icon={Users}
          accent="violet"
          loading={loading}
        />
        <StatCard
          label="Classes"
          value={loading ? '—' : (classes || []).length}
          hint="Across 6 grades"
          icon={School}
          accent="sky"
          loading={loading}
        />
        <StatCard
          label="Today's Attendance"
          value={stats.attendanceRate == null ? '—' : fmtPct(stats.attendanceRate)}
          hint={`${stats.todaysCount} records today`}
          icon={CalendarCheck}
          accent="emerald"
          loading={loading}
        />
      </div>

      {/* Charts row */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Attendance trend"
            subtitle="Daily present rate · last 14 school days"
          />
          <div className="h-72 p-4">
            {attendanceTrend.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceTrend} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="att" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b66f5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b66f5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(v) => [`${v}%`, 'Present']}
                  />
                  <Area type="monotone" dataKey="rate" stroke="#3b66f5" strokeWidth={2.5} fill="url(#att)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={CalendarCheck} title="No attendance yet" description="Record attendance to see trends." />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Fee collection" subtitle="By status" />
          <div className="h-72 p-4">
            {fees && fees.length ? (
              <div className="flex h-full flex-col">
                <ResponsiveContainer width="100%" height="60%">
                  <PieChart>
                    <Pie data={feePie} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3}>
                      {feePie.map((entry) => (
                        <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  {feePie.map((f) => (
                    <div key={f.name}>
                      <div className="text-lg font-bold text-slate-900 dark:text-white">{f.value}</div>
                      <div className="flex items-center justify-center gap-1 text-xs text-slate-500">
                        <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[f.name] }} />
                        {f.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState icon={Wallet} title="No fees recorded" />
            )}
          </div>
        </Card>
      </div>

      {/* Secondary row */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Enrollment by class"
            subtitle="Students per class"
            action={
              <Link to="/classes" className="btn-ghost btn-sm">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="h-64 p-4">
            {byClass.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byClass} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={0} angle={-30} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="students" fill="#3b66f5" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={School} title="No classes yet" />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Finances"
            subtitle="Term fee totals"
            action={
              <Link to="/fees" className="btn-ghost btn-sm">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="space-y-4 p-5">
            <FinanceRow
              label="Collected"
              value={fmtCurrency(stats.collected)}
              tone="text-emerald-600 dark:text-emerald-400"
              icon={CheckCircle2}
            />
            <FinanceRow
              label="Outstanding"
              value={fmtCurrency(stats.outstanding)}
              tone="text-rose-600 dark:text-rose-400"
            />
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              {pending > 0
                ? `${pending} change${pending > 1 ? 's' : ''} waiting to sync`
                : configured
                ? `Last synced ${lastSyncedAt ? fmtDate(lastSyncedAt, 'MMM d, h:mm a') : 'recently'}`
                : 'Connect your WordPress dashboard in Settings to sync.'}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent students */}
      <Card className="mt-6">
        <CardHeader
          title="Recently added students"
          subtitle="Latest admissions"
          action={
            <Link to="/students" className="btn-ghost btn-sm">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        {loading ? (
          <div className="p-5 text-sm text-slate-400">Loading…</div>
        ) : recentStudents.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentStudents.map((s) => (
              <Link
                key={s.id}
                to="/students"
                className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <Avatar name={s.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                  <p className="truncate text-xs text-slate-400">{s.rollNo} · {s.className}</p>
                </div>
                <Badge tone={s.status === 'Active' ? 'green' : 'gray'}>{s.status}</Badge>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState icon={GraduationCap} title="No students yet" description="Add your first student to get started." action={<Link to="/students" className="btn-primary btn-sm">Add student</Link>} />
        )}
      </Card>
    </div>
  );
}

function FinanceRow({ label, value, tone, icon: Icon }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        {Icon && <Icon className="h-4 w-4" />}
        {label}
      </span>
      <span className={`text-lg font-bold ${tone}`}>{value}</span>
    </div>
  );
}
