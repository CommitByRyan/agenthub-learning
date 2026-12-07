import { useState } from "react";
import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  KeyRound,
  Lightbulb,
  ListTree,
  StickyNote,
  Trash2,
} from "lucide-react";
import { ALL_CHAPTERS, STAGES, adjacentChapters, chapterById } from "@/content";
import { CodeBlock } from "@/components/CodeBlock";
import { QuizRunner } from "@/components/QuizRunner";
import { ExplainBox } from "@/components/ExplainBox";
import {
  ChecklistBlock,
  ExperimentBlock,
  PitfallTable,
  RefsList,
  RunnableBlock,
} from "@/components/ChapterEnrich";
import { isQuizPassed, useLearning } from "@/lib/learningStore";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/learning_/$chapterId")({
  component: ChapterPage,
  loader: ({ params }) => {
    if (!chapterById(params.chapterId)) {
      throw redirect({ to: "/learning" });
    }
    return null;
  },
});

function ChapterPage() {
  const { chapterId } = Route.useParams();
  const chapter = chapterById(chapterId)!;
  const { state, complete, reopen, addNote, deleteNote } = useLearning();
  const { prev, next } = adjacentChapters(chapterId);
  const stage = STAGES.find((s) => s.id === chapter.stage)!;
  const done = Boolean(state.completed[chapterId]);
  const quiz = state.quizzes[chapterId];
  const notes = state.notes.filter((n) => n.chapterId === chapterId);
  const [noteDraft, setNoteDraft] = useState("");

  const stageChapters = ALL_CHAPTERS.filter((c) => c.stage === chapter.stage);
  const outline = chapter.sections.map((s) => s.heading);

  const saveNote = () => {
    const text = noteDraft.trim();
    if (!text) return;
    addNote(chapterId, text);
    setNoteDraft("");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_248px]">
        <article className="min-w-0">
          {/* 面包屑与标题 */}
          <div className="mb-6">
            <Link
              to="/learning"
              search={{}}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft size={14} /> 学习路径
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-primary px-2.5 py-1 font-medium text-primary-foreground">
                {stage.name}
              </span>
              <span className="font-mono text-muted-foreground">
                第 {String(chapter.order).padStart(2, "0")} 节 / {ALL_CHAPTERS.length}
              </span>
              {done && (
                <span className="flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 font-medium text-success">
                  <CheckCircle2 size={12} /> 已完成
                </span>
              )}
              {isQuizPassed(quiz) && (
                <span className="rounded-full bg-energy/20 px-2.5 py-1 font-medium text-energy-foreground">
                  小测最佳 {quiz!.best}/{quiz!.total}
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-3xl font-black leading-tight sm:text-4xl">
              {chapter.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">{chapter.subtitle}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {chapter.tags.map((t) => (
                <span key={t} className="rounded bg-accent px-2 py-0.5 text-xs text-accent-foreground">
                  # {t}
                </span>
              ))}
            </div>
          </div>

          {/* 正文小节 */}
          <div className="space-y-12">
            {chapter.sections.map((sec, i) => (
              <section key={`${sec.heading}-${i}`} id={`sec-${i}`} className="reveal">
                <h2 className="font-display text-2xl font-bold">
                  <span className="mr-2 font-mono text-base font-normal text-primary/50">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, pi) => (
                  <p key={pi} className="mt-4 leading-[1.85] text-foreground/90">
                    {p}
                  </p>
                ))}
                {sec.list && (
                  <ul className="mt-4 space-y-2 border-l-2 border-primary/25 pl-4">
                    {sec.list.map((li, li_i) => (
                      <li key={li_i} className="flex gap-2 text-[15px] leading-relaxed">
                        <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-energy" />
                        <span>{li}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {sec.codes?.map((c, ci) => (
                  <CodeBlock key={ci} sample={c} className="reveal mt-6" />
                ))}
                {sec.callout && <Callout callout={sec.callout} />}
              </section>
            ))}
          </div>

          {/* 相关术语 */}
          {chapter.terms.length > 0 && (
            <div className="mt-12 rounded-xl border border-border bg-card p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <BookMarked size={15} className="text-primary" /> 本课相关术语
              </p>
              <div className="flex flex-wrap gap-2">
                {chapter.terms.map((t) => (
                  <Link
                    key={t}
                    to="/glossary"
                    search={{ q: t }}
                    className="rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    {t}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* ① 一手资料精读 */}
          {chapter.refs && chapter.refs.length > 0 && <RefsList refs={chapter.refs} />}

          {/* ② 可运行最小项目 */}
          {chapter.runnable && <RunnableBlock runnable={chapter.runnable} />}

          {/* ③ 实测实验 */}
          {chapter.experiment && <ExperimentBlock experiment={chapter.experiment} chapterId={chapterId} />}

          {/* ④ 验收清单 */}
          {chapter.checklist && chapter.checklist.length > 0 && (
            <ChecklistBlock chapterId={chapterId} items={chapter.checklist} />
          )}

          {/* ⑤ 踩坑对照表 */}
          {chapter.pitfalls && chapter.pitfalls.length > 0 && <PitfallTable pitfalls={chapter.pitfalls} />}

          {/* ⑥ 随堂小测（含扩展题） */}
          <div className="mt-12">
            <QuizRunner chapterId={chapterId} questions={chapter.quiz} bestScore={quiz?.best} />
          </div>

          {/* ⑦ 用自己的话解释 + AI 批改 */}
          <ExplainBox chapterId={chapterId} title={chapter.title} outline={outline} />

          {/* 笔记 */}
          <section className="paper-edge mt-8 rounded-xl bg-card p-6">
            <h3 className="mb-4 flex items-center gap-2 font-display text-xl">
              <StickyNote size={18} className="text-primary" /> 本课笔记
            </h3>
            <div className="flex flex-col gap-2 sm:flex-row">
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={2}
                placeholder="记下你的理解、疑问或待验证的想法…"
                className="min-h-[64px] flex-1 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={saveNote}
                disabled={!noteDraft.trim()}
                className="h-10 shrink-0 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 sm:self-start sm:mt-1"
              >
                保存笔记
              </button>
            </div>
            {notes.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {notes.map((n) => (
                  <li
                    key={n.id}
                    className="group flex items-start gap-3 rounded-md border border-border bg-secondary/40 p-3"
                  >
                    <p className="flex-1 whitespace-pre-line text-sm leading-relaxed">{n.text}</p>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(n.updatedAt).toLocaleDateString("zh-CN")}
                      </p>
                      <button
                        type="button"
                        onClick={() => deleteNote(n.id)}
                        className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 size={11} /> 删除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">还没有笔记，写下第一条理解吧。</p>
            )}
          </section>

          {/* 底部导航 */}
          <div className="mt-10 flex flex-col gap-3 border-t border-border pt-8 sm:flex-row sm:items-center">
            {prev ? (
              <Link
                to="/learning/$chapterId"
                params={{ chapterId: prev.id }}
                className="flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm transition-colors hover:bg-accent"
              >
                <ArrowLeft size={14} /> 上一章
              </Link>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => (done ? reopen(chapterId) : complete(chapterId))}
              className={cn(
                "flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium transition-all hover:-translate-y-0.5",
                done
                  ? "border border-border text-muted-foreground hover:bg-accent"
                  : "bg-success text-success-foreground shadow-lg shadow-success/20"
              )}
            >
              <CheckCircle2 size={15} />
              {done ? "取消完成标记" : "标记本节已完成"}
            </button>
            {next && (
              <Link
                to="/learning/$chapterId"
                params={{ chapterId: next.id }}
                onClick={() => !done && complete(chapterId)}
                className="group flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:-translate-y-0.5 sm:ml-auto"
              >
                {done ? "下一章" : "完成并进入下一章"}
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </article>

        {/* 侧栏：本阶段目录 */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <ListTree size={13} /> {stage.name}目录
            </p>
            <ol className="space-y-1 border-l border-border">
              {stageChapters.map((c) => {
                const active = c.id === chapterId;
                const cDone = Boolean(state.completed[c.id]);
                return (
                  <li key={c.id}>
                    <Link
                      to="/learning/$chapterId"
                      params={{ chapterId: c.id }}
                      className={cn(
                        "-ml-px flex items-start gap-2 border-l-2 py-1.5 pl-3 text-[13px] leading-snug transition-colors",
                        active
                          ? "border-primary font-medium text-primary"
                          : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                      )}
                    >
                      <span className="font-mono text-[11px] opacity-60">{c.order}</span>
                      <span className="flex-1">{c.title}</span>
                      {cDone && <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-success" />}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Callout({
  callout,
}: {
  callout: { type: "key" | "pitfall" | "tip"; title?: string; text: string };
}) {
  const map = {
    key: { Icon: KeyRound, label: "关键要点", cls: "border-primary/35 bg-primary/5 text-foreground" },
    pitfall: {
      Icon: AlertTriangle,
      label: "常见坑",
      cls: "border-destructive/35 bg-destructive/5 text-foreground",
    },
    tip: {
      Icon: Lightbulb,
      label: "动手建议",
      cls: "border-energy/45 bg-energy/10 text-foreground",
    },
  } as const;
  const { Icon, label, cls } = map[callout.type];
  return (
    <div className={cn("mt-6 flex gap-3 rounded-lg border-l-2 p-4", cls)}>
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden />
      <div>
        <p className="text-sm font-semibold">{callout.title ?? label}</p>
        <p className="mt-1 text-sm leading-relaxed">{callout.text}</p>
      </div>
    </div>
  );
}
