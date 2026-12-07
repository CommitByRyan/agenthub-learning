// Ctrl/Cmd+K 全站全文搜索：结果分组、键盘导航，可被顶栏按钮以 CustomEvent 打开
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CornerDownLeft, FileCode2, FolderKanban, BookOpen, Search, Sparkles, X } from "lucide-react";
import { searchEntries, type SearchEntry } from "@/lib/search-index";
import { cn } from "@/lib/utils";

const KIND_META: Record<SearchEntry["kind"], { label: string; icon: typeof BookOpen }> = {
  chapter: { label: "课文", icon: BookOpen },
  section: { label: "小节", icon: FileCode2 },
  term: { label: "术语", icon: Sparkles },
  resource: { label: "资源", icon: BookOpen },
  project: { label: "项目", icon: FolderKanban },
};

const KIND_ORDER: SearchEntry["kind"][] = ["chapter", "section", "term", "project", "resource"];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => searchEntries(q, 14), [q]);
  const grouped = useMemo(
    () =>
      KIND_ORDER.map((k) => ({ kind: k, items: results.filter((r) => r.kind === k) })).filter(
        (g) => g.items.length > 0
      ),
    [results]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("agenthub-search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("agenthub-search", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setHi(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      setQ("");
    }
  }, [open]);

  useEffect(() => setHi(0), [q]);

  const go = (e: SearchEntry) => {
    setOpen(false);
    void navigate({
      to: e.to,
      ...(e.hash ? ({ hash: e.hash } as never) : {}),
    } as never);
    if (e.hash) {
      window.setTimeout(
        () => document.getElementById(e.hash as string)?.scrollIntoView({ behavior: "smooth", block: "start" }),
        250
      );
    }
  };

  if (!open) return null;

  let flatIdx = -1;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-foreground/30 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-foreground/20">
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search size={16} className="shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setHi((v) => Math.min(v + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setHi((v) => Math.max(v - 1, 0));
              } else if (e.key === "Enter" && results[hi]) {
                e.preventDefault();
                go(results[hi]);
              }
            }}
            placeholder="搜索课文、小节、术语、项目…"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="关闭搜索"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2">
          {!q.trim() && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              输入关键词，覆盖 23 课正文、小节、术语与实战项目
            </p>
          )}
          {q.trim() && results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              没有命中「{q.trim()}」，试试「RAG」「ReAct」「注入」
            </p>
          )}
          {grouped.map((g) => {
            const Meta = KIND_META[g.kind];
            return (
              <div key={g.kind} className="mb-1">
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold tracking-wider text-muted-foreground">
                  {Meta.label}
                </p>
                {g.items.map((e) => {
                  flatIdx++;
                  const idx = flatIdx;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onMouseEnter={() => setHi(idx)}
                      onClick={() => go(e)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors",
                        hi === idx ? "bg-primary/10 text-foreground" : "hover:bg-accent"
                      )}
                    >
                      <Meta.icon
                        size={15}
                        className={cn("shrink-0", hi === idx ? "text-primary" : "text-muted-foreground")}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{e.title}</span>
                        {e.subtitle && (
                          <span className="block truncate text-xs text-muted-foreground">{e.subtitle}</span>
                        )}
                      </span>
                      {hi === idx && <CornerDownLeft size={13} className="shrink-0 text-muted-foreground" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ 选择</span>
          <span>Enter 打开</span>
          <span>Esc 关闭</span>
        </div>
      </div>
    </div>
  );
}
