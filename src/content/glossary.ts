import type { GlossaryTerm } from "./types";

export const GLOSSARY: GlossaryTerm[] = [
  {
    id: "agent",
    zh: "智能体",
    en: "AI Agent",
    category: "基础概念",
    short: "能自主感知、思考、调用工具并循环执行直到完成目标的 LLM 应用。",
    detail:
      "与普通问答应用的区别在于「自主性」：Agent 由一个循环驱动——观察环境→决定下一步→执行动作→读取结果，直到任务完成或达到上限。它至少包含模型（决策核心）、工具（行动手段）、记忆（上下文）和控制循环（何时停）四部分。",
    relatedChapter: "what-is-agent",
  },
  {
    id: "workflow",
    zh: "工作流",
    en: "Agent Workflow",
    category: "基础概念",
    short: "由开发者预先编排好步骤链路的 LLM 应用，路径固定、可预测。",
    detail:
      "工作流把提示词与调用顺序写死在代码里（先分类、再检索、最后总结），LLM 只在固定节点出力；Agent 则把「下一步做什么」的决定权交给模型。工程上优先用工作流，只有路径无法穷举时才升级为 Agent。",
    relatedChapter: "what-is-agent",
  },
  {
    id: "token",
    zh: "词元",
    en: "Token",
    category: "基础概念",
    short: "模型处理文本的最小单位，也是计费与上下文长度的度量。",
    detail:
      "模型先把文本切成 token（英文约 0.75 词/token，中文约 1-2 字/token），所有长度限制与费用都按 token 计算。上下文窗口 = 输入 token + 输出 token 的总预算，超出的早期内容会被丢弃。",
    relatedChapter: "llm-internals",
  },
  {
    id: "context-window",
    zh: "上下文窗口",
    en: "Context Window",
    category: "基础概念",
    short: "模型单次调用能「看到」的最大 token 总量。",
    detail:
      "窗口越大越能塞进长文档与多轮历史，但成本、延迟随之上升，且存在「中间遗忘」现象：模型对窗口中段信息的利用率明显低于开头和结尾。因此长上下文不能替代检索与摘要策略。",
    relatedChapter: "llm-internals",
  },
  {
    id: "temperature",
    zh: "温度",
    en: "Temperature",
    category: "基础概念",
    short: "控制输出随机性的采样参数，0 最确定、1 以上最发散。",
    detail:
      "温度作用于概率分布的平滑程度。工具调用、代码生成、抽取结构化数据建议 0~0.3；创意写作可用 0.8~1.2。Agent 系统里温度过高会让规划步骤不稳定、复现困难。",
    relatedChapter: "llm-internals",
  },
  {
    id: "system-prompt",
    zh: "系统提示词",
    en: "System Prompt",
    category: "提示词",
    short: "定义模型角色、边界与输出规范的最高优先级指令。",
    detail:
      "在 Agent 中系统提示词通常包含：身份与目标、可用工具说明、行为约束（不许做什么）、输出格式要求、终止条件。它是抵御误用与跑偏的第一道闸门，但并不能防住所有提示注入。",
    relatedChapter: "prompt-engineering",
  },
  {
    id: "few-shot",
    zh: "少样本示例",
    en: "Few-shot Prompting",
    category: "提示词",
    short: "在提示里给几个输入输出示例，让模型照着做。",
    detail:
      "示例是塑造输出格式最便宜有效的手段，尤其对分类、抽取、改写类任务。示例要覆盖边界情况、风格保持一致，数量一般 2~5 个即可，过多反而稀释注意力。",
    relatedChapter: "prompt-engineering",
  },
  {
    id: "cot",
    zh: "思维链",
    en: "Chain-of-Thought (CoT)",
    category: "提示词",
    short: "引导模型先分步推理再给结论的提示技巧。",
    detail:
      "对数学、逻辑、多条件判断类任务，显式要求「一步步想」能显著提升正确率。注意：推理内容会占用输出 token；在工具调用场景中，思考过程常被用作 Agent 的规划依据。",
    relatedChapter: "prompt-engineering",
  },
  {
    id: "structured-output",
    zh: "结构化输出",
    en: "Structured Output",
    category: "提示词",
    short: "让模型严格按 JSON Schema 等格式输出，便于程序解析。",
    detail:
      "实现层次从弱到强：提示词约束 → 停止序列/正则约束 → 函数调用 → 受限解码（grammar/constrained decoding）。生产环境应校验后再使用，并对解析失败设计重试与降级路径。",
    relatedChapter: "structured-output",
  },
  {
    id: "function-calling",
    zh: "函数调用",
    en: "Function Calling / Tool Use",
    category: "工具与检索",
    short: "模型按 JSON 格式表达「想调用哪个函数、传什么参数」的能力。",
    detail:
      "关键点：模型并不执行函数，它只是产出调用意图，真正执行由你的代码完成，再把结果回填给模型继续推理。这构成了 Agent 与外部世界交互的基础协议。",
    relatedChapter: "function-calling",
  },
  {
    id: "tool-schema",
    zh: "工具定义",
    en: "Tool Schema",
    category: "工具与检索",
    short: "描述工具名称、用途与参数结构的 JSON Schema。",
    detail:
      "工具描述质量直接决定模型会不会用、用得对不对。好的描述写清「什么时候该用」和「什么时候不该用」，参数用枚举和范围约束收窄，避免一次暴露几十个相似工具造成选择困难。",
    relatedChapter: "tool-design",
  },
  {
    id: "embedding",
    zh: "向量嵌入",
    en: "Embedding",
    category: "工具与检索",
    short: "把文本映射成高维向量，语义相近则距离相近。",
    detail:
      "检索系统把文档切块后逐块编码为向量存库，查询时同样编码，再用余弦相似度等度量找最近邻。嵌入模型与业务语料是否匹配，决定了召回质量的天花板。",
    relatedChapter: "rag-basics",
  },
  {
    id: "vector-db",
    zh: "向量数据库",
    en: "Vector Database",
    category: "工具与检索",
    short: "专门存储与近邻检索高维向量的数据库。",
    detail:
      "常见方案包括 pgvector（关系库扩展）、Qdrant、Milvus、Weaviate、Chroma 等。选型关注索引类型（HNSW/IVF）、过滤能力、增量更新与规模成本，中小规模用 pgvector 往往足够。",
    relatedChapter: "rag-engineering",
  },
  {
    id: "chunking",
    zh: "文本切分",
    en: "Chunking",
    category: "工具与检索",
    short: "把长文档切成适合检索的片段，是 RAG 质量的地基。",
    detail:
      "常用策略：固定长度+重叠、按标题/段落递归切分、语义切分。切太小丢上下文，切太大引入噪声。实践建议 300~800 token 起步，保留标题路径等元数据，并按效果迭代。",
    relatedChapter: "rag-engineering",
  },
  {
    id: "rerank",
    zh: "重排序",
    en: "Reranking",
    category: "工具与检索",
    short: "对向量召回的候选做精排，把真正相关的片段排到前面。",
    detail:
      "向量检索追求召回率（快、粗），重排序模型（cross-encoder）逐对计算 query-文档相关性（慢、准）。典型组合：召回 top 50 → 重排取 top 5 喂给模型，性价比最高。",
    relatedChapter: "rag-engineering",
  },
  {
    id: "hybrid-search",
    zh: "混合检索",
    en: "Hybrid Search",
    category: "工具与检索",
    short: "把关键词检索（BM25）与向量检索结果融合的召回方式。",
    detail:
      "向量检索擅长语义近似，但对专有名词、编号、精确匹配会失手；BM25 恰好互补。用 RRF（倒数排名融合）合并两路结果是常见做法。",
    relatedChapter: "rag-engineering",
  },
  {
    id: "hallucination",
    zh: "幻觉",
    en: "Hallucination",
    category: "基础概念",
    short: "模型自信地输出不真实或无依据内容的现象。",
    detail:
      "根因是模型在优化「像样的文本」而非「事实」。缓解手段：提供检索依据并要求引用、允许回答「不知道」、强制结构化输出来源字段、上线引用一致性校验。RAG 能显著降低但不能消除幻觉。",
    relatedChapter: "rag-basics",
  },
  {
    id: "grounding",
    zh: "有据回答",
    en: "Grounding",
    category: "工具与检索",
    short: "要求模型的回答基于给定的外部资料，并可追溯出处。",
    detail:
      "实现方式包括提示词层面（「只依据以下资料回答，无法回答时说不知道」）与校验层面（把答案拆成断言，逐条比对来源片段）。带出处的回答也大幅提升用户信任。",
    relatedChapter: "rag-basics",
  },
  {
    id: "short-term-memory",
    zh: "短期记忆",
    en: "Short-term Memory",
    category: "架构",
    short: "当前对话上下文窗口内的信息，随会话结束而消失。",
    detail:
      "工程表现为消息历史管理：截断、滑动窗口、超长时把早期对话压缩成摘要。上下文不是免费的，塞得越满越贵越慢，也越容易让模型抓错重点。",
    relatedChapter: "agent-memory",
  },
  {
    id: "long-term-memory",
    zh: "长期记忆",
    en: "Long-term Memory",
    category: "架构",
    short: "跨会话持久保存并在需要时检索回来的用户/任务知识。",
    detail:
      "常见形态：把偏好与事实写入数据库或向量库，在新会话开始时按相关性召回注入提示词。要点是「写入策略」（什么值得记）与「更新策略」（矛盾信息如何覆盖），否则记忆会越用越脏。",
    relatedChapter: "agent-memory",
  },
  {
    id: "react",
    zh: "ReAct 范式",
    en: "ReAct",
    category: "架构",
    short: "让模型交替进行推理（Reason）与行动（Act）的经典 Agent 循环。",
    detail:
      "每轮产出「思考→工具调用→观察结果」，再基于观察继续思考。它把黑盒预测变成可追踪的决策轨迹，便于调试；现代函数调用模型已把这套格式内化，无需手写解析。",
    relatedChapter: "react-pattern",
  },
  {
    id: "agent-loop",
    zh: "智能体循环",
    en: "Agent Loop",
    category: "架构",
    short: "驱动 Agent 反复「思考-行动-观察」直到完成或中止的控制循环。",
    detail:
      "必须显式设计终止条件：最大步数、预算上限、超时、模型宣告完成。缺少护栏的循环会陷入自我重复，既烧钱又永不返回。",
    relatedChapter: "react-pattern",
  },
  {
    id: "planning",
    zh: "规划",
    en: "Planning",
    category: "架构",
    short: "把复杂目标拆成有序子步骤并逐个推进的能力。",
    detail:
      "两种风格：先出完整计划再执行（适合结构清晰的任务），边走边调整（适合信息逐步暴露的任务）。实践中常混合：先粗规划，每完成一步再局部修正。",
    relatedChapter: "planning-reflection",
  },
  {
    id: "reflection",
    zh: "反思",
    en: "Reflection",
    category: "架构",
    short: "让模型审视自己的输出并主动修正的机制。",
    detail:
      "常见做法是生成者-评审者双角色：先产出草稿，再用独立提示（甚至另一个模型）挑错并重写。反思能提升质量，但会成倍增加 token 消耗，应只在质量敏感处启用。",
    relatedChapter: "planning-reflection",
  },
  {
    id: "router",
    zh: "路由",
    en: "Routing",
    category: "架构",
    short: "根据输入特征把请求分派给不同模型、工具或处理分支。",
    detail:
      "简单路由用规则或分类器（意图→技能），复杂路由交给 LLM 判断。路由是控制成本的关键：简单任务走小模型，难题才升级到大模型。",
    relatedChapter: "task-decomposition",
  },
  {
    id: "multi-agent",
    zh: "多智能体",
    en: "Multi-Agent System",
    category: "架构",
    short: "多个各有分工的 Agent 协作完成一个复杂任务。",
    detail:
      "典型拓扑：监督者-执行者（一个协调多个专家）、流水线（依次传递）、群聊（共享消息池）。收益是上下文隔离与职责清晰；代价是协调失败与错误放大，不要为「显得高级」而拆分。",
    relatedChapter: "multi-agent",
  },
  {
    id: "agent-eval",
    zh: "智能体评估",
    en: "Agent Evaluation",
    category: "工程化",
    short: "用固定数据集与指标衡量 Agent 的任务完成质量。",
    detail:
      "两层指标：终态（任务是否成功、答案是否正确）与轨迹（是否调了对的工具、步数是否合理）。没有评估集的 Agent 迭代等于盲改，改一处坏三处。",
    relatedChapter: "agent-evaluation",
  },
  {
    id: "llm-as-judge",
    zh: "模型评审",
    en: "LLM-as-a-Judge",
    category: "工程化",
    short: "用强模型按评分标准给生成结果打分的自动化评估方式。",
    detail:
      "适合开放式输出的规模化评估，成本低、可重复。要注意偏差：偏爱长答案、偏爱自家模型风格。建议用少量人工标注校准，并固定评审提示词与温度。",
    relatedChapter: "agent-evaluation",
  },
  {
    id: "tracing",
    zh: "链路追踪",
    en: "Tracing / Observability",
    category: "工程化",
    short: "记录 Agent 每一步的输入输出、耗时与花费，用于定位问题。",
    detail:
      "一次任务应形成完整 trace：每轮提示、工具调用与返回、token 与费用。没有 trace 时你只能猜「是模型笨还是工具返回了脏数据」，Agent 调试几乎不可能高效。",
    relatedChapter: "observability",
  },
  {
    id: "prompt-injection",
    zh: "提示注入",
    en: "Prompt Injection",
    category: "工程化",
    short: "攻击者把恶意指令藏进数据里，诱导模型越权执行。",
    detail:
      "最危险的形式是间接注入：把指令写进网页、邮件、文档，Agent 读取后被劫持。防御靠架构而非提示词：工具权限最小化、敏感操作需人工确认、把外部内容明确标记为不可信数据。",
    relatedChapter: "agent-security",
  },
  {
    id: "guardrail",
    zh: "护栏",
    en: "Guardrail",
    category: "工程化",
    short: "在输入输出与工具调用前后设置的规则化安全检查。",
    detail:
      "位置包括：入口（话题/注入检测）、出口（敏感信息/格式校验）、动作层（工具白名单、参数范围、幂等与额度限制）。护栏必须是确定性代码，不能只靠模型自律。",
    relatedChapter: "agent-security",
  },
  {
    id: "human-in-loop",
    zh: "人工确认",
    en: "Human-in-the-loop",
    category: "工程化",
    short: "高风险动作执行前暂停，等待人批准再继续。",
    detail:
      "对写操作（转账、删除、发信、下单）设置确认点，是 Agent 上线最实用的安全阀。设计要点：展示「将要做什么」的完整参数，而不是只问「确认吗」。",
    relatedChapter: "agent-security",
  },
  {
    id: "mcp",
    zh: "模型上下文协议",
    en: "MCP (Model Context Protocol)",
    category: "前沿",
    short: "统一「模型如何连接外部工具与数据源」的开放协议。",
    detail:
      "MCP 把工具提供方做成标准 Server，任何支持 MCP 的客户端都能直接接入，避免每接一个系统就写一遍胶水代码。它解决的是连接标准化，不负责模型决策质量。",
    relatedChapter: "mcp-ecosystem",
  },
  {
    id: "computer-use",
    zh: "电脑操作型智能体",
    en: "Computer-Use Agent",
    category: "前沿",
    short: "通过截图+鼠标键盘动作直接操作图形界面的 Agent。",
    detail:
      "在没有 API 的场景（老旧后台、无接口网站）价值最大。现实约束：速度慢、成本高、易在弹窗与页面改版中迷路，因此必须配严格的动作白名单与人工确认。",
    relatedChapter: "computer-use",
  },
  {
    id: "fine-tuning",
    zh: "微调",
    en: "Fine-tuning",
    category: "前沿",
    short: "用自有数据继续训练模型，改变其风格与固有行为。",
    detail:
      "适合：稳定格式、领域语气、压缩提示词长度。不适合：注入易变事实（该用 RAG）。成本与迭代速度都远高于提示工程，因此选型顺序通常是 提示 → RAG → 微调。",
    relatedChapter: "model-selection",
  },
  {
    id: "context-engineering",
    zh: "上下文工程",
    en: "Context Engineering",
    category: "前沿",
    short: "系统设计「在正确的时刻把正确的信息放进窗口」的工程学科。",
    detail:
      "涵盖检索、记忆压缩、工具结果裁剪、提示分层与预算分配。业界共识正在形成：Agent 效果的瓶颈往往不在模型本身，而在你喂给它的上下文质量。",
    relatedChapter: "capstone-project",
  },
];

export const GLOSSARY_CATEGORIES = [
  "全部",
  ...Array.from(new Set(GLOSSARY.map((t) => t.category))),
];

export function termByName(name: string): GlossaryTerm | undefined {
  return GLOSSARY.find((t) => t.zh === name || t.en.toLowerCase() === name.toLowerCase());
}
