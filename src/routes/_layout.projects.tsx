import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Circle, Flag, Link2, Target } from "lucide-react";
import { PROJECTS } from "@/content/projects";
import { chapterById, PROJECTS_BANNER_URL } from "@/content";
import { useLearning } from "@/lib/learningStore";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/projects")({
  component: ProjectsPage,
});

const DIFF_STYLE: Record<string, string> = {
  入门: "bg-success/15 text-success",
  进阶: "bg-primary/10 text-primary",
  挑战: "bg-energy/20 text-energy-foreground",
};

function ProjectsPage() {
  const { state, toggleStep } = useLearning();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Practice</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">实战项目</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          三个由易到难的 Agent 项目，每个都给出前置课程、可勾选的分步清单与验收标准。打卡进度保存在本机。
        </p>
      </header>

      <img
        src={PROJECTS_BANNER_URL}
        alt="三个浮动的应用窗口围绕一个小机器人搭建积木，象征动手构建 Agent 项目"
        className="reveal mb-10 w-full rounded-xl border border-border object-cover"
      />

      <div className="space-y-8">
        {PROJECTS.map((p, idx) => {
          const doneSteps = state.projectSteps[p.id] ?? [];
          const percent = Math.round((doneSteps.length / p.steps.length) * 100);
          return (
            <section
              key={p.id}
              className="paper-edge reveal overflow-hidden rounded-xl bg-card"
              data-reveal-delay={String(idx * 90)}
            >
              <div className="border-b border-border bg-secondary/40 px-6 py-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-3xl font-black text-primary/25">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-xl font-bold sm:text-2xl">{p.title}</h2>
                    <span
                      className={cn(
                        "mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-medium",
                        DIFF_STYLE[p.difficulty]
                      )}
                    >
                      难度 · {p.difficulty}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-2xl font-bold text-primary">{percent}%</p>
                    <p className="text-[11px] text-muted-foreground">
                      {doneSteps.length}/{p.steps.length} 步
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.summary}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border/60">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-energy transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-6 p-6 lg:grid-cols-[1.4fr_1fr]">
                <div>
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 size={15} className="text-primary" /> 分步实现清单
                  </p>
                  <ol className="space-y-2">
                    {p.steps.map((s, si) => {
                      const checked = doneSteps.includes(s.id);
                      return (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => toggleStep(p.id, s.id)}
                            className={cn(
                              "flex w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                              checked
                                ? "border-success/40 bg-success/5 text-muted-foreground"
                                : "border-border hover:border-primary/40 hover:bg-accent/50"
                            )}
                          >
                            {checked ? (
                              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" />
                            ) : (
                              <Circle size={16} className="mt-0.5 shrink-0 text-muted-foreground/50" />
                            )}
                            <span className={cn(checked && "line-through")}>
                              <span className="mr-1.5 font-mono text-xs opacity-60">
                                {si + 1}.
                              </span>
                              {s.text}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="space-y-5">
                  <div>
                    <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <Link2 size={15} className="text-primary" /> 前置课程
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {p.prerequisites.map((id) => {
                        const c = chapterById(id);
                        if (!c) return null;
                        return (
                          <Link
                            key={id}
                            to="/learning/$chapterId"
                            params={{ chapterId: id }}
                            className="rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                          >
                            {c.order}. {c.title}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <Target size={15} className="text-primary" /> 验收标准
                    </p>
                    <ul className="space-y-2">
                      {p.acceptance.map((a) => (
                        <li key={a} className="flex gap-2 text-[13px] leading-relaxed">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-energy" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {percent === 100 && (
                <div className="flex items-center gap-2 border-t border-border bg-success/10 px-6 py-4 text-sm font-medium text-success">
                  <Flag size={16} /> 全部步骤已打卡完成，对照验收标准自查一遍即可结项。
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
