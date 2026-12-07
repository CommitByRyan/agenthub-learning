// 术语知识地图：36 词条环形布局 SVG，连线来自 relatedTerms（同课/同类自动派生），点选跳词典
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { GLOSSARY } from "@/content/glossary";
import type { GlossaryTerm } from "@/content/types";

const MAX_LINKS = 5;

/** 词条关联：同课 → 同类补齐，确定性派生，无需手工维护 36×N 条数据 */
export function termLinks(t: GlossaryTerm, all: GlossaryTerm[] = GLOSSARY): string[] {
  const out: string[] = [];
  for (const o of all) {
    if (o.id === t.id) continue;
    if (o.relatedChapter && o.relatedChapter === t.relatedChapter) out.push(o.id);
  }
  for (const o of all) {
    if (out.length >= MAX_LINKS) break;
    if (o.id === t.id || out.includes(o.id)) continue;
    if (o.category === t.category) out.push(o.id);
  }
  return out.slice(0, MAX_LINKS);
}

const LINK_CACHE = new Map<string, string[]>();
export function termLinksCached(t: GlossaryTerm): string[] {
  let v = LINK_CACHE.get(t.id);
  if (!v) {
    v = termLinks(t);
    LINK_CACHE.set(t.id, v);
  }
  return v;
}

const PALETTE = [
  "oklch(0.62 0.17 250)",
  "oklch(0.66 0.16 175)",
  "oklch(0.66 0.19 45)",
  "oklch(0.62 0.15 320)",
  "oklch(0.68 0.14 120)",
  "oklch(0.63 0.16 20)",
  "oklch(0.6 0.14 290)",
];

export function TermGraph() {
  const navigate = useNavigate();
  const [active, setActive] = useState<string | null>(null);

  const { pos, edges, cats } = useMemo(() => {
    const terms = GLOSSARY;
    const n = terms.length;
    const R = 300;
    const cx = 360;
    const cy = 360;
    const p = new Map<string, { x: number; y: number }>();
    terms.forEach((t, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      p.set(t.id, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
    });
    const e: { a: string; b: string }[] = [];
    const seen = new Set<string>();
    for (const t of terms) {
      for (const o of termLinks(t, terms)) {
        const key = [t.id, o].sort().join("~");
        if (seen.has(key)) continue;
        seen.add(key);
        e.push({ a: t.id, b: o });
      }
    }
    const cs = Array.from(new Set(terms.map((t) => t.category)));
    return { pos: p, edges: e, cats: cs };
  }, []);

  const neighbors = useMemo(() => {
    if (!active) return null;
    const set = new Set<string>([active]);
    for (const e of edges) {
      if (e.a === active) set.add(e.b);
      if (e.b === active) set.add(e.a);
    }
    return set;
  }, [active, edges]);

  const color = (t: GlossaryTerm) => PALETTE[cats.indexOf(t.category) % PALETTE.length];

  return (
    <div>
      <svg viewBox="0 0 720 720" className="mx-auto block h-auto w-full max-w-[680px]" role="img" aria-label="术语知识地图">
        {edges.map((e) => {
          const a = pos.get(e.a);
          const b = pos.get(e.b);
          if (!a || !b) return null;
          const on = !neighbors || (neighbors.has(e.a) && neighbors.has(e.b));
          return (
            <line
              key={`${e.a}~${e.b}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={on ? "currentColor" : "currentColor"}
              className={on ? "text-primary/40" : "text-muted-foreground/10"}
              strokeWidth={on && neighbors ? 1.6 : 1}
            />
          );
        })}
        {GLOSSARY.map((t) => {
          const p = pos.get(t.id);
          if (!p) return null;
          const on = !neighbors || neighbors.has(t.id);
          const isSelf = active === t.id;
          const label = t.zh.length > 7 ? `${t.zh.slice(0, 7)}…` : t.zh;
          return (
            <g
              key={t.id}
              transform={`translate(${p.x} ${p.y})`}
              className="cursor-pointer transition-opacity duration-200"
              opacity={on ? 1 : 0.25}
              onMouseEnter={() => setActive(t.id)}
              onMouseLeave={() => setActive(null)}
              onClick={() => void navigate({ to: "/glossary", search: { q: t.zh } } as never)}
            >
              <circle r={isSelf ? 10 : 7} fill={color(t)} stroke="white" strokeWidth={isSelf ? 2 : 1} />
              <text
                fontSize={13}
                textAnchor={p.x > 375 ? "start" : p.x < 345 ? "end" : "middle"}
                dy="0.35em"
                x={p.x > 375 ? 13 : p.x < 345 ? -13 : 0}
                y={p.y > 640 ? -16 : p.y < 80 ? 18 : 0}
                className="fill-foreground/80 select-none"
                fontWeight={isSelf ? 700 : 400}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        {cats.map((c, i) => (
          <span key={c} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
            {c}
          </span>
        ))}
        <span className="text-border">|</span>
        <span>悬停看关联 · 点击词条跳到词典</span>
      </div>
    </div>
  );
}
