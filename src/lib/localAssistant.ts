// 本地学习伴侣：基于站内课程内容与术语词典的检索式问答。
// 未开通云服务，因此不调用真实大模型；答案全部来自站内资料并附来源。
import { ALL_CHAPTERS } from "@/content";
import { GLOSSARY } from "@/content/glossary";
import { RESOURCES } from "@/content/resources";

export type AssistantSource =
  | { label: string; kind: "chapter"; chapterId: string }
  | { label: string; kind: "term"; term: string }
  | { label: string; kind: "learning" }
  | { label: string; kind: "external"; url: string };

export interface AssistantAnswer {
  text: string;
  sources: AssistantSource[];
}

export const QUICK_PROMPTS = [
  "什么是 ReAct？",
  "RAG 的完整流程是什么？",
  "Function Calling 和 MCP 有什么区别？",
  "怎么评估我的 Agent 好不好？",
  "帮我规划一条学习路径",
];

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

function bigrams(s: string): Set<string> {
  const out = new Set<string>();
  const n = norm(s);
  for (let i = 0; i < n.length - 1; i++) out.add(n.slice(i, i + 2));
  return out;
}

function overlap(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let hit = 0;
  for (const g of a) if (b.has(g)) hit++;
  return hit / Math.sqrt(a.size * b.size);
}

export function answerQuestion(rawQuery: string): AssistantAnswer {
  const query = rawQuery.trim();
  if (!query) {
    return { text: "想问点什么？试试输入一个概念，比如「Embedding」。", sources: [] };
  }
  const qLower = query.toLowerCase();
  const qBigrams = bigrams(query);

  const termHits = GLOSSARY.map((t) => {
    let score = 0;
    if (qLower.includes(t.en.toLowerCase())) score += 10;
    if (query.includes(t.zh)) score += 10;
    score += overlap(qBigrams, bigrams(`${t.zh} ${t.en} ${t.short} ${t.category}`)) * 6;
    return { t, score };
  })
    .filter((x) => x.score > 0.8)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const chapterHits = ALL_CHAPTERS.map((c) => {
    let score = 0;
    if (query.includes(c.title)) score += 10;
    score += overlap(qBigrams, bigrams(`${c.title} ${c.subtitle} ${c.tags.join(" ")}`)) * 6;
    for (const sec of c.sections) {
      score += overlap(qBigrams, bigrams(sec.heading)) * 2;
      for (const p of sec.paragraphs) score += overlap(qBigrams, bigrams(p)) * 1.2;
    }
    return { c, score };
  })
    .filter((x) => x.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (/学习路径|规划|从哪|入门路线|怎么学|先学什么/.test(query) && chapterHits.length === 0) {
    return {
      text:
        "建议按站内五个阶段顺序学习：\n\n基础篇 → 认识大模型、Token 与提示词工程，这是所有能力的地基。\n\n核心能力篇 → Function Calling、工具设计、RAG 与记忆，让 Agent 真正能干活。\n\n架构篇 → ReAct 循环、规划与反思、任务分解、多智能体与框架取舍。\n\n工程化篇 → 评估、可观测、成本延迟、安全与部署，决定你能不能上线。\n\n前沿实战篇 → MCP、Computer Use、选型决策与综合复盘。\n\n每章都有随堂小测，答对 60% 即获得通过徽章。全程约 6 小时。",
      sources: [{ label: "打开学习路径", kind: "learning" }],
    };
  }

  const sources: AssistantSource[] = [];
  const blocks: string[] = [];

  for (const { t } of termHits) {
    blocks.push(`【${t.zh} · ${t.en}】\n${t.short}\n${t.detail}`);
    sources.push({ label: `词典：${t.zh}`, kind: "term", term: t.zh });
    const c = t.relatedChapter ? ALL_CHAPTERS.find((x) => x.id === t.relatedChapter) : undefined;
    if (c) sources.push({ label: `课文：${c.title}`, kind: "chapter", chapterId: c.id });
  }

  for (const { c } of chapterHits) {
    const sec =
      c.sections.find((s) => overlap(qBigrams, bigrams(s.heading)) > 0.15) ?? c.sections[0];
    const body = [
      sec.paragraphs[0] ?? "",
      ...(sec.list ? ["要点：" + sec.list.slice(0, 3).join("；")] : []),
    ]
      .filter(Boolean)
      .join("\n");
    blocks.push(`来自课文《${c.title}》—— ${sec.heading}\n${body}`);
    sources.push({ label: `课文：${c.title}`, kind: "chapter", chapterId: c.id });
  }

  if (blocks.length === 0) {
    const resHits = RESOURCES.filter(
      (r) => overlap(qBigrams, bigrams(r.name + r.description)) > 0.1
    ).slice(0, 3);
    if (resHits.length > 0) {
      return {
        text: `站内课文没有直接命中「${query}」，但这些资源可能帮到你：\n${resHits
          .map((r) => `· ${r.name}（${r.type}）—— ${r.description}`)
          .join("\n")}`,
        sources: resHits.map((r) => ({ label: r.name, kind: "external" as const, url: r.url })),
      };
    }
    return {
      text:
        "这个问题我在站内资料里没有找到直接答案。换个问法试试？比如提到具体概念（Function Calling、向量数据库、提示注入……），或者到学习路径里按阶段系统学习。",
      sources: [
        { label: "术语词典", kind: "term", term: "" },
        { label: "学习路径", kind: "learning" },
      ],
    };
  }

  return { text: blocks.join("\n\n———\n\n"), sources: sources.slice(0, 5) };
}
