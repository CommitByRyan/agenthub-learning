import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  Flame,
  Pencil,
  StickyNote,
  Trash2,
  Trophy,
} from "lucide-react";
import { ALL_CHAPTERS, STAGES, chapterById } from "@/content";
import { isQuizPassed, useLearning } from "@/lib/learningStore";
import { WeeklyReport } from "@/components/WeeklyReport";
import { useAuth } from "@/lib/auth";
import { openAuthModal } from "@/components/AuthModal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/me")({
  component: MePage,
});

function MePage() {
  const { state, updateNote, deleteNote, reopen } = useLearning();
  const { signedIn, username, user } = useAuth();
  const accountLabel =
    user?.email && !user.email.endsWith("@meoo.local") ? user.email : username;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [tab, setTab] = useState<"progress" | "notes" | "quizzes" | "weekly">("progress");

  const doneCount = Object.keys(state.completed).length;
  const percent = Math.round((doneCount / ALL_CHAPTERS.length) * 100);
  const quizList = Object.values(state.quizzes);
  const passedCount = ALL_CHAPTERS.filter((c) => isQuizPassed(state.quizzes[c.id])).length;
  const avgScore =
    quizList.length > 0
      ? Math.round(
          (quizList.reduce((s, q) => s + (q.total ? q.best / q.total : 0), 0) / quizList.length) *
            100
        )
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">My Learning</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">我的学习</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {signedIn
            ? `当前账号：${accountLabel} · 进度、笔记与测验已开启云端同步，换设备登录后自动找回。`
            : "进度、笔记与测验记录保存在当前浏览器中；登录后可跨设备云端同步。"}
        </p>
        {!signedIn && (
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            <Cloud size={14} /> 登录开启云同步
          </button>
        )}
      </header>

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          Icon={BookOpen}
          value={`${doneCount}/${ALL_CHAPTERS.length}`}
          label="已完成章节"
          accent="text-primary"
        />
        <StatCard
          Icon={Trophy}
          value={`${passedCount}`}
          label="小测通过章节"
          accent="text-energy-foreground"
        />
        <StatCard Icon={Award} value={`${avgScore}%`} label="测验平均最佳分" accent="text-success" />
        <StatCard
          Icon={Flame}
          value={`${state.streak.count} 天`}
          label="连续学习"
          accent="text-destructive"
        />
      </div>

      <div className="mb-6 flex gap-2 border-b border-border">
        {(
          [
            ["progress", "学习进度"],
            ["notes", `笔记 (${state.notes.length})`],
            ["quizzes", `测验记录 (${quizList.length})`],
            ["weekly", "学习周报"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              tab === key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "progress" && (
        <div className="space-y-4">
          {STAGES.map((stage) => {
            const chapters = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
            const done = chapters.filter((c) => state.completed[c.id]).length;
            const p = Math.round((done / chapters.length) * 100);
            return (
              <div key={stage.id} className="paper-edge rounded-lg bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h2 className="font-display text-lg font-bold">{stage.name}</h2>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {stage.en}
                    </span>
                  </div>
                  <span className="font-mono text-sm text-primary">{p}%</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-energy transition-all duration-700"
                    style={{ width: `${p}%` }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {chapters.map((c) => {
                    const isDone = Boolean(state.completed[c.id]);
                    return (
                      <Link
                        key={c.id}
                        to="/learning/$chapterId"
                        params={{ chapterId: c.id }}
                        title={c.title}
                        className={cn(
                          "rounded px-2 py-1 text-[11px] transition-colors",
                          isDone
                            ? "bg-success/15 text-success"
                            : "bg-secondary text-muted-foreground hover:bg-accent"
                        )}
                      >
                        {c.order}. {c.title.slice(0, 12)}
                        {c.title.length > 12 ? "…" : ""}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {doneCount === 0 && (
            <div className="rounded-xl border border-dashed border-border p-10 text-center">
              <p className="text-sm text-muted-foreground">还没有任何学习记录。</p>
              <Link
                to="/learning"
                search={{}}
                className="mt-3 inline-block rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                开始第 1 课
              </Link>
            </div>
          )}
        </div>
      )}

      {tab === "notes" && (
        <div className="space-y-3">
          {state.notes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
              <StickyNote size={26} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                还没有笔记。到任意课文底部的「本课笔记」写下第一条。
              </p>
            </div>
          ) : (
            state.notes.map((n) => {
              const c = chapterById(n.chapterId);
              return (
                <div key={n.id} className="paper-edge rounded-lg bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to="/learning/$chapterId"
                      params={{ chapterId: n.chapterId }}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      {c ? `${c.order}. ${c.title}` : "已下线章节"}
                    </Link>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {new Date(n.updatedAt).toLocaleString("zh-CN")}
                    </span>
                  </div>
                  {editingId === n.id ? (
                    <div className="mt-2">
                      <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={3}
                        className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          disabled={!draft.trim()}
                          onClick={() => {
                            updateNote(n.id, draft.trim());
                            setEditingId(null);
                          }}
                          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-40"
                        >
                          保存修改
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-md border border-border px-3 py-1.5 text-xs transition-colors hover:bg-accent"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{n.text}</p>
                  )}
                  {editingId !== n.id && (
                    <div className="mt-3 flex gap-3 border-t border-dashed border-border pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(n.id);
                          setDraft(n.text);
                        }}
                        className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
                      >
                        <Pencil size={12} /> 编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNote(n.id)}
                        className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
                      >
                        <Trash2 size={12} /> 删除
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "quizzes" && (
        <div className="space-y-3">
          {quizList.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
              <Trophy size={26} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground">还没有测验记录，去课文底部做一套题。</p>
            </div>
          ) : (
            <>
              <div className="paper-edge overflow-hidden rounded-lg bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">章节</th>
                      <th className="px-4 py-2.5 font-medium">最佳</th>
                      <th className="hidden px-4 py-2.5 font-medium sm:table-cell">最近</th>
                      <th className="hidden px-4 py-2.5 font-medium sm:table-cell">尝试</th>
                      <th className="px-4 py-2.5 font-medium">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizList
                      .slice()
                      .sort((a, b) => a.chapterId.localeCompare(b.chapterId))
                      .map((q) => {
                        const c = chapterById(q.chapterId);
                        const passed = isQuizPassed(q);
                        return (
                          <tr key={q.chapterId} className="border-t border-border">
                            <td className="px-4 py-3">
                              <Link
                                to="/learning/$chapterId"
                                params={{ chapterId: q.chapterId }}
                                className="hover:text-primary"
                              >
                                {c ? c.title : q.chapterId}
                              </Link>
                            </td>
                            <td className="px-4 py-3 font-mono">
                              {q.best}/{q.total}
                            </td>
                            <td className="hidden px-4 py-3 font-mono text-muted-foreground sm:table-cell">
                              {q.lastScore}/{q.total}
                            </td>
                            <td className="hidden px-4 py-3 font-mono text-muted-foreground sm:table-cell">
                              {q.attempts}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                                  passed
                                    ? "bg-success/15 text-success"
                                    : "bg-destructive/10 text-destructive"
                                )}
                              >
                                {passed ? "已通过" : "未通过"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock size={12} /> 总体进度 {percent}% ·
                <button
                  type="button"
                  onClick={() => ALL_CHAPTERS.forEach((c) => state.completed[c.id] && reopen(c.id))}
                  className="link-underline text-primary disabled:opacity-40"
                  disabled={doneCount === 0}
                >
                  重置全部完成标记
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "weekly" && (
        <div className="space-y-4">
          <WeeklyReport />
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/review"
              search={{}}
              className="card-lift rounded-xl border border-border bg-card p-5"
            >
              <p className="font-display text-lg font-bold">复习队列</p>
              <p className="mt-1 text-sm text-muted-foreground">
                答错的题按 1 / 3 / 7 / 21 天自动回流，今天到期 {Object.values(state.review).filter((r) => !r.graduated).length} 道在队列中。
              </p>
            </Link>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="font-display text-lg font-bold">解释批改记录</p>
              <p className="mt-1 text-sm text-muted-foreground">
                「用自己的话解释」共 {state.explains.length} 篇{state.explains.length > 0 ? `，最近一篇：${state.explains[0].prompt}` : "。去课文底部试试。"}
              </p>
            </div>
          </div>
        </div>
      )}

      {doneCount > 0 && tab !== "quizzes" && tab !== "weekly" && (
        <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 size={13} className="text-success" />
          继续保持，累计学习时长已达 {Math.round(ALL_CHAPTERS.filter((c) => state.completed[c.id]).reduce((s, c) => s + c.minutes, 0))} 分钟。
        </p>
      )}
    </div>
  );
}

function StatCard({
  Icon,
  value,
  label,
  accent,
}: {
  Icon: typeof BookOpen;
  value: string;
  label: string;
  accent: string;
}) {
  return (
    <div className="card-lift paper-edge rounded-lg bg-card p-4">
      <Icon size={18} className={accent} />
      <p className="mt-2 font-display text-2xl font-black">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
