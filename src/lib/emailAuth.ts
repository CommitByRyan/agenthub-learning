// 邮箱认证：真实邮箱 + 密码，注册时用 6 位验证码验证邮箱归属
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/supabase/client";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 验证码有效期：5 分钟 */
export const CODE_TTL_MS = 5 * 60 * 1000;
/** 重发冷却：60 秒 */
export const RESEND_COOLDOWN_MS = 60 * 1000;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

/** 展示名：昵称留空时用邮箱前缀 + 短随机后缀，保证非空且唯一 */
export function deriveUsername(email: string): string {
  const prefix = email.split("@")[0]?.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20);
  return `${prefix || "user"}_${Math.random().toString(36).slice(2, 8)}`;
}

function mapAuthError(
  message: string,
  phase: "register" | "login" | "verify" | "send",
): string {
  if (/already|registered|exists/i.test(message)) return "该邮箱已注册，请直接登录";
  if (/expired/i.test(message) && /token|otp|code/i.test(message))
    return "验证码已过期，请重新获取";
  if (/invalid|incorrect/i.test(message) && /token|otp|code/i.test(message))
    return "验证码不正确，请检查后重试";
  if (/rate limit|too many|security purposes|for security/i.test(message))
    return "操作过于频繁，请稍后再试";
  if (/invalid login credentials/i.test(message)) return "邮箱或密码不正确";
  if (/email.*(invalid|not valid)|invalid.*email/i.test(message))
    return "请输入有效的邮箱地址";
  if (/password/i.test(message)) return "密码不符合要求（至少 6 位）";
  if (phase === "send") return "验证码发送失败，请稍后重试";
  return message;
}

/** 发送重置密码邮件，回跳到站内重置页 */
export async function requestPasswordReset(
  email: string,
): Promise<{ ok: boolean; message: string }> {
  const mail = email.trim().toLowerCase();
  if (!isValidEmail(mail)) return { ok: false, message: "请输入有效的邮箱地址" };
  const { error } = await supabase.auth.resetPasswordForEmail(mail, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) return { ok: false, message: mapAuthError(error.message, "send") };
  return { ok: true, message: `重置邮件已发送至 ${mail}，请查收` };
}

/** 验证码校验成功后，确保资料行存在（自动建档可能已建好） */
async function ensureProfile(preferred: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const username = (preferred.trim() || deriveUsername(user.email ?? "")).slice(0, 32);
  const first = await supabase
    .from("profiles")
    .upsert({ id: user.id, username }, { onConflict: "id" });
  if (!first.error) return;
  if (/duplicate|unique/i.test(first.error.message)) {
    const alt = `${username}_${Math.random().toString(36).slice(2, 6)}`.slice(0, 32);
    await supabase
      .from("profiles")
      .upsert({ id: user.id, username: alt }, { onConflict: "id" });
  }
}

export function useEmailAuthForm(onDone: () => void) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"form" | "verify">("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const pendingUsername = useRef("");

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // 兜底：若邮件是确认链接而非 6 位码，点击后建立登录态同样算注册完成
  useEffect(() => {
    if (phase !== "verify") return;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!next?.user) return;
      void ensureProfile(pendingUsername.current).finally(() => onDoneRef.current());
    });
    return () => data.subscription.unsubscribe();
  }, [phase]);

  const codeRemaining =
    sentAt === null ? 0 : Math.max(0, Math.ceil((sentAt + CODE_TTL_MS - now) / 1000));
  const resendRemaining =
    sentAt === null ? 0 : Math.max(0, Math.ceil((sentAt + RESEND_COOLDOWN_MS - now) / 1000));
  const expired = sentAt !== null && codeRemaining === 0;

  /** 第一步：提交邮箱 + 密码，触发注册确认邮件 */
  async function register(): Promise<boolean> {
    setError(null);
    setNotice(null);
    const mail = email.trim().toLowerCase();
    if (!isValidEmail(mail)) {
      setError("请输入有效的邮箱地址");
      return false;
    }
    if (password.length < 6) {
      setError("密码至少 6 位");
      return false;
    }
    setBusy(true);
    try {
      const username = nickname.trim() || deriveUsername(mail);
      pendingUsername.current = username;
      const { data, error: err } = await supabase.auth.signUp({
        email: mail,
        password,
        options: { data: { username } },
      });
      if (err) {
        setError(mapAuthError(err.message, "register"));
        return false;
      }
      setEmail(mail);
      // 已直接建立登录态说明当前未开启邮箱确认，无需再输验证码
      if (data.session) {
        await ensureProfile(username);
        onDone();
        return true;
      }
      setSentAt(Date.now());
      setNow(Date.now());
      setCode("");
      setPhase("verify");
      setNotice(`验证码已发送至 ${mail}，5 分钟内有效`);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "注册失败，请稍后重试");
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** 第二步：校验 6 位验证码并完成注册 */
  async function verify(): Promise<boolean> {
    setError(null);
    const token = code.trim();
    if (!/^\d{6}$/.test(token)) {
      setError("请输入 6 位数字验证码");
      return false;
    }
    if (expired) {
      setError("验证码已过期，请重新获取");
      return false;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token,
        type: "signup",
      });
      if (err) {
        setError(mapAuthError(err.message, "verify"));
        return false;
      }
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        setError("登录状态尚未同步，请稍后重试");
        return false;
      }
      await ensureProfile(pendingUsername.current);
      onDone();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "验证失败，请稍后重试");
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** 重新发送注册确认验证码 */
  async function resend(): Promise<boolean> {
    if (resendRemaining > 0 || busy) return false;
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
      });
      if (err) {
        setError(mapAuthError(err.message, "send"));
        return false;
      }
      setSentAt(Date.now());
      setNow(Date.now());
      setNotice(`验证码已重新发送至 ${email}，5 分钟内有效`);
      return true;
    } finally {
      setBusy(false);
    }
  }

  /** 邮箱 + 密码登录 */
  async function login(): Promise<boolean> {
    setError(null);
    setNotice(null);
    const mail = email.trim().toLowerCase();
    if (!isValidEmail(mail)) {
      setError("请输入有效的邮箱地址");
      return false;
    }
    if (!password) {
      setError("请输入密码");
      return false;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({
        email: mail,
        password,
      });
      if (err) {
        setError(mapAuthError(err.message, "login"));
        return false;
      }
      onDone();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "登录失败，请稍后重试");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function backToForm() {
    setPhase("form");
    setCode("");
    setError(null);
    setNotice(null);
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    nickname,
    setNickname,
    code,
    setCode,
    phase,
    busy,
    error,
    notice,
    codeRemaining,
    resendRemaining,
    expired,
    register,
    verify,
    resend,
    login,
    backToForm,
  };
}

export type EmailAuthApi = ReturnType<typeof useEmailAuthForm>;