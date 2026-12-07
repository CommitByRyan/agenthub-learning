import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { supabase } from "@/supabase/client";
import { openAuthModal } from "@/components/AuthModal";

export const Route = createFileRoute("/_layout/reset-password")({
  component: ResetPasswordPage,
});

const fieldClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20";

function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setReady(Boolean(data.session));
      setChecking(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setReady(true);
        setChecking(false);
      }
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("密码至少 6 位");
      return;
    }
    if (password !== confirm) {
      setError("两次输入的密码不一致");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(
          /expired|session|missing/i.test(err.message)
            ? "重置链接已失效，请重新发送重置邮件"
            : err.message,
        );
        return;
      }
      await supabase.auth.signOut();
      setOk(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-16">
      <div className="mx-auto max-w-md">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Reset Password</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">重置密码</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          为你的学习账号设置新密码，保存后请用新密码重新登录。
        </p>

        <div className="paper-edge mt-6 rounded-xl border border-border bg-card p-6">
          {checking ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={16} className="animate-spin" /> 正在确认重置链接…
            </p>
          ) : ok ? (
            <div className="space-y-4">
              <p className="rounded-md bg-success/10 px-3 py-2 text-sm text-success">
                密码已更新，请用新密码登录。
              </p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                去登录
              </button>
              <Link
                to="/"
                className="block text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                返回首页
              </Link>
            </div>
          ) : ready ? (
            <form className="space-y-3" onSubmit={submit}>
              <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2.5">
                <KeyRound size={16} className="mt-0.5 shrink-0 text-primary" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  已验证重置链接，请设置新密码（至少 6 位）。
                </p>
              </div>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">新密码</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="至少 6 位"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  确认新密码
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="再输入一次"
                  className={fieldClass}
                />
              </label>

              {error && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60"
              >
                {busy ? "保存中…" : "保存新密码"}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                重置链接已失效或尚未完成验证，请重新发送重置邮件。
              </p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                重新发送重置邮件
              </button>
              <Link
                to="/"
                className="block text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                返回首页
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}