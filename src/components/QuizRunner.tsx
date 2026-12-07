// 随堂小测：支持单选 / 多选 / 填空 / 场景判断四种题型，提交后逐题回写明细（错题进复习队列）
import { useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { QuizQuestion, QuizType } from "@/content/types";
import { useLearning } from "@/lib/learningStore";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<QuizType, string> = {
  single: "单选",
  multi: "多选",
  fill: "填空",
  scene: "场景判断",
};

type Answer = number | number[] | string;

function toHalf(s: string): string {
  return s
    .replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, " ");
}

function normalizeFill(s: string): string {
  return toHalf(s).trim().toLowerCase().replace(/\s+/g, " ");
}

function isCorrect(q: QuizQuestion, ans: Answer | undefined): boolean {
  const type: QuizType = q.type ?? "single";
  if (ans === undefined) return false;
  if (type === "fill") {
    const input = normalizeFill(String(ans));
    if (!input) return false;
    const accepted = String(q.answer)
      .split("|")
      .map((a) => normalizeFill(a))
      .filter(Boolean);
    return accepted.includes(input);
  }
  if (type === "multi") {
    const correct = (q.answer as number[]).slice().sort().join(",");
    const picked = Array.isArray(ans) ? (ans as number[]).slice().sort().join(",") : "";
    return !!picked && picked === correct;
  }
  return ans === q.answer;
}

export function QuizRunner({
  chapterId,
  questions,
  bestScore,
}: {
  chapterId: string;
  questions: QuizQuestion[];
  bestScore?: number;
}) {
  const { recordQuizAnswers } = useLearning();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [submitted, setSubmitted] = useState(false);

  const details = useMemo(
    () => questions.map((q) => ({ questionId: q.id, correct: isCorrect(q, answers[q.id]) })),
    [questions, answers]
  );
  const score = submitted ? details.filter((d) => d.correct).length : 0;
  const total = questions.length;
  const allAnswered = questions.every((q) => {
    const a = answers[q.id];
    if (a === undefined) return false;
    if ((q.type ?? "single") === "fill") return String(a).trim().length > 0;
    if ((q.type ?? "single") === "multi") return Array.isArray(a) && a.length > 0;
    return true;
  });

  const submit = () => {
    if (!allAnswered) return;
    const ds = questions.map((q) => ({ questionId: q.id, correct: isCorrect(q, answers[q.id]) }));
    recordQuizAnswers(chapterId, ds);
    setSubmitted(true);
  };

  const reset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const pickSingle = (qid: string, idx: number) => {
    if (submitted) return;
    setAnswers((s) => ({ ...s, [qid]: idx }));
  };

  const toggleMulti = (qid: string, idx: number) => {
    if (submitted) return;
    setAnswers((s) => {
      const cur = Array.isArray(s[qid]) ? [...(s[qid] as number[])] : [];
      const i = cur.indexOf(idx);
      if (i >= 0) cur.splice(i, 1);
      else cur.push(idx);
      return { ...s, [qid]: cur };
    });
  };

  if (total === 0) return null;

  return (
    <section className="paper-edge rounded-xl bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl font-bold">随堂小测</h3>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {bestScore !== undefined && <span>历史最佳 {bestScore}/{total}</span>}
          {submitted && (
            <span
              className={cn(
                "rounded-full px-2.5 py-1 font-medium",
                score / total >= 0.6 ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"
              )}
            >
              本次 {score}/{total}
            </span>
          )}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        答错的题会自动进入复习队列，按 1/3/7/21 天间隔回流。
      </p>

      <ol className="mt-5 space-y-6">
        {questions.map((q, qi) => {
          const type: QuizType = q.type ?? "single";
          const options = q.options ?? [];
          const ans = answers[q.id];
          const right = submitted && isCorrect(q, ans);
          return (
            <li key={q.id} className="rounded-lg border border-border/70 bg-background/60 p-4">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0 rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-foreground">
                  {TYPE_LABEL[type]}
                </span>
                <p className="text-[15px] font-medium leading-relaxed">
                  {qi + 1}. {q.prompt}
                </p>
                {submitted && (
                  <span className="ml-auto shrink-0">
                    {right ? (
                      <CheckCircle2 size={16} className="text-success" />
                    ) : (
                      <XCircle size={16} className="text-destructive" />
                    )}
                  </span>
                )}
              </div>

              {(type === "single" || type === "scene") && (
                <div className="mt-3 grid gap-2">
                  {options.map((opt, oi) => {
                    const picked = ans === oi;
                    const isAnswer = q.answer === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => pickSingle(q.id, oi)}
                        disabled={submitted}
                        className={cn(
                          "flex items-start gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                          submitted && isAnswer
                            ? "border-success/60 bg-success/10"
                            : submitted && picked
                              ? "border-destructive/50 bg-destructive/5"
                              : picked
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/40 hover:bg-accent/50"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px]",
                            picked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
                          )}
                        >
                          {String.fromCharCode(65 + oi)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {type === "multi" && (
                <div className="mt-3 grid gap-2">
                  {options.map((opt, oi) => {
                    const picked = Array.isArray(ans) && ans.includes(oi);
                    const isAnswer = Array.isArray(q.answer) && q.answer.includes(oi);
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => toggleMulti(q.id, oi)}
                        disabled={submitted}
                        className={cn(
                          "flex items-start gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                          submitted && isAnswer
                            ? "border-success/60 bg-success/10"
                            : submitted && picked
                              ? "border-destructive/50 bg-destructive/5"
                              : picked
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/40 hover:bg-accent/50"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border text-[10px]",
                            picked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
                          )}
                        >
                          {picked ? "✓" : ""}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                  <p className="text-[11px] text-muted-foreground">多选题需全部选对才算得分。</p>
                </div>
              )}

              {type === "fill" && (
                <input
                  value={typeof ans === "string" ? ans : ""}
                  onChange={(e) => !submitted && setAnswers((s) => ({ ...s, [q.id]: e.target.value }))}
                  disabled={submitted}
                  placeholder="输入你的答案…"
                  className="mt-3 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-70"
                />
              )}

              {submitted && (
                <div
                  className={cn(
                    "mt-3 rounded-md border-l-2 px-3 py-2 text-[13px] leading-relaxed",
                    right ? "border-success/60 bg-success/5" : "border-energy/70 bg-energy/10"
                  )}
                >
                  {!right && (
                    <p className="mb-1 font-medium">
                      参考答案：
                      {type === "fill"
                        ? String(q.answer).split("|").join(" / ")
                        : type === "multi"
                          ? (q.answer as number[]).map((i) => String.fromCharCode(65 + i)).join("、")
                          : String.fromCharCode(65 + (q.answer as number))}
                    </p>
                  )}
                  <p className="text-foreground/85">{q.explain}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex items-center gap-3">
        {submitted ? (
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm transition-colors hover:bg-accent"
          >
            <RotateCcw size={14} /> 重做本测
          </button>
        ) : (
          <button
            type="submit"
            onClick={submit}
            disabled={!allAnswered}
            className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            提交答卷
          </button>
        )}
        {!submitted && (
          <span className="text-xs text-muted-foreground">
            {Object.keys(answers).length}/{total} 已作答
          </span>
        )}
      </div>
    </section>
  );
}
