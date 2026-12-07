import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, ExternalLink, Library } from "lucide-react";
import { RESOURCES, RESOURCE_TYPES } from "@/content/resources";
import { SearchInput } from "@/components/SearchInput";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/resources")({
  component: ResourcesPage,
});

const LEVEL_STYLE: Record<string, string> = {
  入门: "bg-success/15 text-success",
  进阶: "bg-primary/10 text-primary",
  深入: "bg-energy/20 text-energy-foreground",
};

function ResourcesPage() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<string>("全部");

  const q = query.trim().toLowerCase();
  const list = RESOURCES.filter(
    (r) =>
      (type === "全部" || r.type === type) &&
      (!q || `${r.name} ${r.description} ${r.type}`.toLowerCase().includes(q))
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Resources</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">资源库</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {RESOURCES.length} 条精选学习资源：论文、框架、课程、工具与工程博客。均为外部链接，点击后在新窗口打开。
        </p>
      </header>

      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {RESOURCE_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                type === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:border-primary/50"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="搜索资源名称或描述"
          className="lg:ml-auto lg:w-72"
        />
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <Library size={28} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">没有匹配的资源，换个关键词或切换类型。</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((r, i) => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="card-lift reveal group flex flex-col rounded-lg border border-border bg-card p-5"
              data-reveal-delay={String((i % 4) * 60)}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold leading-snug group-hover:text-primary">{r.name}</h3>
                <ArrowUpRight
                  size={16}
                  className="mt-1 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {r.description}
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-dashed border-border pt-3">
                <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                  {r.type}
                </span>
                <span
                  className={cn(
                    "rounded px-2 py-0.5 text-[11px] font-medium",
                    LEVEL_STYLE[r.level]
                  )}
                >
                  {r.level}
                </span>
                <span className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
                  <ExternalLink size={10} /> 外部链接
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
