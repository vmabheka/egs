import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ClipboardList, Plus, Pencil, Trash2, Filter, TrendingUp } from 'lucide-react';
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
import { SUBJECTS, EXAM_TYPES, TERMS } from '../lib/constants.js';

const PAGE_SIZE = 10;
const GRADE_TONE = { A: 'green', B: 'blue', C: 'brand', D: 'amber', F: 'red' };

const empty = (students, classes) => ({
  studentId: students[0]?.id || '',
  classId: students[0]?.classId || classes[0]?.id || '',
  subject: SUBJECTS[0],
  examType: EXAM_TYPES[0],
  term: TERMS[0],
  score: '',
  maxScore: 100,
});

const gradeFromScore = (score, max) => {
  const r = score / max;
  if (r >= 0.9) return 'A';
  if (r >= 0.8) return 'B';
  if (r >= 0.7) return 'C';
  if (r >= 0.6) return 'D';
  return 'F';
};

export default function Grades() {
  const { success, error } = useToast();
  const grades = useLiveQuery(() => db.grades.toArray(), []);
  const students = useLiveQuery(() => db.students.toArray(), []) || [];
  const classes = useLiveQuery(() => db.classes.toArray(), []) || [];

  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => empty(students, classes));
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const studentMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);

  const filtered = useMemo(() => {
    if (!grades) return [];
    const q = query.toLowerCase().trim();
    return grades
      .filter((g) => (subjectFilter === 'all' ? true : g.subject === subjectFilter))
      .filter((g) => (examFilter === 'all' ? true : g.examType === examFilter))
      .filter((g) => {
        if (!q) return true;
        const s = studentMap[g.studentId];
        return [g.studentName, g.subject, s?.rollNo].filter(Boolean).some((v) => v.toLowerCase().includes(q));
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [grades, query, subjectFilter, examFilter, studentMap]);

  const avg = useMemo(() => {
    if (!filtered.length) return null;
    const total = filtered.reduce((sum, g) => sum + g.score / (g.maxScore || 1), 0);
    return (total / filtered.length) * 100;
  }, [filtered]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const loading = grades === undefined;

  const openNew = () => { setEditing(null); setForm(empty(students, classes)); setModalOpen(true); };
  const openEdit = (g) => { setEditing(g); setForm({ ...empty(students, classes), ...g }); setModalOpen(true); };
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onStudentChange = (id) => {
    const s = students.find((x) => x.id === id);
    setForm((f) => ({ ...f, studentId: id, classId: s?.classId || f.classId, className: s?.className || f.className }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.studentId) return error('Select a student');
    const score = Number(form.score);
    const max = Number(form.maxScore) || 100;
    if (Number.isNaN(score)) return error('Enter a valid score');
    const s = students.find((x) => x.id === form.studentId);
    const payload = {
      ...form,
      studentName: s?.name || '',
      classId: s?.classId || form.classId,
      className: s?.className || '',
      score,
      maxScore: max,
      grade: gradeFromScore(score, max),
    };
    setSaving(true);
    try {
      if (editing) { await updateRecord('grades', editing.id, payload); success('Grade updated'); }
      else { await createRecord('grades', payload); success('Grade added'); }
      setModalOpen(false);
    } catch { error('Could not save grade'); } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    try { await deleteRecord('grades', toDelete.id); success('Grade removed'); }
    catch { error('Could not delete'); } finally { setToDelete(null); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Grades"
        subtitle={avg != null ? `${filtered.length} records · ${avg.toFixed(1)}% average` : `${filtered.length} records`}
        icon={ClipboardList}
        actions={<button className="btn-primary btn-sm" onClick={openNew}><Plus className="h-4 w-4" /> Record grade</button>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by student or subject…" className="flex-1" />
          <div className="flex gap-2">
            <Select value={subjectFilter} onChange={(e) => { setSubjectFilter(e.target.value); setPage(1); }} className="w-40">
              <option value="all">All subjects</option>
              {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select value={examFilter} onChange={(e) => { setExamFilter(e.target.value); setPage(1); }} className="w-36">
              <option value="all">All exams</option>
              {EXAM_TYPES.map((s) => <option key={s}>{s}</option>)}
            </Select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : paged.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={grades.length === 0 ? 'No grades yet' : 'No matches'}
            description={grades.length === 0 ? 'Start recording exam results for your students.' : 'Adjust your search or filters.'}
            action={grades.length === 0 ? <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Record grade</button> : <button className="btn-secondary" onClick={() => { setQuery(''); setSubjectFilter('all'); setExamFilter('all'); }}>Clear filters</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="hidden px-5 py-3 font-semibold md:table-cell">Subject</th>
                    <th className="hidden px-5 py-3 font-semibold sm:table-cell">Exam</th>
                    <th className="px-5 py-3 font-semibold">Score</th>
                    <th className="px-5 py-3 font-semibold">Grade</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paged.map((g) => {
                    const s = studentMap[g.studentId];
                    return (
                      <tr key={g.id} className="group transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={g.studentName} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{g.studentName}</p>
                              <p className="truncate text-xs text-slate-400">{s?.rollNo} · {g.className}</p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-5 py-3 text-slate-600 dark:text-slate-300 md:table-cell">{g.subject}</td>
                        <td className="hidden px-5 py-3 sm:table-cell">
                          <span className="text-slate-500 dark:text-slate-400">{g.examType}</span>
                          <span className="ml-2 text-xs text-slate-400">{g.term}</span>
                        </td>
                        <td className="px-5 py-3">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{g.score}</span>
                          <span className="text-slate-400"> / {g.maxScore}</span>
                        </td>
                        <td className="px-5 py-3"><Badge tone={GRADE_TONE[g.grade]}>{g.grade}</Badge></td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1 opacity-60 transition group-hover:opacity-100">
                            <button className="icon-btn" onClick={() => openEdit(g)}><Pencil className="h-4 w-4" /></button>
                            <button className="icon-btn hover:text-rose-600" onClick={() => setToDelete(g)}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
        title={editing ? 'Edit grade' : 'Record grade'}
        size="md"
        footer={<>
          <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{editing ? 'Save changes' : 'Record grade'}</button>
        </>}
      >
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Student" required className="sm:col-span-2">
            <Select value={form.studentId} onChange={(e) => onStudentChange(e.target.value)}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.className}</option>)}
            </Select>
          </Field>
          <Field label="Subject"><Select value={form.subject} onChange={(e) => setField('subject', e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Exam type"><Select value={form.examType} onChange={(e) => setField('examType', e.target.value)}>{EXAM_TYPES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Term"><Select value={form.term} onChange={(e) => setField('term', e.target.value)}>{TERMS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Score"><Input type="number" value={form.score} onChange={(e) => setField('score', e.target.value)} /></Field>
            <Field label="Max"><Input type="number" value={form.maxScore} onChange={(e) => setField('maxScore', e.target.value)} /></Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove grade?"
        message={`This will remove ${toDelete?.studentName}'s ${toDelete?.subject} ${toDelete?.examType} grade.`}
        confirmLabel="Remove"
      />
    </div>
  );
}
