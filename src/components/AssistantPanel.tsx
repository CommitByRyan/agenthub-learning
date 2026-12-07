import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bot,
  MessageSquarePlus,
  Send,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { QUICK_PROMPTS } from "@/lib/localAssistant";
import {
  initialModelCatalog,
  refreshModels,
  requestTutorStream,
  type ChatMessage,
} from "@/services/meooAI";
import type { RuntimeModelCatalog } from "@/lib/runtime-model-catalog";

interface Msg {
  id: string;
  role: "user" | "assistant";
  text: string;
  error?: boolean;
}

const STORE_KEY = "agenthub-chat-v1";

function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function loadHistory(): Msg[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Msg[]) : [];
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

export function AssistantPanel({ variant }: { variant: "dock" | "page" }) {
  const [messages, setMessages] = useState<Msg[]>(loadHistory);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [open, setOpen] = useState(variant === "page");
  const [catalog, setCatalog] = useState<RuntimeModelCatalog>(initialModelCatalog);
  const [model, setModel] = useState<string>(() => initialModelCatalog().defaultModel ?? "");
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* 存储不可用时忽略 */
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streaming]);

  // 后台刷新模型目录，不阻塞聊天
  useEffect(() => {
    let alive = true;
    void refreshModels(catalog).then((c) => {
      if (!alive) return;
      setCatalog(c);
      setModel((prev) => (c.models.includes(prev) ? prev : c.defaultModel ?? prev));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }, []);

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || streaming) return;
      setInput("");
      const history: ChatMessage[] = [
        ...messages.slice(-8).map((m) => ({ role: m.role, content: m.text }) as ChatMessage),
        { role: "user", content: q },
      ];
      const assistantId = genId();
      setMessages((prev) => [
        ...prev,
        { id: genId(), role: "user", text: q },
        { id: assistantId, role: "assistant", text: "" },
      ]);
      setStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        await requestTutorStream(
          history,
          (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: m.text + chunk } : m))
            );
          },
          { model, signal: controller.signal }
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "网络异常，请稍后重试";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, text: `回答失败：${message}`, error: true } : m
          )
        );
      } finally {
        abortRef.current = null;
        setStreaming(false);
      }
    },
    [messages, model, streaming]
  );

  const reset = useCallback(() => {
    stop();
    setMessages([]);
  }, [stop]);

  const body = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border bg-card/60 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Bot size={15} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">AI 学习伴侣</p>
            <p className="truncate text-[11px] text-muted-foreground">真实大模型 · 流式作答</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={streaming}
            title="切换模型"
            className="h-7 max-w-[7.5rem] rounded-md border border-border bg-card px-1.5 text-[11px] text-muted-foreground outline-none transition-colors hover:border-primary/50 focus:border-primary disabled:opacity-50"
          >
            {(catalog.models.length ? catalog.models : [model]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={reset}
            title="清空会话"
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <MessageSquarePlus size={16} />
          </button>
          {variant === "dock" && (
            <button
              type="button"
              onClick={() => {
                stop();
                setOpen(false);
              }}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent"
              aria-label="收起"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <span className="animate-float-slow flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles size={22} />
            </span>
            <p className="text-sm text-muted-foreground">
              关于 AI Agent 开发的一切，都可以问我。回答基于大模型，并会推荐站内对应课文。
            </p>
            <div className="flex w-full max-w-sm flex-col gap-2">
              {QUICK_PROMPTS.slice(0, variant === "page" ? 5 : 3).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void ask(p)}
                  className="rounded-md border border-border bg-card px-3 py-2 text-left text-sm transition-colors hover:border-primary/50 hover:bg-accent"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
                    m.role === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : m.error
                        ? "rounded-bl-sm border border-destructive/40 bg-destructive/5 text-destructive"
                        : "rounded-bl-sm border border-border bg-card"
                  )}
                >
                  {m.role === "assistant" ? (
                    <>
                      <p className="whitespace-pre-wrap">
                        {m.text}
                        {m.text === "" && streaming && (
                          <span className="animate-caret inline-block h-4 w-2 translate-y-0.5 bg-primary" />
                        )}
                      </p>
                      {m.text.length > 0 && !m.error && <InlineSources text={m.text} />}
                    </>
                  ) : (
                    m.text
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <form
        className="flex items-center gap-2 border-t border-border bg-card/60 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="例如：RAG 检索召回率低怎么办？"
          className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        {streaming ? (
          <button
            type="button"
            onClick={stop}
            className="flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm transition-colors hover:bg-accent"
          >
            <Square size={13} /> 停止
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground transition-transform enabled:hover:-translate-y-0.5 disabled:opacity-40"
            aria-label="发送"
          >
            <Send size={15} />
          </button>
        )}
      </form>
    </div>
  );

  if (variant === "page") {
    return (
      <div className="paper-edge mx-auto h-[640px] max-h-[calc(100svh-14rem)] min-h-[460px] max-w-3xl overflow-hidden rounded-xl border border-border bg-card">
        {body}
      </div>
    );
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[540px] max-h-[70svh] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl shadow-foreground/20 sm:right-6">
          {body}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed bottom-5 right-4 z-50 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-medium shadow-lg transition-all sm:right-6",
          open
            ? "bg-ink text-white hover:bg-ink/90"
            : "bg-primary text-primary-foreground hover:-translate-y-0.5 hover:shadow-xl"
        )}
        aria-label={open ? "收起学习伴侣" : "打开学习伴侣"}
      >
        {open ? <X size={16} /> : <Bot size={16} />}
        {open ? "收起" : "问 AI 伴侣"}
      </button>
    </>
  );
}

/** 从回答文本中提取「建议阅读：第 N 课《xxx》」，映射到站内课文链接 */
function InlineSources({ text }: { text: string }) {
  const match = text.match(/建议阅读[：:]\s*第\s*(\d+)\s*课[《【](.+?)[》】]/);
  if (!match) return null;
  const order = Number(match[1]);
  return (
    <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
      <Link
        to="/learning"
        search={{}}
        className="rounded-full bg-accent px-2 py-0.5 text-[11px] text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        📚 建议阅读：第 {order} 课《{match[2]}》 · 打开学习路径
      </Link>
    </div>
  );
}
