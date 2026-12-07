// 账号体系：用户名 + 密码（本机加密摘要存储，不依赖云端）
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { currentSession, loginAccount, registerAccount, signOut } from "@/lib/localAuth";

let session: Session | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function setSession(next: Session | null): void {
  session = next;
  emit();
  if (next?.user) notifySignedIn(next.user.id);
  else notifySignedOut();
}

function emitSession(next: Session | null): boolean {
  setSession(next);
  return true;
}

export async function signOutLocal(): Promise<void> {
  signOut();
  setSession(null);
}

export function restoreLocalSession(): void {
  setSession(currentSession());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSession(): Session | null {
  return session;
}

export function getCurrentUser(): User | null {
  return session?.user ?? null;
}

export function usernameOf(user: User | null): string {
  if (!user) return "";
  const meta = user.user_metadata?.username;
  if (typeof meta === "string" && meta) return meta;
  return (user.email ?? "").split("@")[0] || "学习者";
}

export function useAuth() {
  const snap = useSyncExternalStore(
    subscribe,
    () => session,
    () => null
  );
  return {
    session: snap,
    user: snap?.user ?? null,
    username: usernameOf(snap?.user ?? null),
    signedIn: Boolean(snap),
  };
}

/** 登录/注册成功后触发学习数据按账号载入 */
const syncHandlers = new Set<(userId: string) => void>();
export function onSignedIn(handler: (userId: string) => void): () => void {
  syncHandlers.add(handler);
  return () => syncHandlers.delete(handler);
}
export function notifySignedIn(userId: string) {
  syncHandlers.forEach((h) => h(userId));
}

/** 退出登录后清理账号绑定，保证换账号能重新载入 */
const signOutHandlers = new Set<() => void>();
export function onSignedOut(handler: () => void): () => void {
  signOutHandlers.add(handler);
  return () => signOutHandlers.delete(handler);
}
export function notifySignedOut() {
  signOutHandlers.forEach((h) => h());
}

export type AuthMode = "login" | "register";

export function useAuthForm(mode: AuthMode) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    // 防止极端情况下按钮永久禁用
    const t = setTimeout(() => setBusy(false), 15000);
    return () => clearTimeout(t);
  }, [busy]);

  async function submit(): Promise<boolean> {
    setError(null);
    setOk(null);
    const u = username.trim();
    if (!u) {
      setError("请输入用户名");
      return false;
    }
    if (password.length < 6) {
      setError("密码至少 6 位");
      return false;
    }
    setBusy(true);
    try {
      const result = mode === "register"
        ? await registerAccount({ channel: "username", credential: u, username: u, password })
        : await loginAccount({ channel: "username", credential: u, password });
      if (!result.ok || !result.session) {
        setError(result.message);
        return false;
      }
      setOk(result.message);
      return emitSession(result.session);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await signOutLocal();
  }

  return { username, setUsername, password, setPassword, busy, error, ok, submit, signOut };
}
