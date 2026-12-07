import { Link } from "@tanstack/react-router";
import { ALL_CHAPTERS } from "@/content";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border/70 bg-ink text-white/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-xl font-bold text-white">
            AgentHub<span className="text-energy">.</span>
          </p>
          <p className="mt-2 max-w-md text-sm leading-relaxed">
            系统学习 AI Agent 开发的中文教程站：{ALL_CHAPTERS.length} 节课、随堂小测与动手实战，从原理到上线。
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link to="/learning" className="link-underline hover:text-white">学习路径</Link>
          <Link to="/glossary" className="link-underline hover:text-white">术语词典</Link>
          <Link to="/projects" className="link-underline hover:text-white">实战项目</Link>
          <Link to="/me" className="link-underline hover:text-white">我的学习</Link>
        </nav>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-white/40">
        课程内容基于公开技术资料整理 · 学习进度保存在你的浏览器中
      </p>
    </footer>
  );
}
