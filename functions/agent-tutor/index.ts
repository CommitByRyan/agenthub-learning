// AgentHub 学习伴侣：真实大模型流式问答（Meoo AI / qwen 系列）
// 前端只传 { messages, model }；系统提示词在此拼装，课程大纲作为知识边界注入。
const MEOO_AI_BASE_URL = 'https://api.meoo.host';

type ChatMsg = { role: string; content: string };

const COURSE_OUTLINE = `《AgentHub · AI Agent 开发学习站》课程大纲（23 节，5 阶段）：
一、基础篇：1 什么是 AI Agent｜2 大模型是如何工作的｜3 提示词工程｜4 结构化输出
二、核心能力篇：5 Function Calling｜6 工具设计｜7 RAG 基础｜8 RAG 工程化｜9 Agent 记忆
三、架构篇：10 ReAct 模式｜11 规划与反思｜12 任务分解｜13 多智能体协作｜14 Agent 框架选型
四、工程化篇：15 Agent 评估｜16 可观测性｜17 成本与延迟优化｜18 Agent 安全｜19 部署与上线
五、前沿实战篇：20 MCP 生态｜21 Computer Use｜22 模型选型决策｜23 综合项目复盘`;

const SYSTEM_PROMPT = `你是 AgentHub 学习站的 AI 讲师「学习伴侣」，帮助用户学习 AI Agent 开发。
规则：
1. 用简体中文回答，语言准确、面向有编程基础的初学者，可用 Markdown 列表和行内代码。
2. 优先围绕以下站内课程大纲展开；当用户的问题命中某一课时，在回答末尾用一行「📚 建议阅读：第 N 课《xxx》」指出对应课文。
3. 大纲之外但属于 AI Agent 开发领域的问题（如具体报错、其他框架），正常解答并说明该主题站内暂未开课。
4. 与 AI Agent 开发完全无关的问题，礼貌拒绝并引导回课程内容。
5. 回答控制在 400 字以内，重点突出，不堆砌空话。

${COURSE_OUTLINE}`;

/** 从上游目录响应中提取模型 id 列表（兼容 data[] / models[] 两种形态） */
function extractModelIds(raw: unknown): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as Record<string, unknown>;
  const arr = Array.isArray(obj.data) ? obj.data : Array.isArray(obj.models) ? obj.models : [];
  const ids: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && item) ids.push(item);
    else if (item && typeof item === 'object') {
      const id = (item as { id?: unknown }).id;
      if (typeof id === 'string' && id) ids.push(id);
    }
  }
  return ids;
}

async function fetchModelIds(ak: string, timeoutMs: number): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(`${MEOO_AI_BASE_URL}/meoo-ai/compatible-mode/v1/models`, {
      headers: { Authorization: `Bearer ${ak}` },
      signal: controller.signal,
    });
    if (!resp.ok) return [];
    return extractModelIds(await resp.json());
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  const functionName = 'agent-tutor';
  const requestId = crypto.randomUUID().slice(0, 8);
  const startTime = Date.now();

  try {
    const projectUrlId = req.headers.get('X-Meoo-Project-Url-Id')?.trim() || '';
    const projectSecretName = `MEOO_PROJECT_API_KEY_${projectUrlId}`;
    const projectServiceAK =
      (projectUrlId ? Deno.env.get(projectSecretName) : '') ||
      Deno.env.get('MEOO_PROJECT_API_KEY') ||
      '';
    if (!projectServiceAK) {
      return new Response(
        JSON.stringify({ error: '当前项目的 AI 服务凭证未就绪，请稍后重试' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // GET 只读取模型目录，规范化为前端契约 { models, defaultModel }；失败由前端保留旧列表。
    if (req.method === 'GET') {
      try {
        const ids = await fetchModelIds(projectServiceAK, 1500);
        if (ids.length > 0) {
          return new Response(JSON.stringify({ models: ids, defaultModel: ids[0] }), {
            status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
          });
        }
        return new Response(JSON.stringify({ error: '模型目录暂时不可用' }), {
          status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      } catch {
        return new Response(JSON.stringify({ error: '模型目录暂时不可用' }), {
          status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
    }

    const body = await req.json();
    const rawMessages: ChatMsg[] = Array.isArray(body.messages) ? body.messages : [];
    let model = typeof body.model === 'string' && body.model ? body.model : '';

    // 校验客户端模型名（旧缓存可能含已下线模型），失效则回退当前可用列表首个模型
    try {
      const ids = await fetchModelIds(projectServiceAK, 1500);
      if (ids.length > 0 && (!model || !ids.includes(model))) model = ids[0];
    } catch {
      // 目录不可用时沿用客户端传来的模型名，交由上游报错
    }
    if (!model) model = 'qwen3.6-plus';

    // 只透传最近 10 条 user/assistant 消息，系统提示词始终由服务端掌控
    const history = rawMessages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    // 「用自己的话解释」批改模式：只指出偏差与遗漏、不给标准答案
    let systemPrompt = SYSTEM_PROMPT;
    if (body.mode === 'review') {
      const rv = body.review as { chapterTitle?: unknown; outline?: unknown } | undefined;
      const chapterTitle = typeof rv?.chapterTitle === 'string' ? rv.chapterTitle : '';
      const outline = Array.isArray(rv?.outline)
        ? (rv.outline as unknown[]).filter((o): o is string => typeof o === 'string').slice(0, 12)
        : [];
      systemPrompt = `你是 AgentHub 学习站的批改教练。学员正在学习课程《${chapterTitle || '本课'}》，本课小节大纲：${outline.join('、') || '（未提供）'}。
学员会给出「概念」和「自己的理解」两段内容。你的任务是批改这段表述，规则：
1. 用简体中文，控制在 300 字以内，按以下三段输出（保留小标题）：
   ✅ 说得准：列出表述中理解正确的要点（引用其原话片段）。
   ⚠️ 偏差与遗漏：指出概念混淆、因果颠倒、条件缺失或漏掉的关键点。
   💡 再想一步：提出 1~2 个针对该概念的启发式追问，不直接给答案。
2. 严禁代写「标准答案」或复述完整定义；只点评、只追问。
3. 若学员表述基本正确，也要指出一个可深挖的细节，避免空洞表扬。
4. 与课程学习无关的请求，礼貌拒绝并引导回「解释概念」。`;
    }

    const messages = [{ role: 'system', content: systemPrompt }, ...history];

    console.info(`[${functionName}] request ${requestId} model=${model} messages=${messages.length}`);

    const response = await fetch(
      `${MEOO_AI_BASE_URL}/meoo-ai/compatible-mode/v1/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${projectServiceAK}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model, messages, stream: true }),
      },
    );
    const upstreamDuration = Date.now() - startTime;
    console.info(`[${functionName}] upstream ${requestId} status=${response.status} durationMs=${upstreamDuration}`);

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[${functionName}] upstream failed ${requestId} status=${response.status}: ${errorBody.slice(0, 300)}`);
      return new Response(errorBody, {
        status: response.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const reader = response.body!.getReader();
    let chunkCount = 0;
    let totalBytes = 0;
    const readable = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunkCount++;
            totalBytes += value.byteLength;
            controller.enqueue(value);
          }
          controller.close();
          console.info(`[${functionName}] stream done ${requestId} chunks=${chunkCount} bytes=${totalBytes} durationMs=${Date.now() - startTime}`);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.error(`[${functionName}] stream failed ${requestId}: ${message}`);
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    console.error(`[${functionName}] failed ${requestId}: ${message}`);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
});
