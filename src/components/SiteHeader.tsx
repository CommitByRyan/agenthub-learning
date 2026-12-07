import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Check, LogOut, Menu, Search, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { openAuthModal } from "@/components/AuthModal";
import { dueReviewCount, useLearning } from "@/lib/learningStore";
import { supabase } from "@/supabase/client";

const NAV = [
  { to: "/learning", label: "学习路径" },
  { to: "/assistant", label: "学习伴侣" },
  { to: "/glossary", label: "术语词典" },
  { to: "/resources", label: "资源库" },
  { to: "/projects", label: "实战项目" },
  { to: "/me", label: "我的学习" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { signedIn, username } = useAuth();
  const { state } = useLearning();
  const due = dueReviewCount(state);
  const [synced, setSynced] = useState(false);

  const openSearch = () => window.dispatchEvent(new CustomEvent("agenthub-search"));

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="relative flex size-8 items-center justify-center rounded-md bg-primary font-mono text-sm font-bold text-primary-foreground">
            A
            <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-energy" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            AgentHub<span className="text-primary">.</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openSearch}
            title="全站搜索（Ctrl/Cmd + K）"
            className="hidden items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground lg:flex"
          >
            <Search size={13} />
            搜索
            <kbd className="rounded border border-border bg-secondary px-1 font-mono text-[10px]">⌘K</kbd>
          </button>
          <Link
            to="/review"
            search={{}}
            title="今日复习队列"
            className="relative hidden items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:flex"
          >
            复习
            {due > 0 && (
              <span className="flex size-4.5 min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                {due}
              </span>
            )}
          </Link>
          {signedIn ? (
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => setSynced(true)}
                title="学习进度变更后自动上云，点击可查看同步状态"
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition-colors",
                  synced ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground"
                )}
              >
                <Check size={11} /> 云端同步中
              </button>
              <span className="max-w-[7rem] truncate text-sm font-medium" title={username}>
                {username}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label="退出登录"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="hidden items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5 md:flex"
            >
              <UserRound size={14} /> 登录
            </button>
          )}
          <button
            type="button"
            onClick={openSearch}
            className="rounded-md p-2 transition-colors hover:bg-accent lg:hidden"
            aria-label="全站搜索"
          >
            <Search size={18} />
          </button>
          <button
            type="button"
            className="rounded-md p-2 transition-colors hover:bg-accent md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "关闭菜单" : "打开菜单"}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border bg-card px-4 py-3 md:hidden">
          <Link
            to="/review"
            search={{}}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
          >
            今日复习
            {due > 0 && (
              <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
                {due} 道
              </span>
            )}
          </Link>
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-2 border-t border-dashed border-border pt-3">
            {signedIn ? (
              <div className="flex items-center justify-between px-3">
                <span className="text-sm font-medium">{username} · 已同步云端</span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive"
                >
                  <LogOut size={14} /> 退出
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openAuthModal("login");
                }}
                className="flex w-full items-center gap-2 rounded-md bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground"
              >
                <UserRound size={14} /> 登录 / 注册
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

async function signOut() {
  await supabase.auth.signOut();
}

function NavLink({ to, children }: { to: "/learning" | "/assistant" | "/glossary" | "/resources" | "/projects" | "/me"; children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={cn(
        "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        isActive && "bg-accent/70 text-primary"
      )}
    >
      {children}
    </Link>
  );
}
