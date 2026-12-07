import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { chapterById } from "@/content";
import type { QuizQuestion } from "@/content/types";
import {
  REVIEW_INTERVALS,
  dueReviews,
  useLearning,
  type ReviewItem,
} from "@/lib/learningStore";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/review")({
  component: ReviewPage,
});

const TYPE_LABEL: Record<string, string> = {
  single: "单选",
  multi: "多选",
  fill: "填空",
  scene: "场景判断",
};

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, "");
}

function isCorrect(q: QuizQuestion, picked: number[] | string): boolean {
  const type = q.type ?? "single";
  if (type === "fill") {
    const answers = String(q.answer).split("|").map(normalize);
    return answers.includes(normalize(String(picked)));
  }
  const sel = (picked as number[]).slice().sort((a, b) => a - b);
  if (type === "multi") {
    const ans = (Array.isArray(q.answer) ? q.answer : [q.answer as number]).slice().sort((a, b) => a - b);
    return sel.length === ans.length && sel.every((v, i) => v === ans[i]);
  }
  return sel.length === 1 && sel[0] === (typeof q.answer === "number" ? q.answer : Number(q.answer));
}

function ReviewCard({ item }: { item: ReviewItem }) {
  const { reviewAnswer } = useLearning();
  const chapter = chapterById(item.chapterId);
  const question = chapter?.quiz.find((q) => q.id === item.questionId);
  const [picked, setPicked] = useState<number[]>([]);
  const [fill, setFill] = useState("");
  const [verdict, setVerdict] = useState<null | { correct: boolean; nextDays: number }>(null);

  if (!chapter || !question) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/50 p-5 text-sm text-muted-foreground">
        题目已更新，跳过（{item.entryId}）
      </div>
    );
  }

  const type = question.type ?? "single";
  const options = question.options ?? [];

  const togglePick = (i: number) => {
    if (verdict) return;
    if (type === "multi") {
      setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
    } else {
      setPicked([i]);
    }
  };

  const canSubmit =
    type === "fill" ? fill.trim().length > 0 : picked.length > 0 && (type !== "multi" || picked.length >= 1);

  const submit = () => {
    if (verdict || !canSubmit) return;
    const ok = isCorrect(question, type === "fill" ? fill : picked);
    // 升档后的下一次间隔：答对 box+1；已是最高档则毕业
    const nextBox = Math.min((item.box ?? 0) + (ok ? 1 : -item.box), REVIEW_INTERVALS.length - 1);
    const nextDays = ok ? (item.box >= REVIEW_INTERVALS.length - 1 ? 0 : REVIEW_INTERVALS[Math.min(item.box + 1, REVIEW_INTERVALS.length - 1)]) : 1;
    void nextBox;
    setVerdict({ correct: ok, nextDays });
    reviewAnswer(item.entryId, item.chapterId, item.questionId, ok);
    window.setTimeout(() => {
      document.getElementById("review-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 900);
  };

  return (
    <div
      className={cn(
        "reveal rounded-xl border bg-card p-5 transition-colors",
        verdict?.correct ? "border-success/50 bg-success/5" : verdict ? "border-destructive/40" : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Link
          to="/learning/$chapterId"
          params={{ chapterId: chapter.id }}
          className="font-medium text-primary hover:underline"
        >
          第 {String(chapter.order).padStart(2, "0")} 课《{chapter.title}》
        </Link>
        <span className="rounded bg-accent px-1.5 py-0.5 text-accent-foreground">
          {TYPE_LABEL[type]}
        </span>
        <span className="text-muted-foreground">
          错 {item.lapses} 次 · 当前 {REVIEW_INTERVALS[item.box] ?? 1} 天档
        </span>
        <Link
          to="/learning/$chapterId"
          params={{ chapterId: chapter.id }}
          className="ml-auto text-muted-foreground transition-colors hover:text-primary"
        >
          回课文 →
        </Link>
      </div>

      <p className="mt-3 text-[15px] font-medium leading-relaxed">{question.prompt}</p>

      {type === "fill" ? (
        <input
          value={fill}
          onChange={(e) => setFill(e.target.value)}
          disabled={Boolean(verdict)}
          placeholder="填写你的答案…"
          className="mt-4 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />
      ) : (
        <ul className="mt-4 space-y-2">
          {options.map((op, i) => {
            const on = picked.includes(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => togglePick(i)}
                  disabled={Boolean(verdict)}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                    on ? "border-primary bg-primary/5" : "border-border hover:bg-accent",
                    verdict && "cursor-default opacity-90"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center border text-[10px]",
                      type === "multi" ? "rounded-sm" : "rounded-full",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
                    )}
                  >
                    {on ? "✓" : ""}
                  </span>
                  <span>{op}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!verdict ? (
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-transform enabled:hover:-translate-y-0.5 disabled:opacity-40"
        >
          <CheckCircle2 size={14} /> 确认作答
        </button>
      ) : verdict.correct ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
          <CheckCircle2 size={15} />
          {verdict.nextDays > 0 ? `答对了！下次 ${verdict.nextDays} 天后再见` : "已毕业，不再回流 🎉"}
        </p>
      ) : (
        <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3">
          <p className="flex items-center gap-2 text-sm font-medium text-destructive">
            <XCircle size={15} /> 又错了——已重新排入 1 天后
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground/80">{question.explain}</p>
        </div>
      )}
    </div>
  );
}

function ReviewPage() {
  const { state } = useLearning();
  const due = useMemo(() => dueReviews(state), [state]);
  const queued = Object.values(state.review).filter((r) => !r.graduated).length;
  const graduated = Object.values(state.review).filter((r) => r.graduated).length;

  return (
    <div id="review-top" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Spaced Repetition</p>
        <h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">今日复习</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          小测答错的题会按 1 / 3 / 7 / 21 天的间隔自动回流。到期就练，连续答对逐级升档，21
          天档再答对即毕业——用最少的时间把薄弱点钉牢。
        </p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-sm">
          <RotateCcw size={14} className="text-primary" />
          今天有 <strong className="font-semibold text-primary">{due.length}</strong> 道待复习 · 队列中{" "}
          {queued} 道 · 已毕业 {graduated} 道
        </p>
      </header>

      {due.length === 0 ? (
        <div className="reveal paper-edge rounded-xl border border-border bg-card p-10 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 size={26} />
          </span>
          <p className="mt-4 font-display text-xl font-bold">今天的复习清完了，明天见</p>
          <p className="mt-2 text-sm text-muted-foreground">
            没有到期的错题。继续学新课，答错时它们会自动回到这里。
          </p>
          <Link
            to="/learning"
            search={{}}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            去继续学习 <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {due.map((item) => (
            <ReviewCard key={`${item.entryId}-${item.lastAt}`} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
