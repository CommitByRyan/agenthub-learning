// 全站全文搜索索引：课文/小节/术语/资源/项目 → 扁平条目 + bigram 重叠打分（零依赖）
import { ALL_CHAPTERS } from "@/content";
import { GLOSSARY } from "@/content/glossary";
import { RESOURCES } from "@/content/resources";
import { PROJECTS } from "@/content/projects";

export interface SearchEntry {
  id: string;
  kind: "chapter" | "section" | "term" | "resource" | "project";
  title: string;
  subtitle: string;
  text: string;
  /** TanStack Router 目标路径 */
  to: string;
  hash?: string;
}

let cached: SearchEntry[] | null = null;

function buildSearchIndexOnce(): SearchEntry[] {
  const entries: SearchEntry[] = [];

  for (const c of ALL_CHAPTERS) {
    entries.push({
      id: `ch:${c.id}`,
      kind: "chapter",
      title: `第 ${c.order} 课 ${c.title}`,
      subtitle: c.subtitle,
      text: [...c.tags, ...c.terms, ...c.sections.flatMap((s) => s.paragraphs)].join("\n"),
      to: `/learning/${c.id}`,
    });
    c.sections.forEach((sec, i) => {
      entries.push({
        id: `sec:${c.id}:${i}`,
        kind: "section",
        title: `${c.title} · ${sec.heading}`,
        subtitle: sec.callout?.text ?? "",
        text: [...sec.paragraphs, ...(sec.list ?? [])].join("\n"),
        to: `/learning/${c.id}`,
        hash: `sec-${i}`,
      });
    });
  }

  for (const t of GLOSSARY) {
    entries.push({
      id: `term:${t.id}`,
      kind: "term",
      title: t.zh,
      subtitle: `${t.en} · ${t.category}`,
      text: `${t.short}\n${t.detail}`,
      to: "/glossary",
      hash: undefined,
    });
  }

  for (const r of RESOURCES) {
    entries.push({
      id: `res:${r.id}`,
      kind: "resource",
      title: r.name,
      subtitle: `${r.type} · ${r.level}`,
      text: r.description,
      to: "/resources",
      hash: r.id,
    });
  }

  for (const p of PROJECTS) {
    entries.push({
      id: `proj:${p.id}`,
      kind: "project",
      title: p.title,
      subtitle: `${p.difficulty} · 实战项目`,
      text: [p.summary, ...p.steps.map((s) => s.text), ...p.acceptance].join("\n"),
      to: "/projects",
      hash: p.id,
    });
  }

  return entries;
}

export function buildSearchIndex(): SearchEntry[] {
  if (!cached) cached = buildSearchIndexOnce();
  return cached;
}

/* ---------- bigram 打分（与 localAssistant 同思路，中文友好） ---------- */

function bigrams(s: string): Set<string> {
  const norm = s.toLowerCase().replace(/\s+/g, "");
  const set = new Set<string>();
  if (norm.length <= 1) {
    if (norm) set.add(norm);
    return set;
  }
  for (let i = 0; i < norm.length - 1; i++) set.add(norm.slice(i, i + 2));
  return set;
}

/** 查询 bigram 在目标中的覆盖率（0-1），并叠加直接子串命中加成 */
function overlap(query: string, target: string): number {
  if (!query || !target) return 0;
  const q = bigrams(query);
  if (q.size === 0) return 0;
  const t = bigrams(target);
  let hit = 0;
  for (const g of q) if (t.has(g)) hit++;
  let score = hit / q.size;
  if (target.toLowerCase().includes(query.toLowerCase())) score += 0.5;
  return score;
}

export function searchEntries(q: string, limit = 12): SearchEntry[] {
  const query = q.trim();
  if (!query) return [];
  const scored: { e: SearchEntry; s: number }[] = [];
  for (const e of buildSearchIndex()) {
    const s = overlap(query, e.title) * 3 + overlap(query, e.subtitle) * 1.5 + overlap(query, e.text);
    if (s > 0.3) scored.push({ e, s });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map((x) => x.e);
}
