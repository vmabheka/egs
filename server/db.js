import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

export const STORE_PATH = path.join(dataDir, 'store.json');

export const RESOURCES = [
  'students',
  'teachers',
  'classes',
  'attendance',
  'grades',
  'fees',
];

function defaultStore() {
  return {
    users: [],
    syncState: {},
    ...Object.fromEntries(RESOURCES.map((r) => [r, []])),
  };
}

let store;
try {
  if (fs.existsSync(STORE_PATH)) {
    store = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    for (const r of RESOURCES) if (!Array.isArray(store[r])) store[r] = [];
    if (!Array.isArray(store.users)) store.users = [];
    if (!store.syncState) store.syncState = {};
  } else {
    store = defaultStore();
  }
} catch (e) {
  console.warn('Failed to read store.json, starting fresh:', e.message);
  store = defaultStore();
}

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 120);
}
export function flushSave() {
  clearTimeout(saveTimer);
  const tmp = STORE_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store));
  fs.renameSync(tmp, STORE_PATH);
}

export function getStore() {
  return store;
}

/* --------------------------- User helpers --------------------------- */
export function findUserByEmail(email) {
  return store.users.find((u) => u.email === String(email).toLowerCase());
}
export function findUserById(id) {
  return store.users.find((u) => u.id === id);
}
export function insertUser(user) {
  store.users.push(user);
  scheduleSave();
  return user;
}

export { scheduleSave as save };
export default store;
