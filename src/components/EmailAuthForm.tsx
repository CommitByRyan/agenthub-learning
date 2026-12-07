import { useState } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import type { AuthMode } from "@/lib/auth";
import {
  DEMO_CODE,
  requestPasswordReset,
  type EmailAuthApi,
} from "@/lib/emailAuth";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelClass = "mb-1 block text-xs font-medium text-muted-foreground";
const primaryClass =
  "h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60";

function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function EmailAuthForm({ mode, form }: { mode: AuthMode; form: EmailAuthApi }) {
  if (mode === "register" && form.phase === "verify") {
    return <VerifyStep form={form} />;
  }
  if (mode === "login") {
    return <LoginFields form={form} />;
  }
  return <RegisterFields form={form} />;
}

function Feedback({ form }: { form: EmailAuthApi }) {
  return (
    <>
      {form.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {form.error}
        </p>
      )}
      {form.notice && (
        <p className="rounded-md bg-success/10 px-3 py-2 text-xs text-success">{form.notice}</p>
      )}
    </>
  );
}

function RegisterFields({ form }: { form: EmailAuthApi }) {
  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        await form.register();
      }}
    >
      <label className="block">
        <span className={labelClass}>邮箱</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => form.setEmail(e.target.value)}
          placeholder="you@example.com"
          className={fieldClass}
        />
      </label>
      <label className="block">
        <span className={labelClass}>密码</span>
        <input
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => form.setPassword(e.target.value)}
          placeholder="至少 6 位"
          className={fieldClass}
        />
      </label>
      <label className="block">
        <span className={labelClass}>
          昵称<span className="ml-1 font-normal text-muted-foreground/70">（可留空）</span>
        </span>
        <input
          value={form.nickname}
          onChange={(e) => form.setNickname(e.target.value)}
          autoComplete="nickname"
          placeholder="留空时按邮箱前缀生成"
          className={fieldClass}
        />
      </label>

      <Feedback form={form} />

      <button type="submit" disabled={form.busy} className={primaryClass}>
        {form.busy ? "正在发送验证码…" : "注册并发送验证码"}
      </button>
      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        本机验证码 5 分钟内有效，当前验证码：<span className="font-mono font-medium">{DEMO_CODE}</span>
      </p>
    </form>
  );
}

function VerifyStep({ form }: { form: EmailAuthApi }) {
  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        await form.verify();
      }}
    >
      <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2.5">
        <MailCheck size={16} className="mt-0.5 shrink-0 text-primary" />
        <div className="min-w-0 text-xs leading-relaxed">
          <p className="break-all text-foreground">
            验证码已发送至 <span className="font-medium">{form.email}</span>
          </p>
          <p className="mt-0.5 font-mono font-medium text-foreground">本机验证码：{DEMO_CODE}</p>
          <p className="mt-0.5 text-muted-foreground">
            {form.expired
              ? "验证码已过期，请重新获取"
              : `有效期剩余 ${clock(form.codeRemaining)}`}
          </p>
        </div>
      </div>

      <label className="block">
        <span className={labelClass}>6 位验证码</span>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={form.code}
          onChange={(e) => form.setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="请输入本机验证码"
          className={cn(fieldClass, "tracking-[0.4em]")}
        />
      </label>

      <Feedback form={form} />

      <button type="submit" disabled={form.busy} className={primaryClass}>
        {form.busy ? "验证中…" : "验证并完成注册"}
      </button>

      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={form.backToForm}
          className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={13} />
          修改邮箱
        </button>
        <button
          type="button"
          disabled={form.busy || form.resendRemaining > 0}
          onClick={form.resend}
          className="font-medium text-primary transition-opacity hover:underline disabled:text-muted-foreground disabled:no-underline"
        >
          {form.resendRemaining > 0
            ? `${form.resendRemaining}s 后可重发`
            : "重新发送验证码"}
        </button>
      </div>
    </form>
  );
}

function LoginFields({ form }: { form: EmailAuthApi }) {
  const [forgot, setForgot] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotMsg, setForgotMsg] = useState<{ ok: boolean; message: string } | null>(null);

  if (forgot) {
    return (
      <form
        className="mt-5 space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setForgotBusy(true);
          setForgotMsg(null);
          try {
            setForgotMsg(await requestPasswordReset(form.email, form.password));
          } finally {
            setForgotBusy(false);
          }
        }}
      >
        <label className="block">
          <span className={labelClass}>注册邮箱</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => form.setEmail(e.target.value)}
            placeholder="you@example.com"
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>新密码</span>
          <input
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => form.setPassword(e.target.value)}
            placeholder="至少 6 位"
            className={fieldClass}
          />
        </label>

        {forgotMsg && (
          <p
            className={cn(
              "rounded-md px-3 py-2 text-xs",
              forgotMsg.ok ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
            )}
          >
            {forgotMsg.message}
          </p>
        )}

        <button type="submit" disabled={forgotBusy} className={primaryClass}>
          {forgotBusy ? "正在保存…" : "保存新密码"}
        </button>
        <button
          type="button"
          onClick={() => {
            setForgot(false);
            setForgotMsg(null);
          }}
          className="mx-auto block text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          返回邮箱登录
        </button>
      </form>
    );
  }

  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        await form.login();
      }}
    >
      <label className="block">
        <span className={labelClass}>邮箱</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => form.setEmail(e.target.value)}
          placeholder="you@example.com"
          className={fieldClass}
        />
      </label>
      <label className="block">
        <span className={labelClass}>密码</span>
        <input
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => form.setPassword(e.target.value)}
          placeholder="请输入密码"
          className={fieldClass}
        />
      </label>

      <Feedback form={form} />

      <button type="submit" disabled={form.busy} className={primaryClass}>
        {form.busy ? "登录中…" : "登录"}
      </button>

      <button
        type="button"
        onClick={() => setForgot(true)}
        className="mx-auto block text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        忘记密码？
      </button>
    </form>
  );
}
