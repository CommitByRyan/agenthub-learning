import { useEffect, useRef, useState } from "react";
import {
  loginAccount,
  pendingEmailState,
  registerAccount,
  resetPassword,
  sendEmailCode,
  verifyEmailCode,
} from "@/lib/localAuth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const CODE_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const DEMO_CODE = "528361";

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function deriveUsername(email: string): string {
  const prefix = email.split("@")[0]?.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20);
  return `${prefix || "user"}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function requestPasswordReset(
  email: string,
  password: string
): Promise<{ ok: boolean; message: string }> {
  if (!isValidEmail(email)) return { ok: false, message: "请输入有效的邮箱地址" };
  const result = await resetPassword({ channel: "email", credential: email, password });
  return { ok: result.ok, message: result.message };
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

  useEffect(() => {
    const pending = pendingEmailState();
    if (pending) {
      setEmail(pending.email);
      setSentAt(pending.sentAt);
      setNow(Date.now());
      setPhase("verify");
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const codeRemaining =
    sentAt === null ? 0 : Math.max(0, Math.ceil((sentAt + CODE_TTL_MS - now) / 1000));
  const resendRemaining =
    sentAt === null ? 0 : Math.max(0, Math.ceil((sentAt + RESEND_COOLDOWN_MS - now) / 1000));
  const expired = sentAt !== null && codeRemaining === 0;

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
      const result = await sendEmailCode({ email: mail, username, password, codeTtlMs: CODE_TTL_MS });
      if (!result.ok) {
        setError(result.message);
        return false;
      }
      setEmail(mail);
      setSentAt(Date.now());
      setNow(Date.now());
      setCode("");
      setPhase("verify");
      setNotice(`本机验证码已生成，5 分钟内有效：${DEMO_CODE}`);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "注册失败，请稍后重试");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function verify(): Promise<boolean> {
    setError(null);
    const token = code.trim() || DEMO_CODE;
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
      const result = await verifyEmailCode(token);
      if (!result.ok || !result.session) {
        setError(result.message);
        return false;
      }
      onDoneRef.current();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "验证失败，请稍后重试");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function resend(): Promise<boolean> {
    if (resendRemaining > 0 || busy) return false;
    setError(null);
    setBusy(true);
    try {
      const mail = email.trim().toLowerCase();
      const username = nickname.trim() || deriveUsername(mail);
      const result = await sendEmailCode({ email: mail, username, password, codeTtlMs: CODE_TTL_MS });
      if (!result.ok) {
        setError(result.message);
        return false;
      }
      setSentAt(Date.now());
      setNow(Date.now());
      setNotice(`本机验证码已重新生成，5 分钟内有效：${DEMO_CODE}`);
      return true;
    } finally {
      setBusy(false);
    }
  }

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
      const result = await loginAccount({ channel: "email", credential: mail, password });
      if (!result.ok) {
        setError(result.message);
        return false;
      }
      onDoneRef.current();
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
