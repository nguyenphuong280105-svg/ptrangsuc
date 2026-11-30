export type AuthRole = 'CUSTOMER';

export interface PersistedUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  birthYear?: number;
  element?: string;
  role: AuthRole;
  accessToken?: string;
  refreshToken?: string;
  password?: string;
}

const AUTH_STORAGE_KEY = 'pts_user';
const USERS_STORAGE_KEY = 'pts_users';

const DEMO_ACCOUNTS: Record<'customer', { email: string; password: string; user: PersistedUser }> = {
  customer: {
    email: 'customer@ptrangsuc.vn',
    password: 'customer123',
    user: {
      id: 'demo-customer-01',
      email: 'customer@ptrangsuc.vn',
      fullName: 'Nguyễn An Nhiên',
      role: 'CUSTOMER',
      element: 'MỘC',
    },
  },
};

function readJsonStorage<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonStorage<T>(key: string, value: T) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or unavailable storage.
  }
}

function normalizeUser(rawUser: any): PersistedUser {
  return {
    id: rawUser?.id || `usr-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    email: String(rawUser?.email || '').toLowerCase(),
    fullName: rawUser?.fullName || rawUser?.name || rawUser?.email?.split('@')[0] || 'Khách hàng',
    phone: rawUser?.phone || '',
    birthYear: rawUser?.birthYear,
    element: rawUser?.element || rawUser?.fengShuiElement || 'MỘC',
    role: 'CUSTOMER',
    accessToken: rawUser?.accessToken,
    refreshToken: rawUser?.refreshToken,
  };
}

function getStoredUsers(): Record<string, PersistedUser> {
  const users = readJsonStorage<Record<string, PersistedUser>>(USERS_STORAGE_KEY);
  return users || {};
}

function persistStoredUsers(users: Record<string, PersistedUser>) {
  writeJsonStorage(USERS_STORAGE_KEY, users);
}

export function readStoredUser(): PersistedUser | null {
  const saved = readJsonStorage<PersistedUser>(AUTH_STORAGE_KEY);
  return saved ? normalizeUser(saved) : null;
}

export function writeStoredUser(user: PersistedUser) {
  writeJsonStorage(AUTH_STORAGE_KEY, normalizeUser(user));
}

export function clearStoredUser() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

export function getDemoAccount(role: 'customer') {
  return DEMO_ACCOUNTS[role];
}

async function tryBackendAuth<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1').replace(/\/+$/, '');
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const message = json?.message || json?.error || json?.data?.message || 'Xác thực thất bại';
    throw new Error(message);
  }

  const data = json?.data ?? json;
  return data as T;
}

export async function loginWithPassword(email: string, password: string) {
  const requestEmail = email.trim().toLowerCase();
  const requestPassword = password.trim();

  if (!requestEmail || !requestPassword) {
    throw new Error('Vui lòng nhập đầy đủ email và mật khẩu');
  }

  const exactDemo = Object.values(DEMO_ACCOUNTS).find((account) => account.email === requestEmail);
  if (exactDemo && exactDemo.password === requestPassword) {
    const user = normalizeUser(exactDemo.user);
    writeStoredUser(user);
    return { user, accessToken: 'demo-access-token', refreshToken: 'demo-refresh-token' };
  }

  try {
    const payload = await tryBackendAuth<{ user?: any; accessToken?: string; refreshToken?: string; message?: string }>(
      '/auth/login',
      { email: requestEmail, password: requestPassword },
    );

    const user = normalizeUser(payload?.user || { email: requestEmail, ...payload });
    if (payload?.accessToken || payload?.refreshToken) {
      writeStoredUser({ ...user, accessToken: payload.accessToken, refreshToken: payload.refreshToken });
    }

    return {
      user,
      accessToken: payload?.accessToken,
      refreshToken: payload?.refreshToken,
    };
  } catch (error) {
    const storedUsers = getStoredUsers();
    const stored = storedUsers[requestEmail.toLowerCase()];

    if (stored && stored.password === requestPassword) {
      const user = normalizeUser({ ...stored, password: undefined });
      writeStoredUser(user);
      return { user, accessToken: 'local-access-token', refreshToken: 'local-refresh-token' };
    }

    throw new Error('Email hoặc mật khẩu không chính xác');
  }
}

export async function registerWithPassword(values: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  birthYear?: number;
}) {
  const fullName = values.fullName.trim();
  const email = values.email.trim().toLowerCase();
  const password = values.password.trim();

  if (!fullName || !email || !password) {
    throw new Error('Vui lòng điền đầy đủ thông tin bắt buộc');
  }

  const existingUsers = getStoredUsers();
  if (existingUsers[email]) {
    throw new Error('Email này đã được đăng ký trong hệ thống demo');
  }

  try {
    const payload = await tryBackendAuth<{ user?: any; message?: string }>(
      '/auth/register',
      {
        fullName,
        email,
        password,
        phone: values.phone,
        birthYear: values.birthYear,
      },
    );

    const user = normalizeUser(payload?.user || { email, fullName, role: 'CUSTOMER' });
    writeStoredUser(user);
    return { user, message: payload?.message || 'Đăng ký tài khoản thành công' };
  } catch (error) {
    const user = normalizeUser({
      id: `usr-${Date.now()}`,
      email,
      fullName,
      phone: values.phone,
      birthYear: values.birthYear,
      role: 'CUSTOMER',
      element: 'MỘC',
      password,
    });

    const users = getStoredUsers();
    users[email] = { ...user, password };
    persistStoredUsers(users);
    writeStoredUser(user);

    return {
      user,
      message: 'Đăng ký tài khoản thành công (demo local)',
    };
  }
}

export async function quickLogin(role: 'customer') {
  const account = DEMO_ACCOUNTS[role];
  return loginWithPassword(account.email, account.password);
}
