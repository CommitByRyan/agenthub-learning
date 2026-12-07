import type { Chapter } from "./types";

export const coreChapters: Chapter[] = [
  {
    id: "function-calling",
    stage: "core",
    order: 5,
    title: "Function Calling：Agent 的双手",
    subtitle: "模型只表达调用意图，执行与回填由你完成——这是 Agent 与世界交互的协议。",
    minutes: 17,
    tags: ["工具调用", "Schema", "循环"],
    terms: ["函数调用", "工具定义"],
    sections: [
      {
        heading: "调用协议的真实流程",
        paragraphs: [
          "你把工具列表（名称、描述、参数 Schema）随请求发给模型。模型判断需要外部信息时，不输出自然语言，而是输出一个结构化的调用意图：调用哪个函数、参数是什么。",
          "你的代码真正执行这个函数，把结果作为一条 tool 消息追加回对话，再次请求模型。模型基于结果继续推理，可能再调一次工具，也可能给出最终答案。",
        ],
        codes: [
          {
            language: "python",
            filename: "tool_loop.py",
            caption: "这就是第 1 课那个骨架的真实版本，只是工具调用由模型 API 原生提供。",
            code: `messages = [{"role": "user", "content": "北京明天适合跑步吗？"}]

while True:
    resp = client.chat.completions.create(model=MODEL, messages=messages, tools=TOOLS)
    msg = resp.choices[0].message
    if not msg.tool_calls:
        break                                    # 模型给出最终回答
    messages.append(msg)
    for call in msg.tool_calls:
        args = json.loads(call.function.arguments)
        out  = dispatch(call.function.name, **args)      # 你的白名单函数
        messages.append({"role": "tool", "tool_call_id": call.id,
                         "content": json.dumps(out, ensure_ascii=False)})
print(messages[-1].content)`,
          },
        ],
      },
      {
        heading: "工具描述就是提示词",
        paragraphs: [
          "模型选不选这个工具、参数填得对不对，几乎完全取决于 name 与 description 的写法。写「查询天气」远不如写「查询指定城市未来 7 天的天气，用于回答穿衣/运动建议」有效。",
          "同时写清「什么时候不该用」，避免模型为了用工具而用工具。参数用 enum、范围、required 收窄，能少犯一半错误。",
        ],
        callout: {
          type: "key",
          text: "把工具数量当作成本：20 个语义重叠的工具会让模型频繁选错。宁可 5 个好工具，不要 20 个模糊工具。",
        },
      },
      {
        heading: "并行调用与结果裁剪",
        paragraphs: [
          "现代模型支持一次返回多个 tool_calls，可并行执行（如同时查三个城市），显著降低延迟。执行前要注意幂等与限流。",
          "工具返回 50 条结果时，不要原样塞回上下文——只回传模型需要的字段或摘要。工具输出是 Agent 上下文膨胀的最大来源之一。",
        ],
        callout: {
          type: "pitfall",
          text: "常见事故：工具抛异常时直接崩溃或返回空字符串，模型以为「没有结果」继续胡编。应把错误本身作为结构化内容回传，例如 {\"error\":\"城市未找到\"}，让模型知道该改参数或换工具。",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "在 Function Calling 中，真正执行函数的是谁？",
        options: ["大模型", "调用方（你的代码）", "模型托管的云端沙箱", "向量数据库"],
        answer: 1,
        explain: "模型只产出调用意图 JSON，执行、鉴权、限流都在你的代码里。",
      },
      {
        id: "q2",
        prompt: "工具返回了 200 条记录，最佳做法是？",
        options: [
          "原样全部塞回上下文，信息越多越好",
          "只回传模型决策所需的字段或摘要",
          "丢弃结果重新调用",
          "把结果写入系统提示词",
        ],
        answer: 1,
        explain: "裁剪工具输出是控制 token 成本与噪声的关键手段。",
      },
    ],
  },
  {
    id: "tool-design",
    stage: "core",
    order: 6,
    title: "工具设计：为模型设计 API",
    subtitle: "粒度、命名、返回值与错误语义——面向「非人类使用者」的接口设计。",
    minutes: 15,
    tags: ["工具设计", "接口", "错误处理"],
    terms: ["工具定义", "护栏"],
    sections: [
      {
        heading: "工具是给「一个会犯错的实习生」用的",
        paragraphs: [
          "传统 API 面向程序员，可以依赖调用方读懂文档；Agent 工具面向模型，它记不住长文档、会混淆相似概念。因此工具设计要「意图导向」：一个工具做一件有业务意义的事。",
          "反面例子：search / search_v2 / search_advanced 三个工具同时存在。正面例子：一个 search 工具，用 type 参数区分范围。",
        ],
        list: [
          "动词清晰：get_ / create_ / update_ / cancel_，避免 do_stuff",
          "参数少而具体：能推断的别问模型要",
          "返回值可判断：包含「有没有结果」的明确信号",
          "副作用显式：写操作工具名里就带 create/delete，便于加人工确认",
        ],
      },
      {
        heading: "错误信息是提示词的一部分",
        paragraphs: [
          "工具失败时的返回内容，模型会当指令读。写「Error 500」它只能瞎猜；写「未找到该用户，请检查 user_id 是否为数字」它会主动修正参数重试。",
          "但要注意：错误信息里不要包含可被执行的指令文本，也不要把内部堆栈、密钥、SQL 回显给模型——这是间接提示注入与泄密的常见入口。",
        ],
        codes: [
          {
            language: "json",
            caption: "结构化、可行动、不含内部细节的错误契约。",
            code: `{
  "ok": false,
  "error_code": "NOT_FOUND",
  "hint": "订单号不存在，请确认是否为 12 位数字；不要重复尝试同一参数"
}`,
          },
        ],
      },
      {
        heading: "权限与幂等：给写操作装上刹车",
        paragraphs: [
          "只读工具可以放开跑，写工具（下单、删除、发信）必须单独对待：参数范围校验、幂等键、额度限制，高风险动作再加人工确认。",
          "模型重试是常态。如果 create_order 不幂等，一次网络抖动就可能产生三张订单。把 idempotency_key 作为必填参数，让模型自己生成并复用。",
        ],
        callout: {
          type: "tip",
          text: "动手练习：给你现有的三个内部接口各写一份工具 Schema，然后让同事「只读描述」猜用途与参数，猜不对就说明描述失败。",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "以下哪个工具设计更符合 Agent 场景？",
        options: [
          "提供 search、search_v2、search_advanced 三个工具",
          "提供一个 search 工具，用 type 枚举区分检索范围",
          "提供一个万能工具 do(action, args_json)",
          "把所有字段都设为必填",
        ],
        answer: 1,
        explain: "减少语义重叠的工具数量、用枚举收窄选择空间，能显著降低选错率。",
      },
      {
        id: "q2",
        prompt: "工具调用失败时，推荐返回什么？",
        options: [
          "空字符串，避免污染上下文",
          "HTTP 状态码 500 即可",
          "结构化错误码 + 可行动的提示（hint），不含内部堆栈",
          "直接抛异常终止 Agent",
        ],
        answer: 2,
        explain: "模型需要能读懂的失败原因才能修正；同时避免泄露内部信息或夹带可执行指令。",
      },
    ],
  },
  {
    id: "rag-basics",
    stage: "core",
    order: 7,
    title: "RAG 基础：给 Agent 装上资料库",
    subtitle: "为什么要检索、Embedding 与向量检索的直觉，以及它如何压制幻觉。",
    minutes: 16,
    tags: ["RAG", "Embedding", "检索"],
    terms: ["向量嵌入", "有据回答", "幻觉"],
    sections: [
      {
        heading: "为什么需要检索",
        paragraphs: [
          "模型参数里的知识有截止日期、不含你的私有数据、也无法引用出处。RAG（检索增强生成）在回答前先从外部知识库取相关片段，连同问题一起交给模型，要求「只依据这些资料回答」。",
          "它带来的三个直接收益：知识可更新（改文档即可）、可追溯（能给出处）、私有数据不出库（不必微调）。",
        ],
        codes: [
          {
            language: "python",
            filename: "rag_minimal.py",
            caption: "最小可用链路：检索 → 拼装 → 生成。",
            code: `hits = vector_search(query, top_k=5)          # 1. 找相关材料
context = "\\n\\n".join(f"[{h.doc_id}] {h.text}" for h in hits)

prompt = f"""只依据 <context> 回答，资料不足时回答「无法确定」。
<context>\\n{context}\\n</context>
问题：{query}
输出 JSON：{{"answer": str, "citations": [doc_id]}}"""

answer = llm(prompt)                            # 2. 带着依据生成`,
          },
        ],
      },
      {
        heading: "Embedding 的直觉",
        paragraphs: [
          "嵌入模型把文本映射成一个高维向量，语义相近的文本在空间中距离更近。「如何退款」与「退款流程是什么」字面几乎不重叠，但向量距离很近——这正是向量检索优于关键词匹配的地方。",
          "关键约束：查询与文档必须用同一个嵌入模型编码，换模型就要重建全部索引。",
        ],
        callout: {
          type: "key",
          text: "嵌入质量决定召回天花板。如果最相关的片段没被检索到，后面的提示词再精巧也救不回来。",
        },
      },
      {
        heading: "RAG 与微调：不是对手关系",
        paragraphs: [
          "RAG 解决「知道什么」（易变的事实、私有数据），微调解决「怎么说、怎么做」（格式、语气、领域行为）。需要频繁更新的知识用 RAG，需要稳定风格与格式才考虑微调。",
        ],
        list: [
          "知识每天变 → RAG",
          "需要引用出处 → RAG",
          "固定专业语气/格式 → 微调或长提示词",
          "两者可以叠加使用",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "RAG 最直接解决不了的问题是？",
        options: ["知识过时", "私有数据无法访问", "模型的算术能力弱", "回答无法追溯出处"],
        answer: 2,
        explain: "RAG 提供外部知识来源，不改变模型本身的推理与计算能力。",
      },
      {
        id: "q2",
        prompt: "关于 Embedding，下列说法正确的是？",
        options: [
          "查询和文档可以用不同模型编码",
          "语义相近的文本向量距离更近",
          "向量维度越大一定越准",
          "Embedding 只能处理英文",
        ],
        answer: 1,
        explain: "嵌入的本质是把语义映射为空间距离；同一套索引必须使用同一模型编码。",
      },
    ],
  },
  {
    id: "rag-engineering",
    stage: "core",
    order: 8,
    title: "RAG 工程化：切分、混合检索与重排序",
    subtitle: "把「能跑」的 RAG 调到「答得准」，每个环节的常见取舍与诊断顺序。",
    minutes: 19,
    tags: ["Chunking", "Rerank", "评估"],
    terms: ["文本切分", "重排序", "混合检索", "向量数据库"],
    sections: [
      {
        heading: "切分决定一切",
        paragraphs: [
          "切分（chunking）是 RAG 质量的地基。按固定字数暴力切会切断语义；按标题/段落递归切分并保留重叠（约 10~15%）通常更好。300~800 token 是常见起点。",
          "同时为每个片段保存元数据：所属文档、标题路径、更新时间、权限标签。元数据既能用于过滤（只检索用户有权看的文档），也能帮模型理解上下文来源。",
        ],
        codes: [
          {
            language: "python",
            caption: "递归切分：先按标题，再按段落，最后按长度兜底。",
            code: `chunks = RecursiveCharacterTextSplitter(
    separators=["\\n## ", "\\n\\n", "\\n", "。", " "],
    chunk_size=600, chunk_overlap=90,
    length_function=count_tokens,
)
docs = chunks.split_documents(pages)
for d in docs:
    d.metadata |= {"path": d.page_title_path, "updated": d.ts}   # 供过滤与引用`,
          },
        ],
      },
      {
        heading: "召回：向量 + 关键词的混合检索",
        paragraphs: [
          "向量检索擅长语义近似，但对专有名词、错误码、编号这类精确匹配会失手；BM25 关键词检索恰好互补。两路结果用 RRF（倒数排名融合）合并，是稳定的默认方案。",
          "先做元数据过滤（权限、时间、类型）再算相似度，既准又省。",
        ],
        callout: {
          type: "key",
          text: "调 RAG 的诊断顺序永远是：先看召回有没有相关材料，再看重排有没有排上来，最后才看生成提示词。跳过前两步调提示词是白费力气。",
        },
      },
      {
        heading: "重排序与上下文组装",
        paragraphs: [
          "向量召回追求快与全（top 50），重排序模型（cross-encoder）逐对精算相关性（top 5）。这一步通常能带来最明显的质量提升，代价是额外几十毫秒延迟。",
          "组装上下文时：把最相关片段放在开头与结尾（利用首尾注意力优势）、去重、控制总长度、给每个片段编号以便模型输出引用。",
        ],
        list: [
          "召回 top 50 → 重排 top 5：性价比最高的默认组合",
          "片段去重，避免同一内容占三份预算",
          "为片段编号，让答案能带出处",
          "答案后做引用一致性校验：断言是否真有所引片段支撑",
        ],
        callout: {
          type: "pitfall",
          text: "常见坑：把「检索不到」误判为「模型不行」。人工检查一次召回结果，往往发现是切分把答案切散了，或者查询本身需要改写（把「它」换成实体名再检索）。",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "RAG 效果不好时，正确的诊断顺序是？",
        options: [
          "先换更大的模型",
          "先看召回是否含相关材料，再看重排，最后看生成",
          "先重写系统提示词",
          "先把 chunk_size 调到 50",
        ],
        answer: 1,
        explain: "检索是天花板，材料没进来时任何生成端优化都无效。",
      },
      {
        id: "q2",
        prompt: "为什么要做混合检索（向量 + BM25）？",
        options: [
          "为了降低存储成本",
          "向量检索对精确匹配（专有名词、编号）会失手，关键词检索互补",
          "因为 BM25 更准",
          "为了避免使用嵌入模型",
        ],
        answer: 1,
        explain: "两路召回各有强弱，RRF 融合能同时保住语义近似与精确匹配。",
      },
    ],
  },
  {
    id: "agent-memory",
    stage: "core",
    order: 9,
    title: "Agent 记忆：短期上下文与长期知识",
    subtitle: "消息历史压缩、跨会话记忆写入与更新策略，让 Agent 不失忆也不越记越脏。",
    minutes: 16,
    tags: ["记忆", "上下文管理", "状态"],
    terms: ["短期记忆", "长期记忆", "上下文工程"],
    sections: [
      {
        heading: "短期记忆：管理一条会膨胀的消息列表",
        paragraphs: [
          "Agent 跑久了消息必然超窗。三种常用策略：截断（丢最早的）、滑动窗口（保留最近 N 轮）、摘要压缩（把早期对话压成一段事实性总结放在开头）。",
          "压缩时优先保留：目标、已确认的关键决策、未完成任务、工具产出的结论；丢弃寒暄与已被后续覆盖的中间结果。",
        ],
        codes: [
          {
            language: "python",
            caption: "超预算时把最旧的一半消息压成摘要，保留事实与决策。",
            code: `if count_tokens(messages) > BUDGET:
    old, keep = messages[:-12], messages[-12:]
    summary = llm("压缩为要点，保留目标/决策/未完成任务：" + render(old))
    messages = [{"role": "system", "content": "先前对话摘要：\\n" + summary}] + keep`,
          },
        ],
      },
      {
        heading: "长期记忆：写什么、怎么更新",
        paragraphs: [
          "跨会话记忆通常存成结构化条目（用户偏好、稳定事实、项目约定），写入数据库或向量库，新会话开始时按相关性召回注入提示词。",
          "难点不在存储而在策略：什么值得记（用户明确表达的稳定偏好、反复出现的事实）、如何更新（矛盾信息要覆盖而非并存）。没有更新策略的记忆库，半年后会变成噪声源。",
        ],
        callout: {
          type: "key",
          text: "给每条记忆记下来源与时间，冲突时以更新、更明确的为准；并允许用户查看与删除——这既是产品需求也是合规要求。",
        },
      },
      {
        heading: "任务状态与外部记忆",
        paragraphs: [
          "长任务还需要「工作记忆」：把中间产物写成文件、待办清单或数据库记录，而不是全指望上下文。模型可以重新读取，比塞在窗口里更省也更可靠。",
          "这也是「Agent 忘记自己在做什么」最有效的解法：把目标与进度外置，每轮开头重新注入当前状态。",
        ],
        list: [
          "会话内 → 消息历史 + 摘要",
          "跨会话 → 结构化记忆条目 + 相关性召回",
          "任务内 → 文件 / 待办 / 状态表（外置工作记忆）",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "消息历史超出上下文预算时，最推荐的做法是？",
        options: [
          "直接丢弃全部历史",
          "把早期对话压缩成保留目标与决策的摘要，保留最近若干轮",
          "无限扩大窗口，反正成本不变",
          "让用户重新说一遍",
        ],
        answer: 1,
        explain: "摘要压缩在保住关键信息的同时控制 token 成本，是主流做法。",
      },
      {
        id: "q2",
        prompt: "长期记忆系统最容易坏在哪里？",
        options: ["存储成本", "向量维度选择", "写入与更新策略（矛盾记忆并存、噪声累积）", "网络延迟"],
        answer: 2,
        explain: "没有覆盖/淘汰机制的记忆会越积越脏，反而降低回答质量。",
      },
    ],
  },
];
