import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Wallet, Plus, Pencil, Trash2, CheckCircle2, DollarSign, AlertCircle, Clock } from 'lucide-react';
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
import { FEE_METHODS, TERMS } from '../lib/constants.js';

const PAGE_SIZE = 10;
const STATUS_TONE = { Paid: 'green', Pending: 'amber', Overdue: 'red' };

const empty = (students) => ({
  studentId: students[0]?.id || '',
  term: TERMS[0],
  amount: '',
  paid: '',
  method: FEE_METHODS[0],
  dueDate: '',
  status: 'Pending',
});

export default function Fees() {
  const { success, error } = useToast();
  const fees = useLiveQuery(() => db.fees.toArray(), []);
  const students = useLiveQuery(() => db.students.toArray(), []) || [];

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => empty(students));
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const studentMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);

  const filtered = useMemo(() => {
    if (!fees) return [];
    const q = query.toLowerCase().trim();
    return fees
      .filter((f) => (statusFilter === 'all' ? true : f.status === statusFilter))
      .filter((f) => {
        if (!q) return true;
        const s = studentMap[f.studentId];
        return [f.studentName, s?.rollNo, f.term].filter(Boolean).some((v) => v.toLowerCase().includes(q));
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [fees, query, statusFilter, studentMap]);

  const totals = useMemo(() => {
    const collected = (fees || []).reduce((sum, f) => sum + (f.paid || 0), 0);
    const outstanding = (fees || []).filter((f) => f.status !== 'Paid').reduce((sum, f) => sum + ((f.amount || 0) - (f.paid || 0)), 0);
    const overdue = (fees || []).filter((f) => f.status === 'Overdue').reduce((sum, f) => sum + ((f.amount || 0) - (f.paid || 0)), 0);
    return { collected, outstanding, overdue };
  }, [fees]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const loading = fees === undefined;

  const openNew = () => { setEditing(null); setForm(empty(students)); setModalOpen(true); };
  const openEdit = (f) => { setEditing(f); setForm({ ...empty(students), ...f }); setModalOpen(true); };
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const markPaid = async (f) => {
    try {
      await updateRecord('fees', f.id, { status: 'Paid', paid: f.amount, method: f.method || 'Online' });
      success(`${f.studentName} marked as paid`);
    } catch { error('Could not update'); }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.studentId) return error('Select a student');
    const amount = Number(form.amount) || 0;
    const paid = Number(form.paid) || 0;
    const status = paid >= amount && amount > 0 ? 'Paid' : paid > 0 ? 'Pending' : form.status;
    const s = students.find((x) => x.id === form.studentId);
    const payload = { ...form, studentName: s?.name || '', className: s?.className || '', amount, paid, status };
    setSaving(true);
    try {
      if (editing) { await updateRecord('fees', editing.id, payload); success('Fee updated'); }
      else { await createRecord('fees', payload); success('Fee added'); }
      setModalOpen(false);
    } catch { error('Could not save fee'); } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    try { await deleteRecord('fees', toDelete.id); success('Fee removed'); }
    catch { error('Could not delete'); } finally { setToDelete(null); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Fees"
        subtitle="Track tuition collection and outstanding balances"
        icon={Wallet}
        actions={<button className="btn-primary btn-sm" onClick={openNew}><Plus className="h-4 w-4" /> Add fee</button>}
      />

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard label="Collected" value={fmtCurrency(totals.collected)} icon={CheckCircle2} tone="text-emerald-600 dark:text-emerald-400" bg="bg-emerald-50 dark:bg-emerald-500/10" />
        <SummaryCard label="Outstanding" value={fmtCurrency(totals.outstanding)} icon={Clock} tone="text-amber-600 dark:text-amber-400" bg="bg-amber-50 dark:bg-amber-500/10" />
        <SummaryCard label="Overdue" value={fmtCurrency(totals.overdue)} icon={AlertCircle} tone="text-rose-600 dark:text-rose-400" bg="bg-rose-50 dark:bg-rose-500/10" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by student…" className="flex-1" />
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="sm:w-44">
            <option value="all">All statuses</option>
            <option>Paid</option>
            <option>Pending</option>
            <option>Overdue</option>
          </Select>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : paged.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={fees.length === 0 ? 'No fees yet' : 'No matches'}
            description={fees.length === 0 ? 'Add fee records to track payments.' : 'Adjust your search or filter.'}
            action={fees.length === 0 ? <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Add fee</button> : <button className="btn-secondary" onClick={() => { setQuery(''); setStatusFilter('all'); }}>Clear filters</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="hidden px-5 py-3 font-semibold sm:table-cell">Term</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="hidden px-5 py-3 font-semibold lg:table-cell">Due</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paged.map((f) => (
                    <tr key={f.id} className="group transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={f.studentName} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{f.studentName}</p>
                            <p className="truncate text-xs text-slate-400">{f.className}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-5 py-3 text-slate-500 dark:text-slate-400 sm:table-cell">{f.term}</td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{fmtCurrency(f.amount)}</p>
                        {f.paid > 0 && f.paid < f.amount && (
                          <p className="text-xs text-emerald-600">Paid {fmtCurrency(f.paid)}</p>
                        )}
                      </td>
                      <td className="hidden px-5 py-3 text-slate-500 dark:text-slate-400 lg:table-cell">{fmtDate(f.dueDate)}</td>
                      <td className="px-5 py-3"><Badge tone={STATUS_TONE[f.status]}>{f.status}</Badge></td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1 opacity-70 transition group-hover:opacity-100">
                          {f.status !== 'Paid' && (
                            <button className="icon-btn hover:text-emerald-600" title="Mark paid" onClick={() => markPaid(f)}>
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          <button className="icon-btn" onClick={() => openEdit(f)}><Pencil className="h-4 w-4" /></button>
                          <button className="icon-btn hover:text-rose-600" onClick={() => setToDelete(f)}><Trash2 className="h-4 w-4" /></button>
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
        title={editing ? 'Edit fee' : 'Add fee'}
        size="md"
        footer={<>
          <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{editing ? 'Save changes' : 'Add fee'}</button>
        </>}
      >
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Student" required className="sm:col-span-2">
            <Select value={form.studentId} onChange={(e) => setField('studentId', e.target.value)}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.className}</option>)}
            </Select>
          </Field>
          <Field label="Term"><Select value={form.term} onChange={(e) => setField('term', e.target.value)}>{TERMS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Due date"><Input type="date" value={form.dueDate} onChange={(e) => setField('dueDate', e.target.value)} /></Field>
          <Field label="Amount (USD)"><Input type="number" value={form.amount} onChange={(e) => setField('amount', e.target.value)} /></Field>
          <Field label="Amount paid (USD)"><Input type="number" value={form.paid} onChange={(e) => setField('paid', e.target.value)} /></Field>
          <Field label="Payment method"><Select value={form.method} onChange={(e) => setField('method', e.target.value)}>{FEE_METHODS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
          <Field label="Status"><Select value={form.status} onChange={(e) => setField('status', e.target.value)}><option>Pending</option><option>Paid</option><option>Overdue</option></Select></Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove fee record?"
        message={`This will remove the fee record for ${toDelete?.studentName}.`}
        confirmLabel="Remove"
      />
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, tone, bg }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${bg}`}><Icon className={`h-6 w-6 ${tone}`} /></div>
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className={`text-xl font-bold ${tone}`}>{value}</p>
      </div>
    </Card>
  );
}
