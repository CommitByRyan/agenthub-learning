import type { Session, User } from "@supabase/supabase-js";

type AuthChannel = "username" | "email";

interface StoredAccount {
  id: string;
  channel: AuthChannel;
  credential: string;
  username: string;
  passwordSalt: string;
  passwordDigest: string;
  createdAt: string;
}

interface StoredSession {
  accountId: string;
  createdAt: string;
}

interface PendingCode {
  credential: string;
  username: string;
  passwordSalt: string;
  passwordDigest: string;
  code: string;
  expiresAt: number;
  sentAt: number;
}

const ACCOUNTS_KEY = "agenthub-local-auth-accounts-v1";
const SESSION_KEY = "agenthub-local-auth-session-v1";
const PENDING_KEY = "agenthub-local-auth-pending-v1";

export interface LocalAuthResult {
  ok: boolean;
  message: string;
  session: Session | null;
}

export const localAuthResult = (
  ok: boolean,
  message: string,
  session: Session | null = null
): LocalAuthResult => ({ ok, message, session });

function normalizeCredential(value: string, channel: AuthChannel): string {
  const trimmed = value.trim();
  return channel === "email" ? trimmed.toLowerCase() : trimmed;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function accounts(): StoredAccount[] {
  return readJson<StoredAccount[]>(ACCOUNTS_KEY, []);
}

function makeId(): string {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const encoded = new TextEncoder().encode(`agenthub:${salt}:${password}`);
  const digest = await window.crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function createPasswordRecord(password: string): Promise<{
  passwordSalt: string;
  passwordDigest: string;
}> {
  const passwordSalt = randomHex(16);
  const passwordDigest = await hashPassword(password, passwordSalt);
  return { passwordSalt, passwordDigest };
}

function userFrom(account: StoredAccount): User {
  return {
    id: account.id,
    aud: "authenticated",
    role: "authenticated",
    email: account.channel === "email" ? account.credential : `${account.username}@meoo.local`,
    created_at: account.createdAt,
    user_metadata: { username: account.username },
    app_metadata: { provider: "local" },
    is_anonymous: false,
  } as User;
}

export function sessionFrom(account: StoredAccount): Session {
  return {
    access_token: `local.${account.id}`,
    refresh_token: `local.${account.id}`,
    expires_in: Number.MAX_SAFE_INTEGER,
    expires_at: Number.MAX_SAFE_INTEGER,
    token_type: "bearer",
    user: userFrom(account),
  } as Session;
}

export function currentSession(): Session | null {
  const stored = readJson<StoredSession | null>(SESSION_KEY, null);
  if (!stored) return null;
  const account = accounts().find((item) => item.id === stored.accountId);
  return account ? sessionFrom(account) : null;
}

function setSession(accountId: string): Session {
  const stored: StoredSession = { accountId, createdAt: new Date().toISOString() };
  writeJson(SESSION_KEY, stored);
  const account = accounts().find((item) => item.id === accountId);
  if (!account) throw new Error("账号未找到");
  return sessionFrom(account);
}

export function signOut(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // 存储不可用时会话仅保留在内存
  }
}

function duplicateError(channel: AuthChannel): string {
  return channel === "email" ? "该邮箱已注册，请直接登录" : "该用户名已被注册";
}

export async function registerAccount(options: {
  channel: AuthChannel;
  credential: string;
  username: string;
  password: string;
}): Promise<LocalAuthResult> {
  const credential = normalizeCredential(options.credential, options.channel);
  const username = options.username.trim().slice(0, 32);
  if (!credential) {
    return localAuthResult(false, options.channel === "email" ? "请输入邮箱" : "请输入用户名");
  }
  if (!username) return localAuthResult(false, "请输入用户名");
  if (options.password.length < 6) return localAuthResult(false, "密码至少 6 位");
  const list = accounts();
  if (list.some((item) => item.channel === options.channel && item.credential === credential)) {
    return localAuthResult(false, duplicateError(options.channel));
  }
  const account: StoredAccount = {
    id: makeId(),
    channel: options.channel,
    credential,
    username,
    ...(await createPasswordRecord(options.password)),
    createdAt: new Date().toISOString(),
  };
  writeJson(ACCOUNTS_KEY, [...list, account]);
  return localAuthResult(true, "注册成功，已自动登录", setSession(account.id));
}

export async function loginAccount(options: {
  channel: AuthChannel;
  credential: string;
  password: string;
}): Promise<LocalAuthResult> {
  const credential = normalizeCredential(options.credential, options.channel);
  const account = accounts().find(
    (item) => item.channel === options.channel && item.credential === credential
  );
  if (!account || (await hashPassword(options.password, account.passwordSalt)) !== account.passwordDigest) {
    return localAuthResult(
      false,
      options.channel === "email" ? "邮箱或密码不正确" : "用户名或密码不正确"
    );
  }
  return localAuthResult(true, "登录成功", setSession(account.id));
}

function sixDigitCode(): string {
  const bytes = new Uint32Array(1);
  window.crypto.getRandomValues(bytes);
  return String(bytes[0] % 1000000).padStart(6, "0");
}

export async function sendEmailCode(options: {
  email: string;
  username: string;
  password: string;
  codeTtlMs: number;
}): Promise<LocalAuthResult> {
  const email = normalizeCredential(options.email, "email");
  const username = options.username.trim().slice(0, 32);
  if (!username) return localAuthResult(false, "请输入昵称");
  if (options.password.length < 6) return localAuthResult(false, "密码至少 6 位");
  if (accounts().some((item) => item.channel === "email" && item.credential === email)) {
    return localAuthResult(false, duplicateError("email"));
  }
  const now = Date.now();
  const pending: PendingCode = {
    credential: email,
    username,
    ...(await createPasswordRecord(options.password)),
    code: sixDigitCode(),
    expiresAt: now + options.codeTtlMs,
    sentAt: now,
  };
  writeJson(PENDING_KEY, pending);
  return localAuthResult(true, "本机验证码已生成，5 分钟内有效", currentSession());
}

export function pendingEmailState(): { email: string; sentAt: number; expiresAt: number } | null {
  const pending = readJson<PendingCode | null>(PENDING_KEY, null);
  if (!pending) return null;
  return { email: pending.credential, sentAt: pending.sentAt, expiresAt: pending.expiresAt };
}

export async function verifyEmailCode(code: string): Promise<LocalAuthResult> {
  const pending = readJson<PendingCode | null>(PENDING_KEY, null);
  if (!pending) return localAuthResult(false, "验证码不存在，请重新获取");
  if (Date.now() > pending.expiresAt) return localAuthResult(false, "验证码已过期，请重新获取");
  if (code.trim() !== pending.code) return localAuthResult(false, "验证码不正确，请检查后重试");
  const result = await registerAccount({
    channel: "email",
    credential: pending.credential,
    username: pending.username,
    password: "",
  });
  if (!result.ok) return result;
  const list = accounts();
  const target = list.find((item) => item.id === result.session?.user.id);
  if (target) {
    target.passwordSalt = pending.passwordSalt;
    target.passwordDigest = pending.passwordDigest;
    writeJson(ACCOUNTS_KEY, list);
  }
  try {
    window.localStorage.removeItem(PENDING_KEY);
  } catch {
    // 存储不可用时验证码只在内存中生效
  }
  return result;
}

export async function resetPassword(options: {
  channel: AuthChannel;
  credential: string;
  password: string;
}): Promise<LocalAuthResult> {
  const credential = normalizeCredential(options.credential, options.channel);
  const list = accounts();
  const target = list.find(
    (item) => item.channel === options.channel && item.credential === credential
  );
  if (!target) return localAuthResult(false, "账号不存在，请检查注册信息");
  if (options.password.length < 6) return localAuthResult(false, "密码至少 6 位");
  const record = await createPasswordRecord(options.password);
  target.passwordSalt = record.passwordSalt;
  target.passwordDigest = record.passwordDigest;
  writeJson(ACCOUNTS_KEY, list);
  return localAuthResult(true, "密码已更新，请用新密码登录");
}
