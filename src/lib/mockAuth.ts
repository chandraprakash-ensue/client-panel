import { authServiceConfigured } from "./authApiConfig";

export type UserRole = "super_admin" | "tenant_admin";
export type AccountStatus = "pending" | "active" | "suspended";

export type MockUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  tenantId: string | null;
  tenantName: string | null;
  status: AccountStatus;
  useCase: string;
};

export type SessionUser = Omit<MockUser, "password"> & {
  emailVerified?: boolean;
  phoneVerified?: boolean;
  tenantStatus?: string;
  reviewStatus?: string;
};

export type SignupInput = {
  tenantName: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  useCase: string;
};

const USERS_KEY = "calling-platform-users";
const SESSION_KEY = "calling-platform-session";

const SEED_USERS: MockUser[] = [
  {
    id: "user-super-admin",
    name: "Platform Admin",
    email: "admin@platform.ai",
    phone: "+919800000001",
    password: "Admin@1234",
    role: "super_admin",
    tenantId: null,
    tenantName: null,
    status: "active",
    useCase: "Platform operations",
  },
  {
    id: "user-demo-admin",
    name: "Priya Shah",
    email: "demo@example.com",
    phone: "+919876543210",
    password: "Demo@1234",
    role: "tenant_admin",
    tenantId: "tenant-harbor",
    tenantName: "Harbor Kitchen",
    status: "active",
    useCase: "Food ordering and order confirmation calls",
  },
  {
    id: "user-pending-admin",
    name: "Rahul Mehta",
    email: "pending@nova.com",
    phone: "+919811122233",
    password: "Pending@1234",
    role: "tenant_admin",
    tenantId: "tenant-nova",
    tenantName: "Nova Clinics",
    status: "pending",
    useCase: "Appointment confirmation",
  },
  {
    id: "user-suspended-admin",
    name: "Ananya Rao",
    email: "paused@orbit.com",
    phone: "+919700011122",
    password: "Paused@1234",
    role: "tenant_admin",
    tenantId: "tenant-orbit",
    tenantName: "Orbit Retail",
    status: "suspended",
    useCase: "Payment reminders",
  },
];

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toSession(user: MockUser): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    tenantId: user.tenantId,
    tenantName: user.tenantName,
    status: user.status,
    useCase: user.useCase,
  };
}

function readUsers(): MockUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
      return [...SEED_USERS];
    }
    const parsed = JSON.parse(raw) as MockUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
      return [...SEED_USERS];
    }
    return parsed;
  } catch {
    localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    return [...SEED_USERS];
  }
}

function writeUsers(users: MockUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getStoredSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as SessionUser;

    // Real auth API: session + token are written on login; no mock user registry.
    if (authServiceConfigured()) {
      return session;
    }

    const current = readUsers().find((u) => u.id === session.id);
    return current ? toSession(current) : null;
  } catch {
    return null;
  }
}

export function saveSession(user: SessionUser | null) {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function loginWithPassword(email: string, password: string): SessionUser {
  const user = readUsers().find((u) => u.email === normalizeEmail(email));
  if (!user || user.password !== password) {
    throw new Error("Email or password is incorrect.");
  }
  if (user.status === "suspended") {
    throw new Error("This account has been deactivated. Contact the platform admin.");
  }
  const session = toSession(user);
  saveSession(session);
  return session;
}

export function signupTenant(input: SignupInput): SessionUser {
  const email = normalizeEmail(input.email);
  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error("An account with this email already exists.");
  }

  const id = `user-${crypto.randomUUID()}`;
  const tenantId = `tenant-${crypto.randomUUID()}`;
  const user: MockUser = {
    id,
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    password: input.password,
    role: "tenant_admin",
    tenantId,
    tenantName: input.tenantName.trim(),
    status: "pending",
    useCase: input.useCase.trim(),
  };

  writeUsers([...users, user]);
  const session = toSession(user);
  saveSession(session);
  return session;
}

export function logoutSession() {
  saveSession(null);
}

export function listPlatformUsers(): SessionUser[] {
  return readUsers().map(toSession);
}

export function updatePlatformUserStatus(userId: string, status: AccountStatus): SessionUser {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) throw new Error("User not found.");
  if (users[idx].role === "super_admin") {
    throw new Error("The platform admin account cannot be changed.");
  }
  users[idx] = { ...users[idx], status };
  writeUsers(users);
  const updated = toSession(users[idx]);
  const session = getStoredSession();
  if (session?.id === updated.id) saveSession(updated);
  return updated;
}

export const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@platform.ai", password: "Admin@1234" },
  { label: "Demo user", email: "demo@example.com", password: "Demo@1234" },
  { label: "New account", email: "pending@nova.com", password: "Pending@1234" },
] as const;
