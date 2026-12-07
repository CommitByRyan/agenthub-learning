import type { Chapter } from "./types";

export const archChapters: Chapter[] = [
  {
    id: "react-pattern",
    stage: "arch",
    order: 10,
    title: "ReAct 与控制循环：Agent 的心跳",
    subtitle: "思考→行动→观察的循环如何运转，以及终止条件与护栏怎么设计。",
    minutes: 17,
    tags: ["ReAct", "循环", "护栏"],
    terms: ["ReAct 范式", "智能体循环"],
    sections: [
      {
        heading: "ReAct 的三段式轨迹",
        paragraphs: [
          "ReAct 让模型每一步都显式产出「Thought（我该怎么想）→ Action（调用什么工具）→ Observation（工具返回了什么）」，再基于观察进入下一轮思考。",
          "它的价值不只是效果，更是可调试性：当 Agent 出错时，你能从轨迹里看到它是在哪一步想歪了——是信息不足、工具选错，还是结果被误读。",
        ],
        codes: [
          {
            language: "text",
            filename: "trajectory.log",
            caption: "现代函数调用模型把这套格式内化了，但轨迹的形态没有变。",
            code: `Thought: 需要先确认用户所在城市，再查天气。
Action:  get_user_profile(user_id="u_1024")
Observation: {"city": "北京"}
Thought: 有城市了，查未来 24 小时天气。
Action:  get_weather(city="北京", days=1)
Observation: {"temp": 31, "rain": 0.7}
Thought: 有降水概率，建议改室内运动。
Answer:  明天北京 31°C 且有 70% 降雨概率，建议改为室内训练。`,
          },
        ],
      },
      {
        heading: "控制循环：什么时候必须停",
        paragraphs: [
          "自主性是把双刃剑。每个 Agent 循环都应至少有三道刹车：最大步数、时间与预算上限、无进展检测（连续两轮工具调用与参数完全相同即视为卡死）。",
          "停止不等于失败。设计一个明确的「部分完成」返回结构：已完成的步骤、未解决的问题、建议的人工介入点，比无限重试有价值得多。",
        ],
        callout: {
          type: "key",
          text: "无进展检测是性价比最高的一道护栏：它能在模型开始绕圈的第 2 轮就止损，而不是第 20 轮账单到账后才发现。",
        },
      },
      {
        heading: "从 ReAct 到计划驱动",
        paragraphs: [
          "纯 ReAct 是「走一步看一步」，在长任务里容易局部最优、忘记全局目标。常见改进：先产出显式计划（TODO 列表），执行中持续更新计划状态，把「当前该做第几项」重新注入上下文。",
          "这也解决了长任务最典型的失败：跑了 30 步之后，模型已经忘了最初的目标是什么。",
        ],
        list: [
          "短任务（≤5 步）→ 纯 ReAct 足够",
          "长任务 → 计划 + 逐步执行 + 状态回写",
          "关键节点 → 阶段性小结，防止目标漂移",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Agent 陷入重复调用同一工具同一参数时，最该依赖的机制是？",
        options: ["提高温度", "无进展检测 + 最大步数上限", "换模型", "增加工具数量"],
        answer: 1,
        explain: "确定性护栏负责止损；调温度或换模型都不能保证不再绕圈。",
      },
      {
        id: "q2",
        prompt: "ReAct 轨迹对调试的核心价值是？",
        options: [
          "减少 token 消耗",
          "把黑盒决策变成可定位的「思考-行动-观察」步骤",
          "让模型不需要工具",
          "自动修复错误",
        ],
        answer: 1,
        explain: "能看到模型基于什么信息做了什么决定，才能定位是哪一步出了问题。",
      },
    ],
  },
  {
    id: "planning-reflection",
    stage: "arch",
    order: 11,
    title: "规划与反思：让 Agent 先想清楚再做",
    subtitle: "任务拆解、计划修订、生成者-评审者双角色，以及它们各自的代价。",
    minutes: 16,
    tags: ["规划", "反思", "自我修正"],
    terms: ["规划", "反思"],
    sections: [
      {
        heading: "两种规划风格",
        paragraphs: [
          "先规划后执行（Plan-then-Execute）：一次性产出完整步骤清单再逐条执行，适合结构清晰、信息完备的任务。缺点是中途出现新信息时不够灵活。",
          "边做边调整（Interleaved）：每完成一步重新评估计划，适合信息逐步暴露的探索型任务。实践中通常是混合式：粗规划 + 每步局部修正。",
        ],
        codes: [
          {
            language: "json",
            caption: "把计划变成可追踪的结构，而不是自由文本。",
            code: `{
  "goal": "把站内搜索从关键词升级为语义搜索",
  "steps": [
    { "id": 1, "desc": "梳理现有搜索调用点", "status": "done" },
    { "id": 2, "desc": "选定嵌入模型并跑离线对比", "status": "in_progress" },
    { "id": 3, "desc": "建索引与增量更新任务", "status": "todo" },
    { "id": 4, "desc": "灰度 5% 流量并加评估集", "status": "todo" }
  ]
}`,
          },
        ],
      },
      {
        heading: "反思：用第二个角色挑毛病",
        paragraphs: [
          "反思（Reflection）的核心是角色分离：生成者产出草稿，评审者按明确标准挑错，再由生成者修订。评审提示词要具体（「检查是否有未闭合的资源、是否漏了权限校验」），而不是「请检查是否正确」。",
          "也可以用更强的模型或不同模型做评审者，交叉验证效果更好。",
        ],
        callout: {
          type: "pitfall",
          text: "反思会把 token 消耗乘以 2~3 倍。只在质量真正敏感的地方启用（代码生成、长文写作、关键结论），别对每次简单问答都跑一遍自我批评。",
        },
      },
      {
        heading: "何时值得引入规划",
        paragraphs: [
          "经验判断：如果任务在 3 步内能完成，直接 ReAct；步骤多、依赖关系复杂、需要中途汇报进度时，显式计划带来的收益才超过它的开销。",
          "计划本身也是给用户看的：一份可见的 TODO 让「Agent 在干什么」变得可预期，是产品体验的重要部分。",
        ],
        list: [
          "步骤 ≤3：不要引入规划开销",
          "跨系统、多阶段：显式计划 + 状态回写",
          "质量敏感：生成-评审-修订循环",
          "长任务：阶段性小结，防目标漂移",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "评审者提示词怎么写才有效？",
        options: [
          "「请检查以上内容是否正确」",
          "给出具体检查清单（边界条件、权限、未闭合资源等）并逐条判定",
          "「你是世界顶级评审专家」",
          "让评审者自由发挥，不要约束",
        ],
        answer: 1,
        explain: "具体标准才能产生可执行的批评；空泛要求通常只会得到「看起来没问题」。",
      },
      {
        id: "q2",
        prompt: "关于反思机制，正确的取舍是？",
        options: [
          "所有任务都应加反思，效果一定更好",
          "反思会增加成倍 token 成本，只在质量敏感处启用",
          "反思只能由同一个模型完成",
          "反思可以完全替代测试",
        ],
        answer: 1,
        explain: "反思有真实成本，且不能替代确定性验证（编译、测试、校验）。",
      },
    ],
  },
  {
    id: "task-decomposition",
    stage: "arch",
    order: 12,
    title: "任务分解与路由：把大问题切成小合同",
    subtitle: "分解粒度、模型路由与成本分层，让简单问题走便宜的路。",
    minutes: 15,
    tags: ["分解", "路由", "成本"],
    terms: ["路由", "上下文工程"],
    sections: [
      {
        heading: "分解的本质是缩小上下文",
        paragraphs: [
          "把大任务切成子任务，最大的收益不是「并行」，而是每个子任务只需要一小块相关上下文。上下文越聚焦，模型出错率越低、成本也越小。",
          "好的子任务应当：有明确输入、有可验证输出、失败时只需重做这一小块。判断标准是——你能不能用一句话写清它的验收条件。",
        ],
        callout: {
          type: "key",
          text: "如果两个子任务之间需要传递大量上下文才能理解彼此，说明它们本来就该是一个任务。",
        },
      },
      {
        heading: "路由：按难度分配模型",
        paragraphs: [
          "生产系统里最省钱的一招是分层路由：简单分类、抽取、改写走便宜的小模型；只有判断为复杂推理时才升级到强模型。",
          "路由实现可以是规则（关键词/长度/意图分类器），也可以让一个小模型先做判断。关键是把路由决策记进日志，方便后续校准。",
        ],
        codes: [
          {
            language: "python",
            caption: "先分类难度，再决定用哪一档模型。",
            code: `tier = classify_difficulty(query)   # 规则或小模型，temperature=0
model = {"easy": "small-cheap", "medium": "mid", "hard": "flagship"}[tier]

resp = llm(model=model, messages=msgs, temperature=0)
trace.log({"tier": tier, "model": model, "tokens": resp.usage})  # 便于校准路由`,
          },
        ],
      },
      {
        heading: "失败隔离与重试边界",
        paragraphs: [
          "子任务化后，单个环节失败不应拖垮全局：为每个子任务设置重试上限与降级产物（例如「这一步没拿到结果，用兜底值继续，并在最终报告里标注」）。",
          "并行分解要警惕放大效应：一个错误的前提并行跑 5 次，你会得到 5 份同样错误的结论，还多花了 5 倍钱。",
        ],
        list: [
          "每个子任务独立可验证",
          "设置重试上限与降级产物",
          "并行前先确认前提可靠",
          "路由决策入日志，定期校准",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "任务分解最主要的收益是？",
        options: [
          "让代码文件变短",
          "每个子任务只需聚焦小块相关上下文，降低出错率与成本",
          "一定可以并行执行",
          "不再需要评估",
        ],
        answer: 1,
        explain: "上下文聚焦是核心；并行只是附带可能，且需要前提可靠。",
      },
      {
        id: "q2",
        prompt: "模型路由的典型目的是？",
        options: ["让界面更好看", "把简单请求分配给便宜模型以控制成本与延迟", "避免使用工具", "替代提示词工程"],
        answer: 1,
        explain: "分层路由是成本优化的第一杠杆：难题才升级到大模型。",
      },
    ],
  },
  {
    id: "multi-agent",
    stage: "arch",
    order: 13,
    title: "多智能体协作：什么时候值得拆成多个脑",
    subtitle: "监督者、流水线、群聊三种拓扑，以及「不要为炫技而拆分」的判断准则。",
    minutes: 17,
    tags: ["多智能体", "拓扑", "协调"],
    terms: ["多智能体", "路由"],
    sections: [
      {
        heading: "三种常见拓扑",
        paragraphs: [
          "监督者-执行者（Orchestrator-Workers）：一个协调者负责拆解与分派，多个专家 Agent 各司其职（检索、编码、评审）。这是最稳、最常用的一种。",
          "流水线（Pipeline）：按固定顺序传递产物，如调研→写作→校对。本质是工作流，只是每个节点是 Agent。",
          "群聊（Group Chat）：所有 Agent 共享一条消息流，靠讨论收敛。研究价值高、生产可控性差，慎用。",
        ],
        callout: {
          type: "key",
          text: "多智能体的真实收益来自上下文隔离与职责单一——每个 Agent 只看到自己需要的信息。如果只是把提示词拆成几段轮流跑，那还是单 Agent。",
        },
      },
      {
        heading: "协调成本与错误放大",
        paragraphs: [
          "每多一个 Agent，就多一次信息传递失真：上游 Agent 总结错了，下游会基于错误结论自信地继续，且更难发现。",
          "因此必须设计交接契约：Agent 之间传递的不是自由文本闲聊，而是结构化产物（带来源、带置信度、带未完成项）。",
        ],
        codes: [
          {
            language: "json",
            caption: "Agent 之间的交接件应当可验证、可追溯。",
            code: `{
  "from": "researcher",
  "to": "writer",
  "findings": [
    { "claim": "混合检索优于纯向量检索", "source": "docs/rag-eval.md#L42", "confidence": 0.9 }
  ],
  "gaps": ["缺少 2026 年后的对比数据"],
  "next_suggested": "writer 基于 findings 成稿，gaps 需在文末声明"
}`,
          },
        ],
      },
      {
        heading: "先问三个问题再决定拆分",
        paragraphs: [
          "拆分前依次自问：单 Agent 加好工具能否解决？上下文是否真的需要隔离？各部分是否需要不同的模型或不同的权限？三个都答否，就别拆。",
          "多智能体的调试难度是乘法级的，收益却常常是边际的。生产系统里，「一个带好工具的 Agent」往往胜过「四个互相甩锅的 Agent」。",
        ],
        list: [
          "上下文互相污染严重 → 拆",
          "需要不同权限（只读检索 vs 可写执行）→ 拆",
          "各阶段适合不同模型 → 拆",
          "只是想让它显得更聪明 → 不拆",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "生产环境中最稳妥的多智能体拓扑通常是？",
        options: ["群聊", "监督者-执行者", "完全对等 P2P", "随机分派"],
        answer: 1,
        explain: "有明确协调者便于控制流程、成本与终止条件。",
      },
      {
        id: "q2",
        prompt: "决定要不要拆成多智能体，最不该作为理由的是？",
        options: ["上下文需要隔离", "不同阶段需要不同权限", "希望架构看起来更先进", "各阶段适合不同模型"],
        answer: 2,
        explain: "多智能体调试成本是乘法级的，必须用真实工程理由支撑。",
      },
    ],
  },
  {
    id: "framework-landscape",
    stage: "arch",
    order: 14,
    title: "框架生态与取舍：LangGraph / AutoGen / CrewAI 们",
    subtitle: "框架各自解决什么问题，以及为什么建议你先手写一遍循环。",
    minutes: 14,
    tags: ["框架", "选型", "生态"],
    terms: ["智能体循环", "多智能体"],
    sections: [
      {
        heading: "框架到底帮你做了什么",
        paragraphs: [
          "所有 Agent 框架本质都在做四件事：管理消息与状态、封装工具调用、提供控制流（分支/循环/并行）、加上可观测与重试。认清这四点，看任何框架都不迷糊。",
          "LangGraph 把流程建模成图与状态机，控制力最强，适合复杂分支与持久化；AutoGen 与 CrewAI 侧重多 Agent 的角色与消息协作；Pydantic AI 一类强调类型与结构化输出；Vercel AI SDK 面向前端流式接入。",
        ],
        list: [
          "需要复杂状态机、人工中断恢复 → LangGraph",
          "研究多角色协作与消息拓扑 → AutoGen / CrewAI",
          "重类型安全与工程规范 → Pydantic AI",
          "Web 前端流式对话与工具 → Vercel AI SDK",
        ],
      },
      {
        heading: "先手写一遍，再用框架",
        paragraphs: [
          "手写一个 60 行的 Agent 循环（消息列表 + 工具分发 + 终止条件）是理解成本最低的投资。做完这一步，框架的抽象对你就不再是黑盒，出问题时你也知道该在哪一层排查。",
          "框架的隐性成本：升级破坏兼容、抽象泄漏时难以定位、把简单需求实现得绕路。",
        ],
        codes: [
          {
            language: "python",
            caption: "手写循环让你看清框架到底封装了什么。",
            code: `def agent(goal, tools, max_steps=12):
    msgs = [{"role": "user", "content": goal}]
    for _ in range(max_steps):
        m = llm(msgs, tools=[t.schema for t in tools])
        if not m.tool_calls:
            return m.content
        msgs.append(m)
        for c in m.tool_calls:
            msgs.append({"role": "tool", "tool_call_id": c.id,
                         "content": tools[c.function.name].run(c.function.arguments)})
    return PARTIAL_DONE(msgs)`,
          },
        ],
        callout: {
          type: "tip",
          text: "选型判断题：如果你的流程能用一张明确的图描述，选图式框架；如果核心是角色分工，选多 Agent 框架；如果两者都不明显，先用 SDK 裸写。",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "学习框架前建议先手写 Agent 循环，主要理由是？",
        options: [
          "框架都要收费",
          "理解框架封装了什么，出问题才知道在哪层排查",
          "手写性能一定更好",
          "框架不支持工具调用",
        ],
        answer: 1,
        explain: "框架的四件事（状态、工具、控制流、可观测）一旦亲手实现过，抽象就不再是黑盒。",
      },
      {
        id: "q2",
        prompt: "需要复杂分支、循环与人工中断恢复时，较合适的选择是？",
        options: ["图/状态机式框架（如 LangGraph）", "纯提示词", "只用前端 SDK", "随机重启脚本"],
        answer: 0,
        explain: "显式状态机对复杂控制流与断点续跑支持最好。",
      },
    ],
  },
];
