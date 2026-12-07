// 课程内容数据契约：所有 content/*.ts 数据文件必须严格遵循这里的类型

export type StageId = "basic" | "core" | "arch" | "eng" | "frontier";

export interface CodeSample {
  /** 语言标签，如 "python" | "typescript" | "bash" | "json" | "yaml" */
  language: string;
  /** 可选文件名，显示在代码块标题栏 */
  filename?: string;
  /** 可选说明，显示在代码块下方 */
  caption?: string;
  code: string;
}

export interface LessonSection {
  heading: string;
  /** 正文段落，纯文本（可含 **加粗** 不做要求，直接展示原文） */
  paragraphs: string[];
  /** 可选要点列表 */
  list?: string[];
  /** 可选提示卡：key=关键要点 pitfall=常见坑 tip=动手建议 */
  callout?: { type: "key" | "pitfall" | "tip"; title?: string; text: string };
  /** 可选代码示例 */
  codes?: CodeSample[];
}

export type QuizType = "single" | "multi" | "fill" | "scene";

export interface QuizQuestion {
  id: string;
  /** 题型，缺省视为 single（兼容旧数据） */
  type?: QuizType;
  prompt: string;
  /** single/multi/scene 使用；fill 题型可省略 */
  options?: string[];
  /** single/scene=正确下标；multi=正确下标数组；fill=答案文本（多答案用 | 分隔，忽略大小写与首尾空白） */
  answer: number | number[] | string;
  /** 提交后展示的解析 */
  explain: string;
}

/* ---------- 六件套（增补内容契约，见 content/enrichment/） ---------- */

/** 一手资料映射：精确到「读哪一节」 */
export interface ChapterRef {
  title: string;
  /** 出处，如 "OpenAI 官方文档" / "arXiv" */
  source: string;
  url: string;
  /** 精读指引：读哪一节/哪个文件、带着什么问题读 */
  focus: string;
}

/** 可运行最小项目：克隆即可跑 */
export interface RunnableProject {
  summary: string;
  /** 依赖安装命令，如 "pip install openai pydantic" */
  deps: string[];
  /** 完整文件（必须带 filename） */
  files: CodeSample[];
  /** 运行命令 */
  run: string;
  /** 预期输出（描述形态即可，不编造精确数字） */
  expectedOutput: string;
}

/** 实测实验：先测量再优化，数字由学习者真实跑出后填入 */
export interface ExperimentField {
  label: string;
  hint?: string;
}

export interface ExperimentSpec {
  goal: string;
  steps: string[];
  script: CodeSample;
  /** 空白记录表字段 */
  fields: ExperimentField[];
}

/** 真实报错 → 原因 → 修法 */
export interface Pitfall {
  error: string;
  cause: string;
  fix: string;
}

/** 每课增补包（enrichment 文件的导出形态） */
export interface ChapterEnrichment {
  refs?: ChapterRef[];
  runnable?: RunnableProject;
  experiment?: ExperimentSpec;
  /** 追加到随堂小测的扩展题（6-8 题目标 = 原 2 题 + 4-6 题） */
  extraQuiz?: QuizQuestion[];
  /** 验收清单：学完你能做出什么 */
  checklist?: string[];
  pitfalls?: Pitfall[];
  /** 追加到正文的扩展小节（如毕业项目脚手架） */
  extraSections?: LessonSection[];
}

export interface Chapter {
  /** 路由用 slug，全站唯一，如 "function-calling" */
  id: string;
  stage: StageId;
  /** 全局序号 1-23 */
  order: number;
  title: string;
  /** 一句话简介，显示在卡片 */
  subtitle: string;
  /** 预计学习时长（分钟） */
  minutes: number;
  tags: string[];
  /** 相关术语中文名，点击跳转词典搜索 */
  terms: string[];
  /** 课文正文小节，3-5 个 */
  sections: LessonSection[];
  /** 随堂小测（聚合时已并入扩展题） */
  quiz: QuizQuestion[];
  /* ---- 以下为聚合注入的六件套（可选，来自 enrichment/） ---- */
  refs?: ChapterRef[];
  runnable?: RunnableProject;
  experiment?: ExperimentSpec;
  checklist?: string[];
  pitfalls?: Pitfall[];
}

export interface GlossaryTerm {
  id: string;
  zh: string;
  en: string;
  /** 分类：基础概念 / 提示词 / 工具与检索 / 架构 / 工程化 / 前沿 */
  category: string;
  /** 一句话释义 */
  short: string;
  /** 深入解释（1-2 段合并的文本） */
  detail: string;
  /** 相关章节 id（Chapter.id），可选 */
  relatedChapter?: string;
  /** 相关术语中文名列表（知识地图的边） */
  relatedTerms?: string[];
}

export interface Resource {
  id: string;
  name: string;
  /** 类型：论文 / 框架 / 课程 / 工具 / 博客 */
  type: "论文" | "框架" | "课程" | "工具" | "博客";
  description: string;
  url: string;
  /** 难度：入门 / 进阶 / 深入 */
  level: "入门" | "进阶" | "深入";
}

export interface Project {
  id: string;
  title: string;
  difficulty: "入门" | "进阶" | "挑战";
  summary: string;
  /** 前置章节 id 列表 */
  prerequisites: string[];
  /** 分步实现清单，可勾选打卡 */
  steps: { id: string; text: string }[];
  /** 验收标准 */
  acceptance: string[];
}
