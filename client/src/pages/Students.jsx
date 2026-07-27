import { useMemo, useState } from 'react';
import { GraduationCap, Plus, Pencil, Trash2, Filter, Download } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db.js';
import { createRecord, updateRecord, deleteRecord } from '../lib/db.js';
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
import { GRADES_LEVELS } from '../lib/constants.js';

const PAGE_SIZE = 9;

const emptyForm = (classes) => ({
  name: '',
  rollNo: '',
  classId: classes[0]?.id || '',
  gender: 'Female',
  dob: '',
  guardianName: '',
  guardianPhone: '',
  email: '',
  address: '',
  admissionDate: new Date().toISOString().slice(0, 10),
  status: 'Active',
});

export default function Students() {
  const { success, error } = useToast();
  const students = useLiveQuery(() => db.students.toArray(), []);
  const classes = useLiveQuery(() => db.classes.toArray(), []) || [];

  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => emptyForm(classes));
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c.name])), [classes]);

  const filtered = useMemo(() => {
    if (!students) return [];
    const q = query.toLowerCase().trim();
    return students
      .filter((s) => (classFilter === 'all' ? true : s.classId === classFilter))
      .filter((s) =>
        !q
          ? true
          : [s.name, s.rollNo, s.email, s.guardianName, s.className]
              .filter(Boolean)
              .some((v) => v.toLowerCase().includes(q))
      )
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [students, query, classFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm(classes));
    setModalOpen(true);
  };
  const openEdit = (s) => {
    setEditing(s);
    setForm({ ...emptyForm(classes), ...s });
    setModalOpen(true);
  };

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return error('Name is required');
    const cls = classes.find((c) => c.id === form.classId);
    const payload = {
      ...form,
      name: form.name.trim(),
      firstName: form.name.split(' ')[0],
      lastName: form.name.split(' ').slice(1).join(' '),
      classId: form.classId,
      className: cls?.name || '',
      grade: cls?.grade || '',
    };
    setSaving(true);
    try {
      if (editing) {
        await updateRecord('students', editing.id, payload);
        success('Student updated');
      } else {
        await createRecord('students', payload);
        success('Student added');
      }
      setModalOpen(false);
    } catch (e) {
      error('Could not save student');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteRecord('students', toDelete.id);
      success('Student removed');
    } catch {
      error('Could not delete student');
    } finally {
      setToDelete(null);
    }
  };

  const exportCsv = () => {
    const rows = [['Name', 'Roll No', 'Class', 'Gender', 'Guardian', 'Phone', 'Status']];
    filtered.forEach((s) =>
      rows.push([s.name, s.rollNo, s.className, s.gender, s.guardianName, s.guardianPhone, s.status])
    );
    const csv = rows.map((r) => r.map((c) => `"${(c ?? '').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const loading = students === undefined;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Students"
        subtitle={`${filtered.length} of ${students?.length || 0} students`}
        icon={GraduationCap}
        actions={
          <>
            <button className="btn-secondary btn-sm" onClick={exportCsv} disabled={!filtered.length}>
              <Download className="h-4 w-4" /> Export
            </button>
            <button className="btn-primary btn-sm" onClick={openNew}>
              <Plus className="h-4 w-4" /> Add student
            </button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, roll, guardian…" className="flex-1" />
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }} className="w-full sm:w-52">
              <option value="all">All classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : paged.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title={students.length === 0 ? 'No students yet' : 'No matches'}
            description={students.length === 0 ? 'Add your first student to get started.' : 'Try a different search or filter.'}
            action={students.length === 0 ? <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Add student</button> : <button className="btn-secondary" onClick={() => { setQuery(''); setClassFilter('all'); }}>Clear filters</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="hidden px-5 py-3 font-semibold md:table-cell">Class</th>
                    <th className="hidden px-5 py-3 font-semibold lg:table-cell">Guardian</th>
                    <th className="hidden px-5 py-3 font-semibold xl:table-cell">Admitted</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paged.map((s) => (
                    <tr key={s.id} className="group transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={s.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                            <p className="truncate text-xs text-slate-400">{s.rollNo} · {s.gender}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-5 py-3 text-slate-600 dark:text-slate-300 md:table-cell">{s.className || '—'}</td>
                      <td className="hidden px-5 py-3 lg:table-cell">
                        <p className="text-slate-700 dark:text-slate-200">{s.guardianName || '—'}</p>
                        <p className="text-xs text-slate-400">{s.guardianPhone}</p>
                      </td>
                      <td className="hidden px-5 py-3 text-slate-500 dark:text-slate-400 xl:table-cell">{fmtDate(s.admissionDate)}</td>
                      <td className="px-5 py-3">
                        <Badge tone={s.status === 'Active' ? 'green' : 'gray'}>{s.status}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1 opacity-60 transition group-hover:opacity-100">
                          <button className="icon-btn" onClick={() => openEdit(s)} aria-label="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button className="icon-btn hover:text-rose-600" onClick={() => setToDelete(s)} aria-label="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
        title={editing ? 'Edit student' : 'Add student'}
        description={editing ? `Updating ${editing.name}` : 'Create a new student record'}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={saving}>{editing ? 'Save changes' : 'Add student'}</button>
          </>
        }
      >
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Maya Patel" />
          </Field>
          <Field label="Roll number">
            <Input value={form.rollNo} onChange={(e) => setField('rollNo', e.target.value)} placeholder="e.g. 3A-001" />
          </Field>
          <Field label="Class">
            <Select value={form.classId} onChange={(e) => setField('classId', e.target.value)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Gender">
            <Select value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
              <option>Female</option>
              <option>Male</option>
              <option>Other</option>
            </Select>
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={form.dob} onChange={(e) => setField('dob', e.target.value)} />
          </Field>
          <Field label="Guardian name">
            <Input value={form.guardianName} onChange={(e) => setField('guardianName', e.target.value)} />
          </Field>
          <Field label="Guardian phone">
            <Input value={form.guardianPhone} onChange={(e) => setField('guardianPhone', e.target.value)} placeholder="+1 555-…" />
          </Field>
          <Field label="Email" className="sm:col-span-2">
            <Input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => setField('address', e.target.value)} />
          </Field>
          <Field label="Admission date">
            <Input type="date" value={form.admissionDate} onChange={(e) => setField('admissionDate', e.target.value)} />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setField('status', e.target.value)}>
              <option>Active</option>
              <option>Inactive</option>
            </Select>
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove student?"
        message={`This will permanently remove ${toDelete?.name} from your records.`}
        confirmLabel="Remove"
      />
    </div>
  );
}
