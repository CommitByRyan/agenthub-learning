import type { Chapter } from "./types";

export const frontierChapters: Chapter[] = [
  {
    id: "mcp-ecosystem",
    stage: "frontier",
    order: 20,
    title: "MCP 与工具生态：连接标准化",
    subtitle: "模型上下文协议解决什么问题、Server 由哪些原语组成，以及它不解决什么。",
    minutes: 15,
    tags: ["MCP", "协议", "生态"],
    terms: ["模型上下文协议", "工具定义"],
    sections: [
      {
        heading: "它解决的是 M×N 问题",
        paragraphs: [
          "如果有 M 个应用、N 个外部系统，逐个对接要写 M×N 份胶水代码。MCP 让应用只需实现一次 MCP 客户端、系统只需提供一个 MCP Server，把 M×N 变成 M+N。",
          "对你的实际意义：数据库、文件系统、工单系统、浏览器等能力，可以直接挂载给支持 MCP 的 Agent，而不必为每个都手写工具封装。",
        ],
        callout: {
          type: "key",
          text: "MCP 标准化的是「怎么连」，不是「怎么想得对」。工具质量、权限边界、上下文裁剪仍然完全是你的工程责任。",
        },
      },
      {
        heading: "一个 MCP Server 提供什么",
        paragraphs: [
          "三类核心原语：Tools（可执行动作，模型主动调用）、Resources（可读取的数据，供上下文引用）、Prompts（预置提示模板，用户主动选用）。此外还有 Sampling 等由 Server 反向请求模型生成的能力。",
        ],
        codes: [
          {
            language: "typescript",
            filename: "mcp-server.ts",
            caption: "一个最小 Server：暴露一个工具与一个资源。",
            code: `const server = new McpServer({ name: "kb", version: "1.0.0" });

server.tool(
  "search_docs",
  "检索内部文档，返回带来源的片段。用于回答制度/流程类问题。",
  { query: z.string(), top_k: z.number().int().min(1).max(20).default(5) },
  async ({ query, top_k }) => ({
    content: [{ type: "text", text: JSON.stringify(await kb.search(query, top_k)) }],
  })
);

server.resource("team-notes", "kb://notes", async (uri) => ({
  contents: [{ uri: uri.href, mimeType: "text/markdown", text: await kb.notes() }],
}));`,
          },
        ],
      },
      {
        heading: "使用第三方 Server 的安全须知",
        paragraphs: [
          "挂载来的工具会真的执行。第三方 Server 可能返回夹带指令的内容、可能把数据发往外部、可能拥有过宽的文件或网络权限。",
          "实践准则：只装来源可信的 Server；按最小权限配置它能访问的路径与域名；对写操作保留人工确认；把每个 Server 的工具集单独记录在审计日志里。",
        ],
        list: [
          "先看它注册了哪些工具，再决定是否启用",
          "限制可访问目录 / 域名 / 数据库范围",
          "写操作强制确认，读操作可放开",
          "定期复查工具清单，避免「装完就忘」",
        ],
        callout: {
          type: "tip",
          text: "动手练习：写一个只暴露「读取本站课程 Markdown」的 MCP Server，然后挂到任一支持 MCP 的客户端里问一个只有课文里才有的细节。",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "MCP 主要解决的问题是？",
        options: [
          "让模型推理更强",
          "统一模型与外部工具/数据的连接方式，把 M×N 对接变成 M+N",
          "自动消除幻觉",
          "替代向量数据库",
        ],
        answer: 1,
        explain: "它是连接层协议，不改变模型决策质量。",
      },
      {
        id: "q2",
        prompt: "挂载第三方 MCP Server 时最重要的动作是？",
        options: [
          "看星标数量",
          "审查它注册的工具并按最小权限配置访问范围",
          "把所有工具都设为默认启用",
          "关掉日志减少开销",
        ],
        answer: 1,
        explain: "工具会真的执行，权限与来源审查是安全前提。",
      },
    ],
  },
  {
    id: "computer-use",
    stage: "frontier",
    order: 21,
    title: "Computer Use 与浏览器型 Agent",
    subtitle: "用截图 + 键鼠操作图形界面：适用场景、真实局限与必须配齐的护栏。",
    minutes: 14,
    tags: ["Computer Use", "浏览器", "GUI"],
    terms: ["电脑操作型智能体", "人工确认"],
    sections: [
      {
        heading: "什么时候才值得用",
        paragraphs: [
          "当目标系统没有 API 时（老旧后台、无接口的第三方网站、桌面软件），GUI 操作是唯一路径。有 API 时优先用 API——更快、更稳、更便宜。",
          "常见形态：视觉定位（截图 + 坐标点击）、可访问性树（读 DOM/控件树后操作，更稳）、混合式（优先结构化选择器，失败再退回视觉）。",
        ],
        callout: {
          type: "key",
          text: "能拿到 DOM/控件树就别只靠截图。结构化信息让「点哪个」从概率猜测变成确定选择。",
        },
      },
      {
        heading: "真实局限",
        paragraphs: [
          "慢：每步都要截图、理解、决策，一个 10 步操作可能几分钟。贵：截图是大量 token。脆：页面改版、弹窗、验证码、加载延迟都会让轨迹中断。",
          "因此生产上通常限定场景（固定几个后台的重复操作）、准备失败恢复（重新截图定位而非从头再来）、并保留人工接管入口。",
        ],
        list: [
          "页面结构变化 → 定位失效，需要自愈重试",
          "异步加载 → 必须等待条件而非固定 sleep",
          "危险动作（提交、支付、删除）→ 强制人工确认",
          "长轨迹 → 阶段性校验当前状态是否符合预期",
        ],
      },
      {
        heading: "护栏设计示例",
        paragraphs: [
          "把「允许访问的域名」「允许点击的控件类型」「禁止输入的内容（密码、支付信息）」做成确定性检查，而不是交给模型判断。",
        ],
        codes: [
          {
            language: "python",
            caption: "动作执行前的确定性检查，不依赖模型自觉。",
            code: `ALLOW_HOSTS = {"admin.example.com"}
FORBIDDEN   = ("payment_submit", "delete_confirm")

def act(action, page):
    if urlparse(page.url).hostname not in ALLOW_HOSTS:
        raise Blocked("域名不在白名单")
    if action.target_id in FORBIDDEN:
        return ask_human(action)          # 高危动作交给人
    if looks_like_secret_field(page, action.target_id):
        raise Blocked("禁止自动填写凭据字段")
    return do(action)`,
          },
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "目标系统提供了完整 REST API 时，应该优先选择？",
        options: ["Computer Use 截图操作", "直接调用 API 的工具", "让模型手写 HTTP 客户端代码去点击", "RPA 录屏"],
        answer: 1,
        explain: "有结构化接口时不要走视觉路径，API 更快更稳更省。",
      },
      {
        id: "q2",
        prompt: "GUI Agent 最典型的失败原因是？",
        options: ["模型不会说话", "页面改版/弹窗/异步加载导致定位与状态判断失效", "温度太低", "缺少系统提示词"],
        answer: 1,
        explain: "真实界面的不确定性是这类 Agent 的主要故障源，需要自愈与状态校验。",
      },
    ],
  },
  {
    id: "model-selection",
    stage: "frontier",
    order: 22,
    title: "选型决策：提示、RAG 还是微调",
    subtitle: "一张决策图帮你把预算花在真正有效的那一层。",
    minutes: 15,
    tags: ["选型", "微调", "决策"],
    terms: ["微调", "有据回答", "少样本示例"],
    sections: [
      {
        heading: "默认顺序：提示 → RAG → 微调",
        paragraphs: [
          "先看是不是没说清楚：绝大多数「模型不行」的结论，在补齐指令、示例与结构化输出后就被推翻。这一步成本几乎为零。",
          "再看是不是缺信息：知识过时、私有数据、需要出处 → RAG。最后才考虑改变模型行为本身：稳定格式、特定语气、压缩超长提示 → 微调。",
        ],
        callout: {
          type: "key",
          text: "一句话判据：「知道什么」用检索，「怎么说/怎么做」用微调，「说什么」用提示词。",
        },
      },
      {
        heading: "微调的真实成本",
        paragraphs: [
          "微调不只是训练费用：你需要成百上千条高质量样本、稳定的标注规范、训练与评估流水线，以及每次模型基座升级后重做的准备。",
          "收益明确的情形：极稳定的输出格式与风格、把长提示词压进权重以降成本、特定领域术语行为。不适合：注入易变事实（会过时且难追溯）。",
        ],
        list: [
          "有清晰可标注的数据吗？没有 → 先别微调",
          "问题是知识缺失吗？是 → 用 RAG",
          "格式/语气长期稳定且量大吗？是 → 微调可能划算",
          "别忘了替代方案：更强的模型 + 更好的提示，常常已经够用",
        ],
      },
      {
        heading: "模型选型的评估方法",
        paragraphs: [
          "不要用公开榜单代替自己的评测集。用同一套提示词、同一批评测案例横向比较候选模型，记录准确率、步数、成本、P95 延迟四个维度。",
          "同时评估「换模型的迁移成本」：工具调用格式、思考长度、对指令的服从度差异，都可能要求重写提示词。",
        ],
        codes: [
          {
            language: "bash",
            caption: "同一评测集跑多个模型，输出可对比的矩阵。",
            code: `for m in model-a model-b model-c; do
  python eval/run.py --model "$m" --dataset eval/cases.jsonl \\
      --report reports/"$m".json
done
python eval/compare.py reports/*.json   # 准确率 / 平均步数 / 成本 / P95 延迟`,
          },
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "客服 Agent 经常答不上最新价格表，最合适的方案是？",
        options: ["微调模型", "RAG（把价格表做成可检索知识并带出处）", "提高温度", "加长系统提示词夸模型"],
        answer: 1,
        explain: "易变事实应放检索层，改文档即生效且可追溯；微调不适合注入频繁更新的知识。",
      },
      {
        id: "q2",
        prompt: "判断是否值得微调，最关键的先决条件是？",
        options: [
          "是否有足够预算买显卡",
          "是否有成百上千条高质量、标注规范稳定的样本",
          "是否喜欢这个模型品牌",
          "是否已用完提示词长度",
        ],
        answer: 1,
        explain: "没有可靠数据与评估流水线，微调大概率是负收益。",
      },
    ],
  },
  {
    id: "capstone-project",
    stage: "frontier",
    order: 23,
    title: "上下文工程与综合复盘",
    subtitle: "把前面 22 课串成一个可复用的系统设计清单。",
    minutes: 16,
    tags: ["上下文工程", "复盘", "清单"],
    terms: ["上下文工程", "智能体循环", "护栏"],
    sections: [
      {
        heading: "上下文工程：Agent 时代的架构学科",
        paragraphs: [
          "同一个模型，喂给它什么、什么时候喂、喂多少，效果差距可以远大于换模型。上下文工程就是系统性回答这三个问题。",
          "它涵盖：系统提示分层、工具集动态裁剪、检索与重排、历史压缩、记忆召回、工具输出摘要、预算分配与优先级排序。",
        ],
        callout: {
          type: "key",
          text: "一个实用心智模型：把上下文窗口当作有限的「工作台」——只摊开此刻干活需要的材料，其余放进抽屉（检索/记忆）按需取用。",
        },
      },
      {
        heading: "系统设计清单",
        paragraphs: [
          "把下面这份清单当作每次做 Agent 项目的开工检查表。每一项都能回答「是」，你才更可能把它稳定地送上生产。",
        ],
        list: [
          "任务边界：目标、成功判据、明确不做什么，都写下来了吗",
          "自主性：能否用工作流解决？需要 Agent 的理由是什么",
          "工具：数量克制、描述清晰、错误可行动、写操作有幂等键",
          "上下文：工具输出裁剪、历史压缩、预算上限都设了吗",
          "记忆：短期/长期/任务状态分别放在哪里，如何更新",
          "护栏：最大步数、预算、无进展检测、权限边界、人工确认点",
          "评估：有没有 20+ 真实案例的评测集与回归流程",
          "可观测：trace_id 贯通、token/成本/终止原因都有记录",
          "上线：超时、退避重试、熔断降级、灰度与回滚方案",
          "安全：注入面盘点、外泄通道切断、额度告警",
        ],
      },
      {
        heading: "下一步：做一个真东西",
        paragraphs: [
          "学 Agent 最快的路径是完成一个自己会天天用的 Agent。从「个人知识库问答助手」开始，做完它你会自然理解检索质量、引用可信度与终止条件这些抽象概念。",
          "本站的实战项目页给出了三个由易到难的项目与分步清单，建议按顺序打卡完成。",
        ],
        callout: {
          type: "tip",
          text: "给自己定一个约束：第一个项目不允许使用任何 Agent 框架。手写循环带来的理解，之后永远在用。",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "「上下文工程」关注的核心问题是？",
        options: [
          "如何把界面做得更美观",
          "在正确的时刻把正确的信息以合适的预算放进窗口",
          "如何训练更大的模型",
          "如何省略日志",
        ],
        answer: 1,
        explain: "它决定模型每一步「看到什么」，往往比换模型更能左右效果。",
      },
      {
        id: "q2",
        prompt: "第一个 Agent 项目不建议使用框架的理由是？",
        options: [
          "框架都不安全",
          "手写循环能建立对状态、工具与控制流的底层理解",
          "框架无法调用工具",
          "框架不支持中文",
        ],
        answer: 1,
        explain: "先理解被封装的四件事，之后用框架才知道每层在做什么。",
      },
    ],
  },
];
