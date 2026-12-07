import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Award, CheckCircle2, Clock, Search, Trophy } from "lucide-react";
import { ALL_CHAPTERS, STAGES, chaptersByStage } from "@/content";
import type { StageId } from "@/content/types";
import { isQuizPassed, useLearning } from "@/lib/learningStore";
import { SearchInput } from "@/components/SearchInput";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/learning")({
  component: LearningPage,
  validateSearch: (search: Record<string, unknown>): { stage?: StageId } => ({
    stage: STAGES.some((s) => s.id === search.stage) ? (search.stage as StageId) : undefined,
  }),
});

function LearningPage() {
  const { stage: stageFilter } = Route.useSearch();
  const { state } = useLearning();
  const [query, setQuery] = useState("");

  const doneCount = Object.keys(state.completed).length;
  const percent = Math.round((doneCount / ALL_CHAPTERS.length) * 100);
  const passedCount = ALL_CHAPTERS.filter((c) => isQuizPassed(state.quizzes[c.id])).length;

  const q = query.trim().toLowerCase();
  const match = (title: string, subtitle: string, tags: string[]) =>
    !q || `${title} ${subtitle} ${tags.join(" ")}`.toLowerCase().includes(q);

  const visibleStages = STAGES.filter(
    (s) =>
      (!stageFilter || s.id === stageFilter) &&
      chaptersByStage(s.id).some((c) => match(c.title, c.subtitle, c.tags))
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Learning Path</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">学习路径总览</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          五个阶段 {ALL_CHAPTERS.length} 节课，可顺序学习，也可按需跳转。完成状态与测验成绩自动保存在本机。
        </p>
      </header>

      {/* 进度条 */}
      <div className="paper-edge mb-8 rounded-xl bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={16} className="text-success" /> 已完成 {doneCount}/{ALL_CHAPTERS.length}
            </span>
            <span className="flex items-center gap-1.5">
              <Trophy size={16} className="text-energy" /> 测验通过 {passedCount}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={16} className="text-muted-foreground" /> 约{" "}
              {Math.max(0, Math.round(ALL_CHAPTERS.filter((c) => !state.completed[c.id]).reduce((s, c) => s + c.minutes, 0) / 60))}{" "}
              小时剩余
            </span>
          </div>
          <span className="font-mono text-2xl font-bold text-primary">{percent}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-energy transition-all duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* 阶段筛选 + 搜索 */}
      <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          <Link
            to="/learning"
            search={{}}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              !stageFilter
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:border-primary/50"
            )}
          >
            全部阶段
          </Link>
          {STAGES.map((s) => (
            <Link
              key={s.id}
              to="/learning"
              search={{ stage: s.id }}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                stageFilter === s.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:border-primary/50"
              )}
            >
              {s.name}
            </Link>
          ))}
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="搜索章节，如 RAG、安全"
          className="md:ml-auto md:w-72"
        />
      </div>

      {visibleStages.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <Search size={28} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            没有找到与「{query}」相关的章节，试试「工具」「记忆」「评估」。
          </p>
        </div>
      )}

      {visibleStages.map((stage) => {
        const chapters = chaptersByStage(stage.id).filter((c) =>
          match(c.title, c.subtitle, c.tags)
        );
        const stageDone = chapters.filter((c) => state.completed[c.id]).length;
        return (
          <section key={stage.id} className="mb-12">
            <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-display text-2xl font-bold">{stage.name}</h2>
              <span className="font-mono text-xs uppercase tracking-wider text-primary">
                {stage.en}
              </span>
              <span className="text-xs text-muted-foreground">
                {stageDone}/{chapters.length} 已完成 · {stage.description}
              </span>
            </div>
            <div className="grid gap-3">
              {chapters.map((c) => {
                const done = Boolean(state.completed[c.id]);
                const quiz = state.quizzes[c.id];
                const passed = isQuizPassed(quiz);
                return (
                  <Link
                    key={c.id}
                    to="/learning/$chapterId"
                    params={{ chapterId: c.id }}
                    className="card-lift group flex items-center gap-4 rounded-lg border border-border bg-card px-4 py-4 sm:px-5"
                  >
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-md font-mono text-sm font-bold",
                        done ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {done ? <CheckCircle2 size={18} /> : String(c.order).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-semibold group-hover:text-primary">{c.title}</h3>
                        {passed && (
                          <span className="flex items-center gap-1 rounded-full bg-energy/20 px-2 py-0.5 text-[11px] font-medium text-energy-foreground">
                            <Award size={11} /> 已通过 {quiz?.best}/{quiz?.total}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{c.subtitle}</p>
                    </div>
                    <div className="hidden shrink-0 items-center gap-3 sm:flex">
                      {c.tags.slice(0, 2).map((t) => (
                        <span key={t} className="rounded bg-accent px-2 py-0.5 text-[11px] text-accent-foreground">
                          {t}
                        </span>
                      ))}
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock size={12} /> {c.minutes} 分钟
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
