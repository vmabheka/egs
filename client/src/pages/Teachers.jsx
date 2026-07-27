import { useMemo, useState } from 'react';
import { Users, Plus, Pencil, Trash2, Mail, Phone } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, createRecord, updateRecord, deleteRecord } from '../lib/db.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { TableSkeleton } from '../components/ui/Skeleton.jsx';
import { Field, Input, Select } from '../components/ui/Form.jsx';
import { fmtCurrency, fmtDate } from '../lib/format.js';
import { SUBJECTS } from '../lib/constants.js';

const PAGE_SIZE = 9;
const empty = () => ({
  name: '',
  email: '',
  phone: '',
  subject: SUBJECTS[0],
  gender: 'Female',
  hireDate: new Date().toISOString().slice(0, 10),
  salary: '',
  status: 'Active',
});

export default function Teachers() {
  const { success, error } = useToast();
  const teachers = useLiveQuery(() => db.teachers.toArray(), []);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const filtered = useMemo(() => {
    if (!teachers) return [];
    const q = query.toLowerCase().trim();
    return teachers
      .filter((t) => (!q ? true : [t.name, t.email, t.subject].filter(Boolean).some((v) => v.toLowerCase().includes(q))))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [teachers, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const loading = teachers === undefined;

  const openNew = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (t) => { setEditing(t); setForm({ ...empty(), ...t }); setModalOpen(true); };
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return error('Name is required');
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), salary: Number(form.salary) || 0 };
      if (editing) { await updateRecord('teachers', editing.id, payload); success('Teacher updated'); }
      else { await createRecord('teachers', payload); success('Teacher added'); }
      setModalOpen(false);
    } catch { error('Could not save teacher'); } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    try { await deleteRecord('teachers', toDelete.id); success('Teacher removed'); }
    catch { error('Could not delete'); } finally { setToDelete(null); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Teachers"
        subtitle={`${filtered.length} staff member${filtered.length === 1 ? '' : 's'}`}
        icon={Users}
        actions={<button className="btn-primary btn-sm" onClick={openNew}><Plus className="h-4 w-4" /> Add teacher</button>}
      />

      <Card>
        <div className="border-b border-slate-100 p-4 dark:border-slate-800">
          <SearchInput value={query} onChange={setQuery} placeholder="Search teachers…" className="sm:max-w-md" />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-5"><div className="skeleton h-12 w-12 rounded-full" /><div className="skeleton mt-3 h-4 w-2/3" /><div className="skeleton mt-2 h-3 w-1/2" /></div>
            ))}
          </div>
        ) : paged.length === 0 ? (
          <EmptyState
            icon={Users}
            title={teachers.length === 0 ? 'No teachers yet' : 'No matches'}
            description={teachers.length === 0 ? 'Add your teaching staff to get started.' : 'Try a different search.'}
            action={teachers.length === 0 ? <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Add teacher</button> : <button className="btn-secondary" onClick={() => setQuery('')}>Clear search</button>}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {paged.map((t) => (
                <div key={t.id} className="group rounded-2xl border border-slate-200 p-5 transition hover:border-brand-200 hover:shadow-card-hover dark:border-slate-800 dark:hover:border-brand-500/40">
                  <div className="flex items-start justify-between">
                    <Avatar name={t.name} size="lg" />
                    <Badge tone={t.status === 'Active' ? 'green' : 'amber'}>{t.status}</Badge>
                  </div>
                  <h3 className="mt-3 font-semibold text-slate-800 dark:text-slate-100">{t.name}</h3>
                  <p className="text-sm font-medium text-brand-600 dark:text-brand-400">{t.subject}</p>
                  <div className="mt-3 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{t.email || '—'}</span></p>
                    <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" />{t.phone || '—'}</p>
                    <p className="flex items-center gap-2"><span className="h-3.5 w-3.5 shrink-0 font-bold">$</span>{fmtCurrency(t.salary)}/yr · since {fmtDate(t.hireDate, 'yyyy')}</p>
                  </div>
                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 opacity-0 transition group-hover:opacity-100 dark:border-slate-800">
                    <button className="btn-ghost btn-sm flex-1" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    <button className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50" onClick={() => setToDelete(t)}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-100 dark:border-slate-800">
              <Pagination page={safePage} pageCount={pageCount} setPage={setPage} total={filtered.length} />
            </div>
          </>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit teacher' : 'Add teacher'}
        size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{editing ? 'Save changes' : 'Add teacher'}</button>
        </>}
      >
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" required className="sm:col-span-2"><Input value={form.name} onChange={(e) => setField('name', e.target.value)} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setField('phone', e.target.value)} /></Field>
          <Field label="Subject"><Select value={form.subject} onChange={(e) => setField('subject', e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Gender"><Select value={form.gender} onChange={(e) => setField('gender', e.target.value)}><option>Female</option><option>Male</option></Select></Field>
          <Field label="Hire date"><Input type="date" value={form.hireDate} onChange={(e) => setField('hireDate', e.target.value)} /></Field>
          <Field label="Annual salary (USD)"><Input type="number" value={form.salary} onChange={(e) => setField('salary', e.target.value)} /></Field>
          <Field label="Status" className="sm:col-span-2"><Select value={form.status} onChange={(e) => setField('status', e.target.value)}><option>Active</option><option>On Leave</option></Select></Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove teacher?"
        message={`This will remove ${toDelete?.name} from your staff records.`}
        confirmLabel="Remove"
      />
    </div>
  );
}
