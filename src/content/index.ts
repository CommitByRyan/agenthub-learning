import type { Chapter, ChapterEnrichment, StageId } from "./types";
import { basicChapters } from "./chapters-basic";
import { coreChapters } from "./chapters-core";
import { archChapters } from "./chapters-arch";
import { engChapters } from "./chapters-eng";
import { frontierChapters } from "./chapters-frontier";

export type {
  Chapter,
  StageId,
  GlossaryTerm,
  Resource,
  Project,
  ChapterEnrichment,
  ChapterRef,
  RunnableProject,
  ExperimentSpec,
  Pitfall,
  QuizQuestion,
  QuizType,
  LessonSection,
  CodeSample,
} from "./types";

export interface StageMeta {
  id: StageId;
  name: string;
  en: string;
  tagline: string;
  description: string;
}

export const STAGES: StageMeta[] = [
  {
    id: "basic",
    name: "基础篇",
    en: "Foundations",
    tagline: "看懂 Agent 的地基",
    description: "大模型如何工作、提示词怎么写，是一切 Agent 能力的前提。",
  },
  {
    id: "core",
    name: "核心能力篇",
    en: "Core Capabilities",
    tagline: "工具、检索与记忆",
    description: "Function Calling、RAG 与记忆机制，让 Agent 真正「能干活」。",
  },
  {
    id: "arch",
    name: "架构篇",
    en: "Architecture",
    tagline: "从单脑到多脑",
    description: "ReAct、规划、反思与多智能体协作，撑起 Agent 系统的骨架。",
  },
  {
    id: "eng",
    name: "工程化篇",
    en: "Engineering",
    tagline: "从 Demo 到生产",
    description: "评估、可观测、成本、安全与部署，让 Agent 可靠地上线。",
  },
  {
    id: "frontier",
    name: "前沿实战篇",
    en: "Frontier & Practice",
    tagline: "生态与选型",
    description: "MCP、Computer Use 与技术选型决策，带你走向真实项目。",
  },
];

/* ---------- 六件套增补包：enrichment/ch-<chapterId>.ts 自动聚合 ---------- */

const enrichmentModules = import.meta.glob("./enrichment/ch-*.ts", { eager: true }) as Record<
  string,
  { enrichment: ChapterEnrichment }
>;

const ENRICHMENT_MAP: Record<string, ChapterEnrichment> = {};
for (const [path, mod] of Object.entries(enrichmentModules)) {
  const id = path.replace("./enrichment/ch-", "").replace(/\.ts$/, "");
  if (mod?.enrichment) ENRICHMENT_MAP[id] = mod.enrichment;
}

export function enrichmentFor(chapterId: string): ChapterEnrichment | undefined {
  return ENRICHMENT_MAP[chapterId];
}

/** 把增补包并入课文：小测追加扩展题、正文追加扩展小节、六件套字段直挂 */
function withEnrichment(ch: Chapter): Chapter {
  const e = ENRICHMENT_MAP[ch.id];
  if (!e) return ch;
  return {
    ...ch,
    quiz: [...ch.quiz, ...(e.extraQuiz ?? [])],
    sections: [...ch.sections, ...(e.extraSections ?? [])],
    refs: e.refs,
    runnable: e.runnable,
    experiment: e.experiment,
    checklist: e.checklist,
    pitfalls: e.pitfalls,
  };
}

export const ALL_CHAPTERS: Chapter[] = [
  ...basicChapters,
  ...coreChapters,
  ...archChapters,
  ...engChapters,
  ...frontierChapters,
]
  .sort((a, b) => a.order - b.order)
  .map(withEnrichment);

export const HERO_IMAGE_URL =
  "https://g.cdn.meoo.host/pq29a6uxvxpb/ai-images/hero-agent-net.png?auth_key=90a727d2e418bc3b41d3a014cb202a3228e5081a190f3316db025e2e3b5738ac";
export const PROJECTS_BANNER_URL =
  "https://g.cdn.meoo.host/pq29a6uxvxpb/ai-images/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE%E6%A8%AA%E5%B9%85.png?auth_key=400ac68eb9425984fbafcce1ba881c9644c8ffc7dd70be3637b795f04031435c";

export function chaptersByStage(stage: StageId): Chapter[] {
  return ALL_CHAPTERS.filter((c) => c.stage === stage);
}

export function chapterById(id: string): Chapter | undefined {
  return ALL_CHAPTERS.find((c) => c.id === id);
}

export function adjacentChapters(id: string): { prev?: Chapter; next?: Chapter } {
  const i = ALL_CHAPTERS.findIndex((c) => c.id === id);
  if (i < 0) return {};
  return {
    prev: i > 0 ? ALL_CHAPTERS[i - 1] : undefined,
    next: i < ALL_CHAPTERS.length - 1 ? ALL_CHAPTERS[i + 1] : undefined,
  };
}

export function totalMinutes(): number {
  return ALL_CHAPTERS.reduce((s, c) => s + c.minutes, 0);
}

export function totalQuizCount(): number {
  return ALL_CHAPTERS.reduce((s, c) => s + c.quiz.length, 0);
}

export function totalCodeSamples(): number {
  return ALL_CHAPTERS.reduce(
    (s, c) =>
      s +
      c.sections.reduce((n, sec) => n + (sec.codes?.length ?? 0), 0) +
      (c.runnable?.files.length ?? 0) +
      (c.experiment ? 1 : 0),
    0
  );
}
