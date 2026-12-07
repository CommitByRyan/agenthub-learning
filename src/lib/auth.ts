// 账号体系：用户名 + 密码（Supabase Auth，虚拟邮箱 {username}@meoo.local 由内部处理）
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/supabase/client";

let session: Session | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

// 模块加载即挂监听，全站共享一个 auth 订阅
supabase.auth.getSession().then(({ data }) => {
  session = data.session;
  emit();
});
supabase.auth.onAuthStateChange((_event, next) => {
  session = next;
  emit();
  // 登录/注册/恢复会话成功后统一触发学习数据同步
  if (next?.user) notifySignedIn(next.user.id);
  else notifySignedOut();
});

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

/** 登录/注册成功后触发学习数据上云拉取 */
const syncHandlers = new Set<(userId: string) => void>();
export function onSignedIn(handler: (userId: string) => void): () => void {
  syncHandlers.add(handler);
  return () => syncHandlers.delete(handler);
}
export function notifySignedIn(userId: string) {
  syncHandlers.forEach((h) => h(userId));
}

/** 退出登录后清理云同步绑定，保证换账号能重新拉取 */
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
      const email = `${u}@meoo.local`;
      if (mode === "register") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username: u } },
        });
        if (err) {
          setError(/already|registered|exists/i.test(err.message) ? "该用户名已被注册" : err.message);
          return false;
        }
        if (!data.session) {
          const r = await supabase.auth.signInWithPassword({ email, password });
          if (r.error) {
            setError("注册成功，但自动登录失败，请手动登录");
            return false;
          }
        }
        setOk("注册成功，已自动登录");
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) {
          setError(/invalid/i.test(err.message) ? "用户名或密码不正确" : err.message);
          return false;
        }
        setOk("登录成功");
      }
      setOk(mode === "register" ? "注册成功，已自动登录" : "登录成功");
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  return { username, setUsername, password, setPassword, busy, error, ok, submit, signOut };
}
