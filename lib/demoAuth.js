const ACCOUNTS_KEY = 'collab_accounts';
const CURRENT_USER_KEY = 'collab_user';

const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];

function safeParse(value, fallback) {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function readAccounts() {
  if (typeof window === 'undefined') return [];

  const accounts = safeParse(localStorage.getItem(ACCOUNTS_KEY), []);
  return Array.isArray(accounts) ? accounts : [];
}

function writeAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function setCurrentUser(user) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function buildUserRecord({ name, email, color }) {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalizeEmail(email),
    color,
  };
}

export function getCurrentDemoUser() {
  if (typeof window === 'undefined') return null;

  return safeParse(localStorage.getItem(CURRENT_USER_KEY), null);
}

export function signUpDemo({ name, email, password }) {
  if (typeof window === 'undefined') {
    throw new Error('Demo auth is only available in the browser.');
  }

  const trimmedName = name.trim();
  const trimmedEmail = normalizeEmail(email);
  const trimmedPassword = password.trim();

  if (!trimmedName) throw new Error('Enter your name to continue.');
  if (!trimmedEmail) throw new Error('Enter a valid email address.');
  if (trimmedPassword.length < 6) throw new Error('Use at least 6 characters for your password.');

  const accounts = readAccounts();

  if (accounts.some((account) => account.email === trimmedEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const user = buildUserRecord({
    name: trimmedName,
    email: trimmedEmail,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  });

  writeAccounts([
    ...accounts,
    {
      ...user,
      password: trimmedPassword,
    },
  ]);
  setCurrentUser(user);

  return user;
}

export function signInDemo({ email, password }) {
  if (typeof window === 'undefined') {
    throw new Error('Demo auth is only available in the browser.');
  }

  const trimmedEmail = normalizeEmail(email);
  const trimmedPassword = password.trim();

  if (!trimmedEmail) throw new Error('Enter your email address.');
  if (!trimmedPassword) throw new Error('Enter your password.');

  const account = readAccounts().find((entry) => entry.email === trimmedEmail);

  if (!account) {
    throw new Error('No account found for that email.');
  }

  if (account.password !== trimmedPassword) {
    throw new Error('Password does not match this account.');
  }

  const user = {
    id: account.id,
    name: account.name,
    email: account.email,
    color: account.color,
  };

  setCurrentUser(user);

  return user;
}