import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BookX, Network, Rows3 } from "lucide-react";
import { GLOSSARY, GLOSSARY_CATEGORIES } from "@/content/glossary";
import { ALL_CHAPTERS } from "@/content";
import { SearchInput } from "@/components/SearchInput";
import { TermGraph } from "@/components/TermGraph";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/glossary")({
  component: GlossaryPage,
  validateSearch: (search: Record<string, unknown>): { q: string } => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
});

function GlossaryPage() {
  const { q: initialQuery } = Route.useSearch();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("全部");
  const [expanded, setExpanded] = useState<string | null>(initialQuery || null);
  const [view, setView] = useState<"list" | "map">("list");

  const q = query.trim().toLowerCase();
  const filtered = GLOSSARY.filter((t) => {
    const catOk = category === "全部" || t.category === category;
    const textOk =
      !q || `${t.zh} ${t.en} ${t.short} ${t.detail} ${t.category}`.toLowerCase().includes(q);
    return catOk && textOk;
  });

  const grouped = new Map<string, typeof GLOSSARY>();
  for (const t of filtered) {
    grouped.set(t.category, [...(grouped.get(t.category) ?? []), t]);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Glossary</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">术语词典</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {GLOSSARY.length} 条 AI Agent 开发高频术语，中英对照、一句话释义 + 深入解释，并可跳转到相关课文。
        </p>
      </header>

      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {GLOSSARY_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                category === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:border-primary/50"
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="搜索术语，如 Embedding"
          className="lg:ml-auto lg:w-72"
        />
        <div className="flex shrink-0 gap-1 rounded-lg border border-border bg-card p-1">
          {(
            [
              ["list", "列表", Rows3],
              ["map", "知识地图", Network],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                view === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
              )}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === "map" && (
        <div className="reveal paper-edge rounded-xl border border-border bg-card px-2 py-6 sm:px-6">
          <TermGraph />
        </div>
      )}

      {view === "list" &&
        (filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <BookX size={28} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            没有找到「{query}」相关术语。换个关键词，或到
            <Link to="/learning" search={{}} className="mx-1 text-primary link-underline">
              学习路径
            </Link>
            系统学习。
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {[...grouped.entries()].map(([cat, terms]) => (
            <section key={cat}>
              <h2 className="mb-4 flex items-center gap-3 font-display text-xl font-bold">
                {cat}                <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-xs font-normal text-muted-foreground">
                  {terms.length}
                </span>
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {terms.map((t) => {
                  const open = expanded === t.id;
                  const chapter = t.relatedChapter
                    ? ALL_CHAPTERS.find((c) => c.id === t.relatedChapter)
                    : undefined;
                  return (
                    <div
                      key={t.id}
                      className={cn(
                        "rounded-lg border bg-card p-4 transition-colors",
                        open ? "border-primary/50" : "border-border hover:border-primary/30"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? null : t.id)}
                        className="w-full text-left"
                        aria-expanded={open}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-lg font-bold">{t.zh}</span>
                          <span className="truncate font-mono text-xs text-primary">{t.en}</span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                          {t.short}
                        </p>
                      </button>
                      {open && (
                        <div className="mt-3 border-t border-dashed border-border pt-3">
                          <p className="text-sm leading-relaxed">{t.detail}</p>
                          {chapter && (
                            <Link
                              to="/learning/$chapterId"
                              params={{ chapterId: chapter.id }}
                              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary"
                            >
                              相关课文：{chapter.title} <ArrowRight size={14} />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}
