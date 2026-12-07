// 「用自己的话解释」强制输出环节：学员表述 → agent-tutor（mode:"review"）批改 → 可存入笔记
import { useRef, useState } from "react";
import { Loader2, NotebookPen, Square, Sparkles } from "lucide-react";
import { requestTutorStream } from "@/services/meooAI";
import { useLearning } from "@/lib/learningStore";
import { cn } from "@/lib/utils";

interface Props {
  chapterId: string;
  /** 课文标题 */
  title: string;
  /** 各小节 heading，供选择要解释的概念 */
  outline: string[];
}

export function ExplainBox({ chapterId, title, outline }: Props) {
  const { addNote, addExplain } = useLearning();
  const [concept, setConcept] = useState(outline[0] ?? title);
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const review = async () => {
    const q = text.trim();
    if (!q || busy) return;
    setError("");
    setFeedback("");
    setSaved(false);
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await requestTutorStream(
        [{ role: "user", content: `概念：${concept}\n\n我的理解如下：\n\n${q}` }],
        (chunk) => setFeedback((prev) => prev + chunk),
        { mode: "review", review: { chapterTitle: title, outline }, signal: controller.signal }
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "批改失败，请稍后重试");
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  const save = () => {
    addNote(chapterId, `概念：${concept}\n我的理解：${text.trim()}\nAI批改：${feedback}`);
    addExplain(chapterId, concept, text.trim(), feedback);
    setSaved(true);
  };

  return (
    <section className="paper-edge mt-8 rounded-xl border border-border bg-card p-6">
      <h3 className="flex items-center gap-2 font-display text-xl">
        <Sparkles size={18} className="text-energy" /> 用自己的话解释
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        合上课文，向 AI 讲一遍本节核心概念——它只指出偏差与遗漏，不给标准答案。
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {outline.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => setConcept(o)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              concept === o
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
            )}
          >
            {o}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="例如：RAG 就是把外部资料切成小块存进向量库，回答前先检索……"
        className="mt-3 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
      />

      <div className="mt-3 flex items-center gap-2">
        {busy ? (
          <button
            type="button"
            onClick={stop}
            className="flex h-10 items-center gap-1.5 rounded-md border border-border px-4 text-sm transition-colors hover:bg-accent"
          >
            <Square size={13} /> 停止
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void review()}
            disabled={!text.trim()}
            className="flex h-10 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Sparkles size={14} /> 让 AI 批改
          </button>
        )}
        {!busy && feedback && !saved && (
          <button
            type="button"
            onClick={save}
            className="flex h-10 items-center gap-1.5 rounded-md border border-border px-4 text-sm transition-colors hover:bg-accent"
          >
            <NotebookPen size={14} /> 存入笔记
          </button>
        )}
        {saved && <span className="text-xs text-success">已存入本课笔记</span>}
      </div>

      {error && <p className="mt-3 text-sm text-destructive">批改失败：{error}</p>}
      {feedback && (
        <div className="mt-4 whitespace-pre-line rounded-lg border-l-2 border-energy/50 bg-energy/5 p-4 text-sm leading-relaxed">
          {feedback}
          {busy && <span className="animate-caret inline-block h-4 w-2 translate-y-0.5 bg-primary" />}
        </div>
      )}
      {busy && !feedback && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={14} className="animate-spin" /> AI 正在阅读你的表述…
        </p>
      )}
    </section>
  );
}
