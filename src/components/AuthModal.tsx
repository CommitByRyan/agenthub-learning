import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useAuthForm, type AuthMode } from "@/lib/auth";
import { useEmailAuthForm } from "@/lib/emailAuth";
import { EmailAuthForm } from "@/components/EmailAuthForm";
import { cn } from "@/lib/utils";

export function openAuthModal(mode: AuthMode) {
  window.dispatchEvent(new CustomEvent("agenthub-auth", { detail: mode }));
}

export function AuthModalHost() {
  const [mode, setMode] = useState<AuthMode | null>(null);

  useEffect(() => {
    const handler = (e: Event) => setMode((e as CustomEvent<AuthMode>).detail ?? "login");
    window.addEventListener("agenthub-auth", handler);
    return () => window.removeEventListener("agenthub-auth", handler);
  }, []);

  if (!mode) return null;
  return createPortal(<AuthDialog mode={mode} onSwitch={setMode} onClose={() => setMode(null)} />, document.body);
}

function AuthDialog({
  mode,
  onSwitch,
  onClose,
}: {
  mode: AuthMode;
  onSwitch: (m: AuthMode) => void;
  onClose: () => void;
}) {
  const form = useAuthForm(mode);
  const emailForm = useEmailAuthForm(onClose);
  const [channel, setChannel] = useState<"username" | "email">("username");

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="关闭"
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="paper-edge relative w-full max-w-sm rounded-xl bg-background p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent"
          aria-label="关闭登录窗口"
        >
          <X size={16} />
        </button>
        <h2 className="font-display text-xl font-bold">
          {channel === "email"
            ? mode === "login"
              ? "邮箱登录"
              : "用邮箱创建账号"
            : mode === "login"
              ? "欢迎回来"
              : "创建学习账号"}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {channel === "email"
            ? mode === "login"
              ? "使用注册邮箱与密码登录，进度自动云端同步"
              : "填写邮箱接收 6 位验证码，验证后完成注册"
            : mode === "login"
              ? "登录后进度、笔记与测验自动云端同步"
              : "用用户名 + 密码注册，跨设备继续学习"}
        </p>

        <div className="mt-4 flex gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="登录方式">
          {(["username", "email"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={channel === key}
              onClick={() => setChannel(key)}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                channel === key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {key === "username" ? "用户名密码" : "邮箱验证码"}
            </button>
          ))}
        </div>

        {channel === "email" ? (
          <EmailAuthForm mode={mode} form={emailForm} />
        ) : (
        <form
          className="mt-5 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await form.submit();
            if (ok) setTimeout(onClose, 700);
          }}
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">用户名</span>
            <input
              value={form.username}
              onChange={(e) => form.setUsername(e.target.value)}
              autoComplete="username"
              placeholder="例如：zihui"
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">密码</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => form.setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="至少 6 位"
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          {form.error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">{form.error}</p>
          )}
          {form.ok && (
            <p className="rounded-md bg-success/10 px-3 py-2 text-xs text-success">{form.ok}</p>
          )}

          <button
            type="submit"
            disabled={form.busy}
            className={cn(
              "h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground transition-transform",
              !form.busy && "hover:-translate-y-0.5",
              form.busy && "opacity-60"
            )}
          >
            {form.busy ? "请稍候…" : mode === "login" ? "登录" : "注册并登录"}
          </button>
        </form>
        )}

        <p className="mt-4 text-center text-xs text-muted-foreground">
          {mode === "login" ? "还没有账号？" : "已有账号？"}
          <button
            type="button"
            onClick={() => onSwitch(mode === "login" ? "register" : "login")}
            className="ml-1 font-medium text-primary hover:underline"
          >
            {mode === "login" ? "立即注册" : "去登录"}
          </button>
        </p>
      </div>
    </div>
  );
}
