import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);

/**
 * Local-first authentication.
 *
 * The offline desktop app verifies credentials against a locally stored
 * account so it can be unlocked with no network at all. The account can be
 * changed (name / password) from Settings. The secret key used for syncing
 * to the WordPress dashboard is configured separately.
 */
const DEFAULT_CREDENTIAL = {
  email: 'admin@school.edu',
  password: 'admin123',
  name: 'Amelia Hart',
  role: 'admin',
};

const CRED_KEY = 'egs_credential';
const SESSION_KEY = 'egs_session';

function readJSON(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readJSON(SESSION_KEY, null));

  const login = useCallback(async ({ email, password }) => {
    const cred = readJSON(CRED_KEY, DEFAULT_CREDENTIAL);
    if (
      String(email).toLowerCase() === String(cred.email).toLowerCase() &&
      password === cred.password
    ) {
      const u = { name: cred.name, email: cred.email, role: cred.role || 'admin' };
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
      setUser(u);
      return u;
    }
    const err = new Error('Invalid email or password');
    err.badCredentials = true;
    throw err;
  }, []);

  const loginDemo = useCallback(() => login(DEFAULT_CREDENTIAL), [login]);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  const updateCredential = useCallback(({ name, email, password }) => {
    const current = readJSON(CRED_KEY, DEFAULT_CREDENTIAL);
    const next = {
      ...current,
      name: name ?? current.name,
      email: email ?? current.email,
      password: password ?? current.password,
    };
    localStorage.setItem(CRED_KEY, JSON.stringify(next));
    const session = readJSON(SESSION_KEY, null);
    if (session) {
      const updated = { ...session, name: next.name, email: next.email };
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      setUser(updated);
    }
    return next;
  }, []);

  const getCurrentCredential = useCallback(
    () => readJSON(CRED_KEY, DEFAULT_CREDENTIAL),
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: false,
        login,
        loginDemo,
        logout,
        updateCredential,
        getCurrentCredential,
        demo: { email: DEFAULT_CREDENTIAL.email, password: DEFAULT_CREDENTIAL.password },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
