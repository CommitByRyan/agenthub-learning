import { createFileRoute } from "@tanstack/react-router";
import { Bot, Database, Sparkles } from "lucide-react";
import { AssistantPanel } from "@/components/AssistantPanel";

export const Route = createFileRoute("/_layout/assistant")({
  component: AssistantPage,
});

function AssistantPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Bot size={24} />
        </span>
        <h1 className="mt-4 font-display text-3xl font-black sm:text-4xl">AI 学习伴侣</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          由真实大模型驱动，随时解答 AI Agent 开发问题；回答会推荐站内对应课文，可切换模型。
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { Icon: Sparkles, title: "真实大模型", desc: "流式作答，支持概念解释、报错排查、方案对比等开放提问。" },
          { Icon: Bot, title: "贴合课程", desc: "回答命中课程内容时，会附上「建议阅读」直达对应课文。" },
          { Icon: Database, title: "多模型可选", desc: "右上角可切换 Qwen / Kimi / DeepSeek 等模型，目录自动更新。" },
        ].map((f) => (
          <div key={f.title} className="rounded-lg border border-border bg-card p-4">
            <f.Icon size={18} className="text-primary" />
            <p className="mt-2 text-sm font-semibold">{f.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <AssistantPanel variant="page" />
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        会话记录保存在本机浏览器，点击左上角图标可清空重来。
      </p>
    </div>
  );
}
