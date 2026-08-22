export type Plan = "free" | "paid";

export type Account = {
  username: string;
  salt: string;
  passwordHash: string;
  plan: Plan;
};

export type AuthStore = {
  accounts: Account[];
};

export const AUTH_KEY = "weeklock-auth-v1";
export const SESSION_KEY = "weeklock-session-v1";

export function storageKeyFor(username: string): string {
  return `weeklock-v1:${username.trim().toLowerCase()}`;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

function readStore(): AuthStore {
  if (typeof localStorage === "undefined") return { accounts: [] };
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return { accounts: [] };
    const parsed = JSON.parse(raw) as AuthStore;
    return { accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [] };
  } catch {
    return { accounts: [] };
  }
}

function writeStore(store: AuthStore): void {
  localStorage.setItem(AUTH_KEY, JSON.stringify(store));
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function currentUsername(): string | null {
  if (typeof localStorage === "undefined") return null;
  const value = localStorage.getItem(SESSION_KEY);
  return value && value.trim() ? normalizeUsername(value) : null;
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function signUp(
  username: string,
  password: string,
  _plan: Plan = "free",
): Promise<{ ok: true; username: string } | { ok: false; error: string }> {
  const name = normalizeUsername(username);
  if (!/^[a-z0-9._-]{2,32}$/.test(name)) {
    return { ok: false, error: "Use 2–32 letters, numbers, dots, or dashes." };
  }
  if (password.length < 4) {
    return { ok: false, error: "Password must be at least 4 characters." };
  }
  const store = readStore();
  if (store.accounts.some((a) => a.username === name)) {
    return { ok: false, error: "That username is taken on this browser." };
  }
  const salt = crypto.randomUUID();
  const passwordHash = await hashPassword(password, salt);
  store.accounts.push({
    username: name,
    salt,
    passwordHash,
    plan: "free",
  });
  writeStore(store);
  localStorage.setItem(SESSION_KEY, name);
  return { ok: true, username: name };
}

export async function signIn(
  username: string,
  password: string,
): Promise<{ ok: true; username: string } | { ok: false; error: string }> {
  const name = normalizeUsername(username);
  const store = readStore();
  const account = store.accounts.find((a) => a.username === name);
  if (!account) {
    return { ok: false, error: "No account with that name on this browser." };
  }
  const passwordHash = await hashPassword(password, account.salt);
  if (passwordHash !== account.passwordHash) {
    return { ok: false, error: "Wrong password." };
  }
  localStorage.setItem(SESSION_KEY, name);
  return { ok: true, username: name };
}
