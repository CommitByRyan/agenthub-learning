// 学习周报：近 7 天完成课文 / 笔记 / 测验 / 复习 / 批改 / 实验记录聚合 + 每日活跃度柱状
import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useLearning } from "@/lib/learningStore";

function weekStart(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 6);
  return d;
}

export function WeeklyReport() {
  const { state } = useLearning();

  const agg = useMemo(() => {
    const from = weekStart().getTime();
    const inWeek = (iso?: string) => {
      if (!iso) return false;
      const t = new Date(iso).getTime();
      return Number.isFinite(t) && t >= from;
    };

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - i));
      return d;
    });
    const buckets = days.map(() => 0);
    const bump = (iso?: string) => {
      if (!iso) return;
      const t = new Date(iso).getTime();
      if (!Number.isFinite(t)) return;
      const idx = Math.floor((new Date(t).setHours(0, 0, 0, 0) - days[0].getTime()) / 86400000);
      if (idx >= 0 && idx < 7) buckets[idx]++;
    };

    const completedChapters = Object.values(state.completed).filter(inWeek).length;
    const notesWritten = state.notes.filter((n) => inWeek(n.updatedAt)).length;
    const quizAttempts = Object.values(state.quizzes).reduce((s, q) => (inWeek(q.updatedAt) ? s + q.attempts : s), 0);
    const reviewsDone = Object.values(state.review).filter((r) => inWeek(r.lastAt)).length;
    const explainsDone = state.explains.filter((e) => inWeek(e.createdAt)).length;
    const expFields = Object.values(state.experiments).reduce(
      (s, m) => s + Object.values(m).filter((v) => v.trim()).length,
      0
    );

    for (const v of Object.values(state.completed)) bump(v);
    for (const n of state.notes) bump(n.updatedAt);
    for (const e of state.explains) bump(e.createdAt);
    for (const r of Object.values(state.review)) bump(r.lastAt);

    const total = buckets.reduce((a, b) => a + b, 0);
    return {
      days,
      buckets,
      completedChapters,
      notesWritten,
      quizAttempts,
      reviewsDone,
      explainsDone,
      expFields,
      active: total > 0,
    };
  }, [state]);

  const stats: { k: string; v: number; unit: string; to?: string }[] = [
    { k: "完成课文", v: agg.completedChapters, unit: "节" },
    { k: "写下笔记", v: agg.notesWritten, unit: "条" },
    { k: "小测提交", v: agg.quizAttempts, unit: "次" },
    { k: "复习卡片", v: agg.reviewsDone, unit: "张" },
    { k: "解释批改", v: agg.explainsDone, unit: "篇" },
    { k: "实验记录", v: agg.expFields, unit: "项" },
  ];
  const max = Math.max(1, ...agg.buckets);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm font-semibold">近 7 天学习轨迹</p>
      {!agg.active && (
        <p className="mt-1 text-xs text-muted-foreground">
          本周还没有学习记录——从下面任一入口开始，数据会实时出现在这里。
        </p>
      )}

      <div className="mt-4 flex h-24 items-end gap-2">
        {agg.buckets.map((v, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <div
              className="w-full rounded-sm bg-gradient-to-t from-primary to-energy transition-[height] duration-500"
              style={{ height: `${Math.max(4, Math.round((v / max) * 72))}px`, opacity: v ? 1 : 0.18 }}
              title={`${v} 项学习行为`}
            />
            <span className="text-[10px] text-muted-foreground">
              {["日", "一", "二", "三", "四", "五", "六"][agg.days[i].getDay()]}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div key={s.k} className="rounded-lg border border-border/70 bg-secondary/40 px-3 py-2.5">
            <p className="text-[11px] text-muted-foreground">{s.k}</p>
            <p className="mt-0.5 font-display text-lg font-bold leading-none">
              {s.v}
              <span className="ml-0.5 text-xs font-normal text-muted-foreground">{s.unit}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-xs">
        <Link
          to="/learning"
          search={{}}
          className="inline-flex items-center gap-1 text-primary transition-transform hover:translate-x-0.5"
        >
          继续学习 <ArrowRight size={12} />
        </Link>
        <Link to="/review" search={{}} className="inline-flex items-center gap-1 text-primary transition-transform hover:translate-x-0.5">
          去复习 <ArrowRight size={12} />
        </Link>
        <span className="text-muted-foreground">连续学习 {state.streak.count} 天</span>
      </div>
    </div>
  );
}
