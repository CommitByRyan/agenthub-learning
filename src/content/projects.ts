import type { Project } from "./types";

export const PROJECTS: Project[] = [
  {
    id: "p-kb-assistant",
    title: "个人知识库问答助手",
    difficulty: "入门",
    summary:
      "把你收藏的文章、笔记、文档变成一个可提问的问答系统：检索、引用出处、拒绝回答无依据的问题。这是理解 RAG 全链路最好的第一个项目。",
    prerequisites: ["rag-basics", "rag-engineering", "structured-output", "prompt-engineering"],
    steps: [
      { id: "s1", text: "收集 30~50 篇自己的资料，导出为 Markdown 或纯文本" },
      { id: "s2", text: "实现按标题/段落递归切分，chunk 600 token、重叠 90，并保存标题路径等元数据" },
      { id: "s3", text: "选定嵌入模型，把片段编码后写入向量库（pgvector 或轻量本地库）" },
      { id: "s4", text: "实现检索函数：top_k=5，返回片段 + 来源标识" },
      { id: "s5", text: "写生成提示词：只依据 <context> 回答，资料不足必须回答「无法确定」，输出带 citations 的 JSON" },
      { id: "s6", text: "手写 20 个真实问题作为评测集，标注期望来源文档" },
      { id: "s7", text: "跑一轮评估：先检查召回是否含正确材料，再判断问题出在检索还是生成" },
      { id: "s8", text: "加入混合检索或重排序，对比评测集分数变化" },
      { id: "s9", text: "做最小界面：提问框 + 答案 + 可点击的出处链接" },
    ],
    acceptance: [
      "回答中的每个事实性断言都能对应到某个引用片段",
      "对知识库中没有的问题，明确回答「无法确定」而不是编造",
      "评测集召回命中率与答案正确率有基线数字，且第二次改动后能对比",
    ],
  },
  {
    id: "p-task-agent",
    title: "多工具任务型 Agent",
    difficulty: "进阶",
    summary:
      "一个能接自然语言指令、自主决定调用哪几个工具、并在预算内完成任务的助手（例如「把这周的客户反馈分类并建工单」）。重点练工具设计、控制循环与护栏。",
    prerequisites: [
      "function-calling",
      "tool-design",
      "react-pattern",
      "agent-memory",
      "agent-security",
      "observability",
    ],
    steps: [
      { id: "s1", text: "定义 4~6 个工具 Schema，其中至少 2 个是写操作，并为写操作设计幂等键" },
      { id: "s2", text: "手写 Agent 循环（不使用框架）：消息列表 + 工具分发 + 最大步数" },
      { id: "s3", text: "实现无进展检测：连续两轮相同工具与参数即中止" },
      { id: "s4", text: "工具返回统一做字段裁剪与摘要，避免整包塞回上下文" },
      { id: "s5", text: "为写操作接入人工确认：展示完整参数供人批准" },
      { id: "s6", text: "输出结构化 trace：每步记录模型、token、成本、工具、耗时、终止原因" },
      { id: "s7", text: "实现历史压缩：超预算时把早期消息压成保留目标与决策的摘要" },
      { id: "s8", text: "构造 15 个任务用例（含 3 个必须拒绝或必须确认的），跑通并统计成功率与平均步数" },
      { id: "s9", text: "做一次成本优化：按 trace 找出最贵的步骤并改进，对比优化前后" },
    ],
    acceptance: [
      "任何一次运行都有完整可回放的 trace",
      "危险动作 100% 经过确认，无法被提示词绕过",
      "重复执行同一任务不产生重复副作用（幂等生效）",
      "达到步数/预算上限时返回「部分完成」结构而非报错或死循环",
    ],
  },
  {
    id: "p-multi-agent",
    title: "多智能体内容生产流水线",
    difficulty: "挑战",
    summary:
      "调研 → 撰写 → 评审 → 修订的多角色流水线，练上下文隔离、交接契约与质量评估。核心难点不是让 Agent 说话，而是让它们之间的产物可验证。",
    prerequisites: [
      "multi-agent",
      "planning-reflection",
      "task-decomposition",
      "agent-evaluation",
      "cost-latency",
      "deployment",
    ],
    steps: [
      { id: "s1", text: "先证明单 Agent 不够用：记录单提示跑同样任务时的上下文污染问题" },
      { id: "s2", text: "定义角色与权限：调研只读检索、撰写无检索权限、评审只输出问题清单" },
      { id: "s3", text: "设计 Agent 间交接 Schema：findings 带来源与置信度、gaps 显式声明" },
      { id: "s4", text: "实现监督者：拆解任务、分派、检查每步产物是否满足验收条件" },
      { id: "s5", text: "评审环节用不同模型或不同提示，避免自我确认偏差" },
      { id: "s6", text: "加修订循环并限制最大轮数，观察边际收益何时归零" },
      { id: "s7", text: "建立质量评测集：10 个主题 + 评分标准，用模型评审 + 人工抽检校准" },
      { id: "s8", text: "统计端到端成本与延迟，尝试通过路由（简单环节用小模型）优化 30%" },
      { id: "s9", text: "写一份失败分析：哪一类任务流水线明显不如单 Agent，为什么" },
    ],
    acceptance: [
      "每个角色的权限边界在代码层被强制，而非依赖提示词",
      "交接件不合规时监督者能拒绝并重新分派",
      "有对比数据说明多智能体相对单 Agent 的质量提升与成本代价",
      "能明确指出该架构不适用的任务类型",
    ],
  },
];
