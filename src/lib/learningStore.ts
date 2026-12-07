// 学习数据本机存储：进度 / 笔记 / 测验（逐题明细）/ 复习队列（间隔重复）/ 输出批改 / 验收清单 / 实验记录
// 通过 useSyncExternalStore 广播，全站组件实时同步；登录后可选云同步（见 cloudSync.ts）。
import { useCallback, useSyncExternalStore } from "react";

export interface Note {
  id: string;
  chapterId: string;
  text: string;
  updatedAt: string;
}

export interface QuizRecord {
  chapterId: string;
  /** 最近一次得分（答对题数） */
  lastScore: number;
  /** 历史最佳得分（答对题数） */
  best: number;
  total: number;
  attempts: number;
  updatedAt: string;
}

/** 间隔重复复习条目：答错进队列，按 1/3/7/21 天回流 */
export interface ReviewItem {
  /** `${chapterId}#${questionId}` */
  entryId: string;
  chapterId: string;
  questionId: string;
  /** 累计答错次数 */
  lapses: number;
  /** 当前间隔档（0-3，对应 REVIEW_INTERVALS[box] 天后到期） */
  box: number;
  /** 到期日 YYYY-M-D */
  dueAt: string;
  lastResult: "wrong" | "right";
  lastAt: string;
  /** 21 天档再次答对 → 毕业，不再回流 */
  graduated: boolean;
}

/** 「用自己的话解释」的 AI 批改记录 */
export interface ExplainRecord {
  id: string;
  chapterId: string;
  prompt: string;
  text: string;
  feedback: string;
  createdAt: string;
}

export interface LearningState {
  /** chapterId -> 完成时间 ISO 字符串 */
  completed: Record<string, string>;
  notes: Note[];
  /** chapterId -> 测验记录 */
  quizzes: Record<string, QuizRecord>;
  /** projectId -> 已勾选 stepId 列表 */
  projectSteps: Record<string, string[]>;
  /** entryId -> 复习条目 */
  review: Record<string, ReviewItem>;
  /** chapterId -> 已勾选验收项下标 */
  checks: Record<string, number[]>;
  /** chapterId -> { 实验记录字段: 值 } */
  experiments: Record<string, Record<string, string>>;
  explains: ExplainRecord[];
  streak: { count: number; last: string };
}

export const REVIEW_INTERVALS = [1, 3, 7, 21];

const STORAGE_KEY = "agenthub-learning-v1";

const EMPTY: LearningState = {
  completed: {},
  notes: [],
  quizzes: {},
  projectSteps: {},
  review: {},
  checks: {},
  experiments: {},
  explains: [],
  streak: { count: 0, last: "" },
};

function dayString(offsetDays = 0): string {
  const d = new Date(Date.now() - offsetDays * 86400000);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function genId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function load(): LearningState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<LearningState>;
    return {
      ...EMPTY,
      ...parsed,
      review: parsed.review ?? {},
      checks: parsed.checks ?? {},
      experiments: parsed.experiments ?? {},
      explains: parsed.explains ?? [],
      streak: { ...EMPTY.streak, ...(parsed.streak ?? {}) },
    };
  } catch {
    return EMPTY;
  }
}

let state: LearningState = typeof window === "undefined" ? EMPTY : load();
const listeners = new Set<() => void>();

function persist(next: LearningState): void {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 存储不可用时仅内存生效
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): LearningState {
  return state;
}

function update(fn: (s: LearningState) => LearningState): void {
  persist(fn(state));
}

/** 当天任意学习行为都会刷新连续学习天数 */
export function touchActivity(): void {
  update((s) => {
    const today = dayString(0);
    if (s.streak.last === today) return s;
    const yesterday = dayString(1);
    return {
      ...s,
      streak: { count: s.streak.last === yesterday ? s.streak.count + 1 : 1, last: today },
    };
  });
}

export function isQuizPassed(record: QuizRecord | undefined): boolean {
  if (!record || record.total === 0) return false;
  return record.best / record.total >= 0.6;
}

/** 今日到期的复习条目（含新错题） */
export function dueReviews(s: LearningState): ReviewItem[] {
  const today = dayString(0);
  return Object.values(s.review)
    .filter((r) => !r.graduated && r.dueAt && r.dueAt <= today)
    .sort((a, b) => (a.dueAt < b.dueAt ? -1 : 1));
}

export function dueReviewCount(s: LearningState): number {
  return dueReviews(s).length;
}

/* ---------- 云同步支撑 API ---------- */

export function getState(): LearningState {
  return state;
}

export function replaceState(next: LearningState): void {
  persist(next);
}

/** 云端快照与本机合并：按时间戳取新，集合类做并集，避免换设备丢数据 */
export function mergeStates(
  local: LearningState,
  remote: Partial<LearningState>
): LearningState {
  const r: LearningState = { ...EMPTY, ...remote, streak: { ...EMPTY.streak, ...(remote.streak ?? {}) } };
  const newer = (a?: string, b?: string) => (a && b ? (a >= b ? a : b) : a ?? b ?? "");

  const completed: Record<string, string> = { ...r.completed, ...local.completed };
  for (const k of Object.keys(r.completed)) {
    completed[k] = newer(local.completed[k], r.completed[k]);
  }

  const noteMap = new Map<string, Note>();
  for (const n of [...r.notes, ...local.notes]) noteMap.set(n.id, n);
  const notes = Array.from(noteMap.values()).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  const quizzes: Record<string, QuizRecord> = {};
  for (const k of new Set([...Object.keys(local.quizzes), ...Object.keys(r.quizzes)])) {
    const a = local.quizzes[k];
    const b = r.quizzes[k];
    if (!a) quizzes[k] = { ...b!, chapterId: k };
    else if (!b) quizzes[k] = a;
    else
      quizzes[k] = {
        chapterId: k,
        best: Math.max(a.best, b.best),
        total: a.total || b.total,
        attempts: a.attempts + b.attempts,
        lastScore: a.updatedAt >= b.updatedAt ? a.lastScore : b.lastScore,
        updatedAt: newer(a.updatedAt, b.updatedAt),
      };
  }

  const projectSteps: Record<string, string[]> = {};
  for (const k of new Set([...Object.keys(local.projectSteps), ...Object.keys(r.projectSteps)])) {
    projectSteps[k] = Array.from(new Set([...(r.projectSteps[k] ?? []), ...(local.projectSteps[k] ?? [])]));
  }

  // 复习队列：同一题取 lastAt 较新的一条
  const review: Record<string, ReviewItem> = { ...r.review };
  for (const [k, v] of Object.entries(local.review)) {
    const cur = review[k];
    if (!cur || v.lastAt >= cur.lastAt) review[k] = v;
  }

  // 验收清单：勾选取并集
  const checks: Record<string, number[]> = {};
  for (const k of new Set([...Object.keys(local.checks), ...Object.keys(r.checks)])) {
    checks[k] = Array.from(new Set([...(r.checks[k] ?? []), ...(local.checks[k] ?? [])]));
  }

  // 实验记录：本机非空值优先，其余取云端
  const experiments: Record<string, Record<string, string>> = {};
  for (const k of new Set([...Object.keys(local.experiments), ...Object.keys(r.experiments)])) {
    experiments[k] = { ...(r.experiments[k] ?? {}), ...(local.experiments[k] ?? {}) };
  }

  const explainMap = new Map<string, ExplainRecord>();
  for (const e of [...r.explains, ...local.explains]) explainMap.set(e.id, e);
  const explains = Array.from(explainMap.values()).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1
  );

  const streak =
    local.streak.last >= r.streak.last
      ? { count: Math.max(local.streak.count, r.streak.count), last: local.streak.last }
      : { count: Math.max(local.streak.count, r.streak.count), last: r.streak.last };

  return { completed, notes, quizzes, projectSteps, review, checks, experiments, explains, streak };
}

/** 云拉取合并后写回本机（不再触发上云推送，由调用方决定是否回推） */
export function markRemoteUpdate(next: LearningState): void {
  suppressPushOnce = true;
  persist(next);
}

let suppressPushOnce = false;

/** 供 cloudSync 订阅状态变化；返回退订函数 */
export function onStateChange(cb: () => void): () => void {
  return subscribe(() => {
    if (suppressPushOnce) {
      suppressPushOnce = false;
      return;
    }
    cb();
  });
}

/** 答错 → 重置回 1 天档；答对 → 升档，21 天档答对即毕业 */
function applyReviewResult(
  s: LearningState,
  entryId: string,
  chapterId: string,
  questionId: string,
  correct: boolean
): LearningState {
  const prev = s.review[entryId];
  const now = new Date().toISOString();
  const item: ReviewItem = correct
    ? (() => {
        const box = (prev?.box ?? 0) + 1;
        const graduated = box > REVIEW_INTERVALS.length - 1;
        return {
          entryId,
          chapterId,
          questionId,
          lapses: prev?.lapses ?? 0,
          box: Math.min(box, REVIEW_INTERVALS.length - 1),
          dueAt: graduated ? "" : dayString(-REVIEW_INTERVALS[Math.min(box, REVIEW_INTERVALS.length - 1)]),
          lastResult: "right" as const,
          lastAt: now,
          graduated,
        };
      })()
    : {
        entryId,
        chapterId,
        questionId,
        lapses: (prev?.lapses ?? 0) + 1,
        box: 0,
        dueAt: dayString(-1),
        lastResult: "wrong" as const,
        lastAt: now,
        graduated: false,
      };
  return { ...s, review: { ...s.review, [entryId]: item } };
}

export function useLearning() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

  const complete = useCallback((chapterId: string) => {
    touchActivity();
    update((s) => ({
      ...s,
      completed: { ...s.completed, [chapterId]: new Date().toISOString() },
    }));
  }, []);

  const reopen = useCallback((chapterId: string) => {
    update((s) => {
      const next = { ...s.completed };
      delete next[chapterId];
      return { ...s, completed: next };
    });
  }, []);

  const addNote = useCallback((chapterId: string, text: string) => {
    touchActivity();
    update((s) => ({
      ...s,
      notes: [
        { id: genId(), chapterId, text, updatedAt: new Date().toISOString() },
        ...s.notes,
      ],
    }));
  }, []);

  const updateNote = useCallback((noteId: string, text: string) => {
    update((s) => ({
      ...s,
      notes: s.notes.map((n) =>
        n.id === noteId ? { ...n, text, updatedAt: new Date().toISOString() } : n
      ),
    }));
  }, []);

  const deleteNote = useCallback((noteId: string) => {
    update((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== noteId) }));
  }, []);

  /** 逐题明细回写：更新成绩记录 + 错题进复习队列、历史队列中的旧错题答对即升档 */
  const recordQuizAnswers = useCallback(
    (chapterId: string, details: { questionId: string; correct: boolean }[]) => {
      touchActivity();
      update((s) => {
        const score = details.filter((d) => d.correct).length;
        const total = details.length;
        const prev = s.quizzes[chapterId];
        const record: QuizRecord = {
          chapterId,
          lastScore: score,
          best: Math.max(prev?.best ?? 0, score),
          total,
          attempts: (prev?.attempts ?? 0) + 1,
          updatedAt: new Date().toISOString(),
        };
        let next: LearningState = { ...s, quizzes: { ...s.quizzes, [chapterId]: record } };
        for (const d of details) {
          next = applyReviewResult(next, `${chapterId}#${d.questionId}`, chapterId, d.questionId, d.correct);
        }
        return next;
      });
    },
    []
  );

  /** 复习页作答：单独更新队列条目 */
  const reviewAnswer = useCallback(
    (entryId: string, chapterId: string, questionId: string, correct: boolean) => {
      touchActivity();
      update((s) => applyReviewResult(s, entryId, chapterId, questionId, correct));
    },
    []
  );

  const addExplain = useCallback(
    (chapterId: string, prompt: string, text: string, feedback: string) => {
      touchActivity();
      update((s) => ({
        ...s,
        explains: [
          { id: genId(), chapterId, prompt, text, feedback, createdAt: new Date().toISOString() },
          ...s.explains,
        ],
      }));
    },
    []
  );

  const deleteExplain = useCallback((id: string) => {
    update((s) => ({ ...s, explains: s.explains.filter((e) => e.id !== id) }));
  }, []);

  const toggleCheck = useCallback((chapterId: string, index: number) => {
    update((s) => {
      const done = s.checks[chapterId] ?? [];
      const next = done.includes(index) ? done.filter((i) => i !== index) : [...done, index];
      return { ...s, checks: { ...s.checks, [chapterId]: next } };
    });
  }, []);

  const setExpField = useCallback((chapterId: string, field: string, value: string) => {
    update((s) => ({
      ...s,
      experiments: {
        ...s.experiments,
        [chapterId]: { ...(s.experiments[chapterId] ?? {}), [field]: value },
      },
    }));
  }, []);

  const toggleStep = useCallback((projectId: string, stepId: string) => {
    touchActivity();
    update((s) => {
      const done = s.projectSteps[projectId] ?? [];
      const next = done.includes(stepId) ? done.filter((id) => id !== stepId) : [...done, stepId];
      return { ...s, projectSteps: { ...s.projectSteps, [projectId]: next } };
    });
  }, []);

  return {
    state: snapshot,
    complete,
    reopen,
    addNote,
    updateNote,
    deleteNote,
    recordQuizAnswers,
    reviewAnswer,
    addExplain,
    deleteExplain,
    toggleCheck,
    setExpField,
    toggleStep,
  };
}
