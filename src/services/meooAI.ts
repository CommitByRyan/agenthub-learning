// 流式调用 agent-tutor Edge Function；模型目录带缓存兜底。
import { projectUrlId, supabaseUrl } from "@/supabase/client";
import { getSession } from "@/lib/auth";
import {
  readCachedModelCatalog,
  refreshModelCatalog,
  type RuntimeModelCatalog,
} from "@/lib/runtime-model-catalog";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const FN_URL = `${supabaseUrl}/functions/v1/agent-tutor`;

const FALLBACK_CATALOG: RuntimeModelCatalog = {
  models: ["qwen3.6-plus", "kimi-k2.5", "deepseek-v3.2"],
  defaultModel: "qwen3.6-plus",
};

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(projectUrlId ? { "OneDay-App-Id": projectUrlId } : {}),
  };
  const s = getSession();
  if (s) headers.Authorization = `Bearer ${s.access_token}`;
  return headers;
}

export function initialModelCatalog(): RuntimeModelCatalog {
  const uid = getSession()?.user.id ?? "guest";
  return readCachedModelCatalog(`agenthub-models:${FN_URL}:${uid}`, FALLBACK_CATALOG, storage());
}

/** 后台刷新模型目录，永不阻塞聊天 */
export async function refreshModels(current: RuntimeModelCatalog): Promise<RuntimeModelCatalog> {
  const uid = getSession()?.user.id ?? "guest";
  const headers = await authHeaders();
  return refreshModelCatalog({
    url: FN_URL,
    headers,
    cacheKey: `agenthub-models:${FN_URL}:${uid}`,
    current,
    storage: storage(),
  });
}

export interface TutorReviewContext {
  chapterTitle: string;
  outline: string[];
}

export async function requestTutorStream(
  messages: ChatMessage[],
  onChunk: (text: string) => void,
  options?: { model?: string; signal?: AbortSignal; mode?: "review"; review?: TutorReviewContext }
): Promise<string> {
  const model = options?.model ?? "qwen3.6-plus";
  const response = await fetch(FN_URL, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({
      messages,
      model,
      stream: true,
      ...(options?.mode === "review" && options.review
        ? { mode: "review", review: options.review }
        : {}),
    }),
    signal: options?.signal,
  });
  if (!response.ok) {
    let detail = `请求失败（${response.status}）`;
    try {
      const j = await response.json();
      if (j?.error) detail = typeof j.error === "string" ? j.error : detail;
    } catch {
      /* 非 JSON 错误体 */
    }
    throw new Error(detail);
  }
  if (!response.body) throw new Error("当前环境不支持流式响应");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data: ")) continue;
        const payload = trimmed.slice(6);
        if (payload === "[DONE]") return fullText;
        try {
          const json = JSON.parse(payload);
          // 思考型模型先输出 reasoning_content，正文 content 可能为 null——只渲染正文，避免空气泡
          const content = json.choices?.[0]?.delta?.content;
          if (typeof content === "string" && content) {
            fullText += content;
            onChunk(content);
          }
        } catch {
          /* 忽略非法行 */
        }
      }
    }
  } catch (err) {
    if ((err as Error).name === "AbortError") return fullText;
    throw err;
  }
  return fullText;
}
