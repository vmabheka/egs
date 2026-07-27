import { db } from './db.js';
import { RESOURCES, SUBJECTS, EXAM_TYPES, TERMS } from './constants.js';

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

const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const scoreToGrade = (ratio) => {
  if (ratio >= 0.9) return 'A';
  if (ratio >= 0.8) return 'B';
  if (ratio >= 0.7) return 'C';
  if (ratio >= 0.6) return 'D';
  return 'F';
};

/**
 * Builds a realistic demo dataset straight into the local IndexedDB so the
 * app feels alive on first launch, with no server required.
 */
export async function seedLocalData() {
  // Wipe existing local data first.
  for (const r of RESOURCES) await db.table(r).clear();
  await db.syncQueue.clear();

  const ts = Date.now();

  // ---- Teachers ----
  const teachers = [];
  for (let i = 0; i < 12; i++) {
    teachers.push({
      id: uid(),
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      email: `teacher${i + 1}@school.edu`,
      phone: `+1 555-01${randInt(10, 99)}-${randInt(1000, 9999)}`,
      subject: SUBJECTS[i % SUBJECTS.length],
      gender: pick(['Female', 'Male']),
      hireDate: `20${randInt(16, 23)}-0${randInt(1, 9)}-1${randInt(0, 9)}`,
      salary: randInt(42000, 78000),
      status: Math.random() > 0.08 ? 'Active' : 'On Leave',
      createdAt: ts - randInt(0, 9_000_000),
      updatedAt: ts,
    });
  }
  await db.teachers.bulkPut(teachers);

  // ---- Classes ----
  const grades = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'];
  const sections = ['A', 'B'];
  const classes = [];
  let classTeacherIdx = 0;
  for (const grade of grades) {
    for (const section of sections) {
      const teacher = teachers[classTeacherIdx % teachers.length];
      classes.push({
        id: uid(),
        name: `${grade}-${section}`,
        grade,
        section,
        teacherId: teacher.id,
        teacherName: teacher.name,
        room: `Room ${randInt(101, 220)}`,
        capacity: 30,
        createdAt: ts,
        updatedAt: ts,
      });
      classTeacherIdx++;
    }
  }
  await db.classes.bulkPut(classes);

  // ---- Students ----
  const students = [];
  for (let i = 0; i < 132; i++) {
    const cls = pick(classes);
    const gender = pick(['Female', 'Male']);
    const first = pick(FIRST_NAMES);
    const last = pick(LAST_NAMES);
    students.push({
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
      createdAt: ts - randInt(0, 20_000_000),
      updatedAt: ts,
    });
  }
  await db.students.bulkPut(students);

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
  const attendance = [];
  for (const student of students) {
    for (const d of dates) {
      const r = Math.random();
      const status = r > 0.92 ? 'Absent' : r > 0.88 ? 'Late' : 'Present';
      attendance.push({
        id: uid(),
        studentId: student.id,
        studentName: student.name,
        classId: student.classId,
        className: student.className,
        date: d.toISOString().slice(0, 10),
        status,
        note: status === 'Absent' && Math.random() > 0.5 ? 'Excused' : '',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }
  await db.attendance.bulkPut(attendance);

  // ---- Grades ----
  const gradesRows = [];
  for (const student of students) {
    const chosen = [...SUBJECTS].sort(() => Math.random() - 0.5).slice(0, randInt(3, 5));
    for (const subject of chosen) {
      for (const exam of EXAM_TYPES) {
        const max = exam === 'Quiz' ? 20 : exam === 'Midterm' ? 50 : 100;
        const score = randInt(Math.floor(max * 0.4), max);
        gradesRows.push({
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
          createdAt: ts,
          updatedAt: ts,
        });
      }
    }
  }
  await db.grades.bulkPut(gradesRows);

  // ---- Fees ----
  const fees = students.map((student) => {
    const amount = pick([1200, 1450, 1600, 1850, 2100]);
    const r = Math.random();
    const status = r > 0.25 ? 'Paid' : r > 0.08 ? 'Pending' : 'Overdue';
    return {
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
      createdAt: ts,
      updatedAt: ts,
    };
  });
  await db.fees.bulkPut(fees);

  await db.meta.put({ key: 'seededAt', value: ts });

  return {
    teachers: teachers.length,
    classes: classes.length,
    students: students.length,
    attendance: attendance.length,
    grades: gradesRows.length,
    fees: fees.length,
  };
}

/** True if the local DB already has seed data. */
export async function isSeeded() {
  const count = await db.students.count();
  return count > 0;
}
