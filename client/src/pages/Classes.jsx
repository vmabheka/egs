import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { School, Plus, Pencil, Trash2, Users, DoorOpen, GraduationCap } from 'lucide-react';
import { db, createRecord, updateRecord, deleteRecord } from '../lib/db.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { CardGridSkeleton } from '../components/ui/Skeleton.jsx';
import { Field, Input, Select } from '../components/ui/Form.jsx';
import { GRADES_LEVELS } from '../lib/constants.js';

const empty = (teachers) => ({
  name: '',
  grade: GRADES_LEVELS[0],
  section: 'A',
  teacherId: teachers[0]?.id || '',
  room: '',
  capacity: 30,
});

export default function Classes() {
  const { success, error } = useToast();
  const classes = useLiveQuery(() => db.classes.toArray(), []);
  const teachers = useLiveQuery(() => db.teachers.toArray(), []) || [];
  const students = useLiveQuery(() => db.students.toArray(), []);

  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => empty(teachers));
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);
  const countByClass = useMemo(() => {
    const m = {};
    (students || []).forEach((s) => { m[s.classId] = (m[s.classId] || 0) + 1; });
    return m;
  }, [students]);

  const filtered = useMemo(() => {
    if (!classes) return [];
    const q = query.toLowerCase().trim();
    return classes
      .filter((c) => (!q ? true : [c.name, c.grade, c.teacherName].filter(Boolean).some((v) => v.toLowerCase().includes(q))))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [classes, query]);

  const loading = classes === undefined;

  const openNew = () => { setEditing(null); setForm(empty(teachers)); setModalOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...empty(teachers), ...c }); setModalOpen(true); };
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    const teacher = teachers.find((t) => t.id === form.teacherId);
    const name = form.name.trim() || `${form.grade}-${form.section}`;
    const payload = {
      ...form,
      name,
      teacherName: teacher?.name || '',
      capacity: Number(form.capacity) || 30,
    };
    setSaving(true);
    try {
      if (editing) { await updateRecord('classes', editing.id, payload); success('Class updated'); }
      else { await createRecord('classes', payload); success('Class added'); }
      setModalOpen(false);
    } catch { error('Could not save class'); } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    try { await deleteRecord('classes', toDelete.id); success('Class removed'); }
    catch { error('Could not delete'); } finally { setToDelete(null); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Classes"
        subtitle={`${filtered.length} class${filtered.length === 1 ? '' : 'es'} · ${students?.length || 0} students enrolled`}
        icon={School}
        actions={<button className="btn-primary btn-sm" onClick={openNew}><Plus className="h-4 w-4" /> Add class</button>}
      />

      <div className="mb-4">
        <SearchInput value={query} onChange={setQuery} placeholder="Search classes…" className="sm:max-w-md" />
      </div>

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={School}
          title={classes.length === 0 ? 'No classes yet' : 'No matches'}
          description={classes.length === 0 ? 'Create classes to organize your students.' : 'Try a different search.'}
          action={classes.length === 0 ? <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Add class</button> : <button className="btn-secondary" onClick={() => setQuery('')}>Clear search</button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const count = countByClass[c.id] || 0;
            const pct = Math.min(100, Math.round((count / (c.capacity || 30)) * 100));
            const teacher = teacherMap[c.teacherId];
            return (
              <div key={c.id} className="card group overflow-hidden transition hover:shadow-card-hover">
                <div className="flex items-center justify-between bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-white/70">{c.grade}</p>
                    <h3 className="mt-0.5 text-2xl font-bold">{c.name}</h3>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                    <School className="h-6 w-6" />
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={teacher?.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{teacher?.name || 'Unassigned'}</p>
                      <p className="text-xs text-slate-400">{teacher?.subject || 'Class teacher'}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> Enrolled</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{count} / {c.capacity}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className={`h-full rounded-full ${pct > 90 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <DoorOpen className="h-4 w-4" /> {c.room || 'No room assigned'}
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 opacity-0 transition group-hover:opacity-100 dark:border-slate-800">
                    <button className="btn-ghost btn-sm flex-1" onClick={() => openEdit(c)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    <button className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50" onClick={() => setToDelete(c)}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit class' : 'Add class'}
        size="md"
        footer={<>
          <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{editing ? 'Save changes' : 'Add class'}</button>
        </>}
      >
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Class name" hint="Leave blank to auto-generate from grade + section" className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Grade 3-A" />
          </Field>
          <Field label="Grade"><Select value={form.grade} onChange={(e) => setField('grade', e.target.value)}>{GRADES_LEVELS.map((g) => <option key={g}>{g}</option>)}</Select></Field>
          <Field label="Section"><Select value={form.section} onChange={(e) => setField('section', e.target.value)}>{['A', 'B', 'C', 'D'].map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Class teacher"><Select value={form.teacherId} onChange={(e) => setField('teacherId', e.target.value)}>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
          <Field label="Room"><Input value={form.room} onChange={(e) => setField('room', e.target.value)} placeholder="e.g. Room 204" /></Field>
          <Field label="Capacity" className="sm:col-span-2"><Input type="number" value={form.capacity} onChange={(e) => setField('capacity', e.target.value)} /></Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove class?"
        message={`This will remove ${toDelete?.name}. Students assigned to it will keep their records but lose the class link.`}
        confirmLabel="Remove"
      />
    </div>
  );
}
