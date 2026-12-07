import { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CodeSample } from "@/content/types";

export function CodeBlock({ sample, className }: { sample: CodeSample; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sample.code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = sample.code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <figure className={cn("overflow-hidden rounded-lg border border-white/10", className)}>
      <div className="code-surface flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <FileCode2 size={14} className="shrink-0 text-energy" aria-hidden />
          {sample.filename && (
            <span className="truncate font-mono text-white/80">{sample.filename}</span>
          )}
          <span className="shrink-0 rounded-sm bg-white/10 px-1.5 py-0.5 font-mono uppercase tracking-wider text-white/60">
            {sample.language}
          </span>
        </div>
        <button
          type="button"
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="复制代码"
        >
          {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <pre className="code-surface overflow-x-auto px-4 py-4 text-[13px] leading-relaxed">
        <code className="font-mono">{sample.code}</code>
      </pre>
      {sample.caption && (
        <figcaption className="border-t border-white/10 bg-ink px-4 py-2 text-xs text-white/55">
          {sample.caption}
        </figcaption>
      )}
    </figure>
  );
}
