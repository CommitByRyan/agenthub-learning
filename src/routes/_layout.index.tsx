import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, BookOpen, Compass, PlayCircle, RotateCcw } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ALL_CHAPTERS,
  HERO_IMAGE_URL,
  STAGES,
  chaptersByStage,
  totalCodeSamples,
  totalMinutes,
  totalQuizCount,
} from "@/content";
import { GLOSSARY } from "@/content/glossary";
import { dueReviewCount, useLearning } from "@/lib/learningStore";

export const Route = createFileRoute("/_layout/")({
  component: HomePage,
});

function HomePage() {
  const { state } = useLearning();
  const doneCount = Object.keys(state.completed).length;
  const nextChapter = ALL_CHAPTERS.find((c) => !state.completed[c.id]);
  const ctaTo = nextChapter ? `/learning/${nextChapter.id}` : "/learning";
  const ctaLabel =
    doneCount === 0
      ? "从第 1 课开始"
      : doneCount >= ALL_CHAPTERS.length
        ? "复习全部课程"
        : `继续学习：${nextChapter?.title ?? ""}`;

  return (
    <>
      <HeroSection ctaTo={ctaTo} ctaLabel={ctaLabel} doneCount={doneCount} />
      <Ticker />
      <ReviewBanner due={dueReviewCount(state)} />
      <StageSection />
      <NumberSection />
      <FeatureSection />
    </>
  );
}

function ReviewBanner({ due }: { due: number }) {
  if (due === 0) return null;
  return (
    <section className="border-b border-border bg-primary/5">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <p className="flex items-center gap-2 text-sm">
          <RotateCcw size={15} className="text-primary" />
          <span>
            <strong className="font-semibold text-primary">今天有 {due} 道题待复习</strong>
            <span className="ml-2 text-muted-foreground">小测答错的题按 1/3/7/21 天回流，趁热清掉它</span>
          </span>
        </p>
        <Link
          to="/review"
          search={{}}
          className="group flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
        >
          去复习
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}

function HeroSection({
  ctaTo,
  ctaLabel,
  doneCount,
}: {
  ctaTo: string;
  ctaLabel: string;
  doneCount: number;
}) {
  return (
    <section className="dot-grid relative overflow-hidden border-b border-border">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:py-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">
            <span className="size-1.5 rounded-full bg-energy" />
            {ALL_CHAPTERS.length} 节课 · {STAGES.length} 个阶段 · 中英术语对照
          </p>
          <h1 className="font-display text-4xl font-black leading-[1.15] tracking-tight sm:text-5xl md:text-6xl">
            把 AI Agent
            <br />
            当成一门
            <span className="relative mx-1 inline-block">
              <span className="relative z-10">工程</span>
              <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 bg-energy/60" />
            </span>
            来学
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            从大模型原理、提示词工程，到工具调用、RAG、Agent 架构、评估与安全上线。
            每节课都有可复制的代码、随堂小测与关键要点，学完能独立做出一个能上生产的 Agent。
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={ctaTo}
              className="group flex items-center gap-2 rounded-md bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl"
            >
              {ctaLabel}
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/learning"
              className="flex items-center gap-2 rounded-md border border-border bg-card px-5 py-3.5 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-accent"
            >
              <Compass size={16} /> 浏览完整路径
            </Link>
          </div>
          {doneCount > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              你已完成 <span className="font-mono font-semibold text-primary">{doneCount}</span> /{" "}
              {ALL_CHAPTERS.length} 节 · 进度自动保存在本机
            </p>
          )}
        </div>

        <div className="relative">
          <div className="absolute -left-6 -top-6 hidden size-24 rounded-full bg-primary/10 blur-2xl md:block" />
          <img
            src={HERO_IMAGE_URL}
            alt="AI Agent 工作流示意图：中央决策节点连接工具、检索与记忆等能力"
            className="reveal-zoom relative w-full rounded-xl border border-border object-cover shadow-xl shadow-foreground/10"
            loading="eager"
          />
          <div className="animate-float-slow absolute -bottom-5 -left-3 hidden rounded-lg border border-border bg-card px-4 py-3 shadow-lg sm:block">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              agent loop
            </p>
            <p className="mt-1 font-mono text-xs">
              think → act → observe → <span className="text-primary">repeat</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Ticker() {
  const items = GLOSSARY.slice(0, 14);
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden border-b border-border bg-ink py-3">
      <div className="animate-ticker flex w-max gap-8 whitespace-nowrap">
        {row.map((t, i) => (
          <span key={`${t.id}-${i}`} className="flex items-center gap-2 text-xs text-white/55">
            <span className="size-1 rounded-full bg-energy" />
            <span className="font-medium text-white/85">{t.zh}</span>
            <span className="font-mono">{t.en}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function StageSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
      <div className="reveal mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Learning Path</p>
          <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">五个阶段，一条主线</h2>
        </div>
        <Link
          to="/learning"
          className="link-underline flex items-center gap-1 text-sm font-medium text-primary"
        >
          展开全部章节 <ArrowUpRight size={15} />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((stage, i) => {
          const chapters = chaptersByStage(stage.id);
          return (
            <Link
              key={stage.id}
              to="/learning"
              search={{ stage: stage.id }}
              className="card-lift reveal group flex flex-col rounded-xl border border-border bg-card p-6"
              data-reveal-delay={String(i * 70)}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-3xl font-bold text-primary/25 transition-colors group-hover:text-primary/60">
                  0{i + 1}
                </span>
                <span className="text-xs text-muted-foreground">{chapters.length} 节</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold">
                {stage.name}
                <span className="ml-2 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">
                  {stage.en}
                </span>
              </h3>
              <p className="mt-1 text-sm font-medium text-primary">{stage.tagline}</p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                {stage.description}
              </p>
              <ul className="mt-4 space-y-1 border-t border-dashed border-border pt-3">
                {chapters.slice(0, 3).map((c) => (
                  <li key={c.id} className="truncate text-xs text-muted-foreground">
                    {c.order}. {c.title}
                  </li>
                ))}
                {chapters.length > 3 && (
                  <li className="text-xs text-primary">+{chapters.length - 3} 节更多…</li>
                )}
              </ul>
            </Link>
          );
        })}

        <div className="reveal flex flex-col justify-between rounded-xl border border-dashed border-primary/40 bg-primary/5 p-6">
          <div>
            <BookOpen size={22} className="text-primary" />
            <h3 className="mt-4 font-display text-xl font-bold">边学边做</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              每节课 6-8 题混合小测 + 一手资料精读、可运行项目、实测实验、验收清单与踩坑表；错题自动进入间隔复习队列。
            </p>
          </div>
          <Link
            to="/projects"
            className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary"
          >
            <PlayCircle size={16} /> 看实战项目
          </Link>
        </div>
      </div>
    </section>
  );
}

function NumberSection() {
  const stats = [
    { value: String(ALL_CHAPTERS.length), label: "系统课程" },
    { value: String(totalQuizCount()), label: "随堂小测题目" },
    { value: String(totalCodeSamples()), label: "可复制代码示例" },
    { value: String(GLOSSARY.length), label: "中英术语词条" },
    { value: `${Math.round(totalMinutes() / 60)} 小时`, label: "完整学习时长" },
  ];
  return (
    <section className="border-y border-border bg-secondary/50">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-4 sm:grid-cols-3 sm:px-6 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="px-2 py-8 text-center">
            <p className="font-display text-3xl font-black text-primary sm:text-4xl">{s.value}</p>
            <p className="mt-1.5 text-xs tracking-wide text-muted-foreground sm:text-sm">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FeatureSection() {
  const links = [
    { to: "/assistant", title: "学习伴侣", desc: "真实大模型答疑，答案附课文指引；还能批改你的概念表述。" },
    { to: "/review", title: "今日复习", desc: "错题按 1/3/7/21 天间隔回流，答对升档、21 天毕业。" },
    { to: "/glossary", title: "术语词典", desc: "36 条术语中英对照 + 知识地图，概念之间的关系一图看清。" },
    { to: "/resources", title: "资源库", desc: "论文、框架、课程与工具清单，按类型与难度筛选。" },
    { to: "/me", title: "我的学习", desc: "进度、笔记、测验、周报与批改记录集中回看，登录可云端同步。" },
  ] as const;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h2 className="reveal font-display text-2xl font-bold sm:text-3xl">配套工具</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l, i) => (
          <Link
            key={l.to}
            to={l.to}
            className="card-lift reveal group rounded-xl border border-border bg-card p-5"
            data-reveal-delay={String(i * 60)}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{l.title}</h3>
              <ArrowRight
                size={16}
                className="text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary"
              />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{l.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
