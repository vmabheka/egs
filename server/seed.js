/**
 * Seeds the server store with a realistic demo dataset so the online admin
 * dashboard feels alive before any client has synced.
 */
import { randomUUID } from 'crypto';
import { getStore, flushSave } from './db.js';
import { upsertDoc } from './repo.js';
import { RESOURCES } from './db.js';

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Liam', 'Olivia', 'Noah', 'Emma', 'Ethan', 'Sophia', 'Lucas', 'Ava',
  'Zoe', 'Kai', 'Nora', 'Leo', 'Isla', 'Ali', 'Priya', 'Diego', 'Hana', 'Omar',
  'Tariq', 'Lena', 'Ravi', 'Grace', 'Yuki', 'Finn', 'Aisha', 'Mateo', 'Chloe', 'Rohan',
  'Selina', 'Bilal', 'Tara', 'Jonah', 'Mira', 'Caleb', 'Anya', 'Tomas', 'Nadia', 'Ivy',
];
const LAST_NAMES = [
  'Patel', 'Garcia', 'Kim', 'Nguyen', 'Smith', 'Khan', 'Mensah', 'Rossi', 'Cohen', 'Singh',
  'Costa', 'Adams', 'Hassan', 'Brown', 'Lee', 'Okafor', 'Murphy', 'Diaz', 'Bauer', 'Kapoor',
  'Silva', 'Wang', 'Petrov', 'El-Amin', 'Johnson', 'Ferreira', 'Tanaka', 'Novak', 'Mwangi', 'Reyes',
];

const SUBJECTS = ['Mathematics', 'English', 'Science', 'History', 'Geography', 'Art', 'Physical Education', 'Computer Science', 'Music'];
const EXAM_TYPES = ['Quiz', 'Midterm', 'Final'];
const TERMS = ['Term 1', 'Term 2', 'Term 3'];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const uid = () => randomUUID();

function scoreToGrade(ratio) {
  if (ratio >= 0.9) return 'A';
  if (ratio >= 0.8) return 'B';
  if (ratio >= 0.7) return 'C';
  if (ratio >= 0.6) return 'D';
  return 'F';
}

export function buildSeed() {
  const store = getStore();

  // Wipe resource data (keep users intact on re-runs).
  for (const r of RESOURCES) store[r] = [];

  // ---- Teachers ----
  const teachers = [];
  for (let i = 0; i < 12; i++) {
    const t = {
      id: uid(),
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      email: `teacher${i + 1}@school.edu`,
      phone: `+1 555-01${randInt(10, 99)}-${randInt(1000, 9999)}`,
      subject: SUBJECTS[i % SUBJECTS.length],
      gender: pick(['Female', 'Male']),
      hireDate: `20${randInt(16, 23)}-0${randInt(1, 9)}-1${randInt(0, 9)}`,
      salary: randInt(42000, 78000),
      status: Math.random() > 0.08 ? 'Active' : 'On Leave',
      createdAt: Date.now() - randInt(0, 9_000_000),
      updatedAt: Date.now(),
    };
    teachers.push(t);
    upsertDoc('teachers', t);
  }

  // ---- Classes ----
  const grades = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'];
  const sections = ['A', 'B'];
  const classes = [];
  let classTeacherIdx = 0;
  for (const grade of grades) {
    for (const section of sections) {
      const teacher = teachers[classTeacherIdx % teachers.length];
      const c = {
        id: uid(),
        name: `${grade}-${section}`,
        grade,
        section,
        teacherId: teacher.id,
        teacherName: teacher.name,
        room: `Room ${randInt(101, 220)}`,
        capacity: 30,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      classes.push(c);
      upsertDoc('classes', c);
      classTeacherIdx++;
    }
  }

  // ---- Students ----
  const students = [];
  const totalStudents = 132;
  for (let i = 0; i < totalStudents; i++) {
    const cls = pick(classes);
    const gender = pick(['Female', 'Male']);
    const first = pick(FIRST_NAMES);
    const last = pick(LAST_NAMES);
    const s = {
      id: uid(),
      name: `${first} ${last}`,
      firstName: first,
      lastName: last,
      rollNo: `${cls.grade.replace('Grade ', '')}${cls.section}-${String(i + 1).padStart(3, '0')}`,
      classId: cls.id,
      className: cls.name,
      grade: cls.grade,
      gender,
      dob: `20${randInt(12, 19)}-0${randInt(1, 9)}-1${randInt(0, 9)}`,
      guardianName: `${pick(FIRST_NAMES)} ${last}`,
      guardianPhone: `+1 555-02${randInt(10, 99)}-${randInt(1000, 9999)}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@students.school.edu`,
      address: `${randInt(10, 999)} ${pick(['Maple', 'Oak', 'Pine', 'Cedar', 'Birch', 'Elm'])} ${pick(['St', 'Ave', 'Rd', 'Dr'])}`,
      admissionDate: `20${randInt(19, 24)}-0${randInt(1, 9)}-1${randInt(0, 9)}`,
      status: Math.random() > 0.05 ? 'Active' : 'Inactive',
      gpa: Number((randInt(60, 99) / 10).toFixed(1)),
      createdAt: Date.now() - randInt(0, 20_000_000),
      updatedAt: Date.now(),
    };
    students.push(s);
    upsertDoc('students', s);
  }

  // ---- Attendance (last 30 weekdays) ----
  const today = new Date();
  const dates = [];
  const cursor = new Date(today);
  let dayCount = 0;
  while (dayCount < 30) {
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) {
      dates.push(new Date(cursor));
      dayCount++;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  for (const student of students) {
    for (const d of dates) {
      const r = Math.random();
      const status = r > 0.92 ? 'Absent' : r > 0.88 ? 'Late' : 'Present';
      upsertDoc('attendance', {
        id: uid(),
        studentId: student.id,
        studentName: student.name,
        classId: student.classId,
        className: student.className,
        date: d.toISOString().slice(0, 10),
        status,
        note: status === 'Absent' && Math.random() > 0.5 ? 'Excused' : '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  }

  // ---- Grades ----
  for (const student of students) {
    const chosen = [...SUBJECTS].sort(() => Math.random() - 0.5).slice(0, randInt(3, 5));
    for (const subject of chosen) {
      for (const exam of EXAM_TYPES) {
        const max = exam === 'Quiz' ? 20 : exam === 'Midterm' ? 50 : 100;
        const score = randInt(Math.floor(max * 0.4), max);
        upsertDoc('grades', {
          id: uid(),
          studentId: student.id,
          studentName: student.name,
          classId: student.classId,
          className: student.className,
          subject,
          examType: exam,
          term: pick(TERMS),
          score,
          maxScore: max,
          grade: scoreToGrade(score / max),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }
  }

  // ---- Fees ----
  for (const student of students) {
    const amount = pick([1200, 1450, 1600, 1850, 2100]);
    const r = Math.random();
    const status = r > 0.25 ? 'Paid' : r > 0.08 ? 'Pending' : 'Overdue';
    upsertDoc('fees', {
      id: uid(),
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      term: pick(TERMS),
      amount,
      paid: status === 'Paid' ? amount : status === 'Overdue' ? 0 : randInt(0, amount - 1),
      method: status === 'Paid' ? pick(['Cash', 'Card', 'Bank Transfer', 'Online']) : '',
      dueDate: `2026-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`,
      status,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  flushSave();

  return {
    teachers: teachers.length,
    classes: classes.length,
    students: students.length,
    attendance: students.length * dates.length,
    grades: students.length * 3,
    fees: students.length,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const summary = buildSeed();
  console.log('✅ Server store seeded:');
  console.table(summary);
}
