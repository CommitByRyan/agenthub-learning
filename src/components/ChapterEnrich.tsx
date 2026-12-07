// 课文六件套渲染块：一手资料 / 可运行项目 / 实测实验（含空白记录表）/ 验收清单 / 踩坑表
import {
  AlertOctagon,
  ArrowUpRight,
  BookOpenCheck,
  Circle,
  CircleCheckBig,
  FlaskConical,
  PackageOpen,
  Play,
  Terminal,
} from "lucide-react";
import type { ChapterRef, ExperimentSpec, Pitfall, RunnableProject } from "@/content/types";
import { CodeBlock } from "@/components/CodeBlock";
import { useLearning } from "@/lib/learningStore";
import { cn } from "@/lib/utils";

/* ---------- ① 一手资料映射 ---------- */

export function RefsList({ refs }: { refs: ChapterRef[] }) {
  return (
    <section className="paper-edge mt-12 rounded-xl bg-card p-6">
      <h3 className="flex items-center gap-2 font-display text-xl">
        <BookOpenCheck size={18} className="text-primary" /> 一手资料精读
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        课文是转述，下面这些是原始出处。每条都标了「读哪一节、带着什么问题读」。
      </p>
      <ul className="mt-5 space-y-4">
        {refs.map((r) => (
          <li key={r.url} className="rounded-lg border border-border bg-secondary/30 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-[15px] font-semibold leading-snug">{r.title}</p>
              <span className="shrink-0 rounded bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                {r.source}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">精读：{r.focus}</p>
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-flex items-center gap-1 text-xs text-primary transition-opacity hover:opacity-75"
            >
              打开原文 <ArrowUpRight size={12} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- ② 可运行最小项目 ---------- */

export function RunnableBlock({ runnable }: { runnable: RunnableProject }) {
  return (
    <section className="mt-12">
      <h3 className="flex items-center gap-2 font-display text-xl">
        <PackageOpen size={18} className="text-primary" /> 动手跑通：最小可运行项目
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{runnable.summary}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">依赖：</span>
        {runnable.deps.map((d) => (
          <code key={d} className="rounded bg-accent px-1.5 py-0.5 font-mono text-accent-foreground">
            {d}
          </code>
        ))}
      </div>
      <div className="mt-4 rounded-lg border border-border bg-card px-4 py-3">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Play size={12} /> 运行
        </p>
        <code className="mt-1.5 block font-mono text-sm text-foreground">{runnable.run}</code>
        <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <Terminal size={14} className="mt-0.5 shrink-0 text-energy" />
          <span>
            <span className="font-medium text-foreground">预期看到：</span>
            {runnable.expectedOutput}
          </span>
        </p>
      </div>
      {runnable.files.map((f) => (
        <CodeBlock key={f.filename ?? f.code.slice(0, 24)} sample={f} className="reveal mt-5" />
      ))}
    </section>
  );
}

/* ---------- ③ 实测实验（数字由你自己跑出来填） ---------- */

export function ExperimentBlock({ experiment, chapterId }: { experiment: ExperimentSpec; chapterId: string }) {
  const { state, setExpField } = useLearning();
  const saved = state.experiments[chapterId] ?? {};
  const filled = experiment.fields.filter((f) => (saved[f.label] ?? "").trim()).length;

  return (
    <section className="paper-edge mt-12 rounded-xl bg-card p-6">
      <h3 className="flex items-center gap-2 font-display text-xl">
        <FlaskConical size={18} className="text-energy" /> 亲手测一次
      </h3>
      <p className="mt-1 text-sm leading-relaxed">
        <span className="font-semibold text-foreground">目标：</span>
        {experiment.goal}
      </p>
      <ol className="mt-4 space-y-2">
        {experiment.steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[11px] text-primary">
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <CodeBlock sample={experiment.script} className="reveal mt-5" />

      <div className="mt-6 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-4">
        <p className="text-sm font-semibold">
          实验记录表
          <span className="ml-2 font-normal text-muted-foreground">
            {filled}/{experiment.fields.length} · 只填你自己测出的数字，测不出来就留空写原因
          </span>
        </p>
        <div className="mt-3 space-y-3">
          {experiment.fields.map((f) => (
            <label key={f.label} className="block">
              <span className="text-[13px] font-medium">{f.label}</span>
              {f.hint && <span className="ml-2 text-[11px] text-muted-foreground">{f.hint}</span>}
              <input
                value={saved[f.label] ?? ""}
                onChange={(e) => setExpField(chapterId, f.label, e.target.value)}
                placeholder="填入你的实测值"
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">记录自动保存在本机，登录后会随进度一起同步。</p>
      </div>
    </section>
  );
}

/* ---------- ④ 验收清单 ---------- */

export function ChecklistBlock({ chapterId, items }: { chapterId: string; items: string[] }) {
  const { state, toggleCheck } = useLearning();
  const done = state.checks[chapterId] ?? [];
  const pct = Math.round((done.length / items.length) * 100);

  return (
    <section className="mt-12 rounded-xl border border-border bg-card p-6">
      <div className="flex items-end justify-between gap-4">
        <h3 className="font-display text-xl">学完本节，你应该能做到</h3>
        <span className="shrink-0 font-mono text-sm text-muted-foreground">{pct}%</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-energy transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="mt-4 space-y-1">
        {items.map((t, i) => {
          const on = done.includes(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggleCheck(chapterId, i)}
                className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent"
              >
                {on ? (
                  <CircleCheckBig size={17} className="mt-0.5 shrink-0 text-success" />
                ) : (
                  <Circle size={17} className="mt-0.5 shrink-0 text-muted-foreground/50" />
                )}
                <span className={cn("text-[15px] leading-relaxed", on && "text-muted-foreground line-through")}>
                  {t}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- ⑤ 踩坑对照表 ---------- */

export function PitfallTable({ pitfalls }: { pitfalls: Pitfall[] }) {
  return (
    <section className="mt-12">
      <h3 className="flex items-center gap-2 font-display text-xl">
        <AlertOctagon size={18} className="text-destructive" /> 你会踩到的坑
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">都是真实报错原文，遇到时按「原因 → 修法」对照排查。</p>
      <div className="mt-4 overflow-hidden rounded-xl border border-border">
        <div className="hidden grid-cols-[1.1fr_1fr_1.2fr] bg-secondary/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:grid">
          <span>报错 / 现象</span>
          <span>真正原因</span>
          <span>怎么修</span>
        </div>
        {pitfalls.map((p, i) => (
          <div
            key={i}
            className="grid gap-1.5 border-t border-border px-4 py-3.5 text-sm leading-relaxed sm:grid-cols-[1.1fr_1fr_1.2fr] sm:gap-4"
          >
            <code className="break-words font-mono text-[13px] text-destructive">{p.error}</code>
            <p className="text-foreground/85">{p.cause}</p>
            <p className="text-muted-foreground">{p.fix}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
