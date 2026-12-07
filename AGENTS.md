# AgentHub · AI Agent 开发学习站

纯前端网页应用（React 19 + Vite + TanStack Router + Tailwind v4），系统讲解 AI Agent 开发，共 5 阶段 23 节课，每课含「六件套」增补内容。

## Dependencies

- `lucide-react` — 全站图标（模板已内置）
- 未引入任何动画库，动效全部由 CSS keyframes + `src/lib/reveal-engine.ts` 的 `reveal` class 承担
- Meoo Cloud（Supabase）：双认证入口——用户名 + 密码（basic_auth，虚拟邮箱 `{username}@meoo.local`）与真实邮箱 + 密码（注册时 6 位验证码校验）；`profiles` / `learning_state` 表、`agent-tutor` Edge Function（真实大模型流式问答 + 解释批改，匿名可用 `-j false`）

## Architecture

- `src/content/` — 全站唯一内容来源，纯数据、无副作用
  - `types.ts` 是内容契约（含 `ChapterEnrichment`：refs/runnable/experiment/checklist/pitfalls/extraQuiz/extraSections）；`chapters-{basic,core,arch,eng,frontier}.ts` 按阶段分文件
  - `enrichment/ch-<chapterId>.ts` 23 个增补包，由 `index.ts` 用 `import.meta.glob(eager:true)` 按文件名自动聚合并注入对应章节（quiz 追加、refs/runnable 等直接挂载），新增课程文件零改动 index
  - `index.ts` 聚合导出 `ALL_CHAPTERS`（按 `order` 排序）与 `STAGES`，并提供 `chapterById` / `adjacentChapters` / `totalQuizCount` 等派生查询，页面一律走这里取数
- `src/lib/learningStore.ts` — 学习数据中枢（localStorage 本机真源 + 模块级单例 `useSyncExternalStore` 广播）；含间隔复习队列（1/3/7/21 天四档 box，答错回炉 lapses+1，超档 graduated）、验收清单勾选、实验记录、解释批改记录
- `src/lib/cloudSync.ts` — 登录后 pullAndMerge（按时间戳合并）+ 防抖 1.5s upsert `learning_state`（整份 JSONB 快照，表结构不随功能扩展变化）；订阅 `onSignedOut` 解绑账号，保证换账号重新拉取各自进度
- `src/lib/auth.ts` + `src/components/AuthModal.tsx` — 认证单例与弹窗（window 事件 `agenthub-auth` 打开，`AuthModalHost` 挂在 `_layout.tsx`，弹窗分「用户名密码 / 邮箱验证码」两个渠道）
- `src/lib/emailAuth.ts` + `src/components/EmailAuthForm.tsx` — 邮箱认证：注册两阶段（`signUp` → `verifyOtp({ type: "signup" })`）、5 分钟有效期倒计时、60 秒重发冷却、邮箱格式校验；邮件若为确认链接，则靠 auth 状态变化兜底完成注册
- `src/routes/_layout.reset-password.tsx` — 找回密码回跳页，确认 recovery session 后 `updateUser({ password })` 并退出
- `src/lib/search-index.ts` + `CommandPalette` — Ctrl/Cmd+K 全站全文搜索（bigram 零依赖），顶栏按钮通过 `CustomEvent("agenthub-search")` 打开同一面板
- `src/components/ChapterEnrich.tsx` — 六件套渲染块（RefsList/RunnableBlock/ExperimentBlock/ChecklistBlock/PitfallTable），由课文页在正文之后、小测之前统一渲染
- `src/components/TermGraph.tsx` — 术语知识地图（SVG 环形 36 词），关联边由 `termLinks()` 运行时确定性派生（同 relatedChapter 优先、同类别补齐、上限 5 条），**不**在 glossary.ts 里手工维护 relatedTerms
- `src/services/meooAI.ts` ↔ `functions/agent-tutor/index.ts` — 批改协议：POST body 加 `{mode:"review", review:{chapterTitle, outline[]}}` 时服务端切换为「✅说得准/⚠️偏差与遗漏/💡再想一步」教练提示词；SSE 解析只渲染 `delta.content`（思考模型的 `reasoning_content` 为 null 必须跳过）
- 路由：所有页面在 `_layout` 布局路由下；课文详情用 `learning_.$chapterId.tsx` 下划线打断嵌套；`/review` 复习页、`/me` 含学习周报 tab

## What Didn't Work

- ❌ enrichment 代码模板串里直接写 Python f-string 的 `${...}` → 被 Babel 当 JS 模板插值解析报错 → 必须转义为 `\${...}`；含 ``` 反引号围栏的正文改用 `\`` 转义
- ❌ `SiteHeader` 早期自写 hook 读 `window.location`，路由跳转后不高亮 → 改用 `useRouterState({ select: s => s.location.pathname })` 前缀匹配
- ❌ 首版 Hero 插图出现乱码伪文字 → 重画时 prompt 末尾硬性追加「no text / no letters / no typography」约束

## Lessons

- `routeTree.gen.ts` 由 Vite 插件生成，新增 route 文件后必须跑一次 `pnpm run build` 或 `dev` 才会出现对应路由，手工编辑会被覆盖
- Tailwind v4 下 `@theme inline` 注册的颜色 token 才能被 `bg-*` / `from-*` 等 utility 消费；只在 `:root` 定义变量而不注册会导致类名静默失效
- 课文页 `loader` 内用 `throw redirect({ to: "/learning" })` 兜底未知 chapterId，比在组件里判断更干净
- 实验记录表的数字一律留给学习者自填（fields 只有 label/hint），内容侧禁止编造实测结果
- 开启邮箱确认后 `signUp` 不返回 session，必须 `verifyOtp({ type: "signup" })` 后再 `getUser()` 写 `profiles`；未开启确认时 `signUp` 直接返回 session，需分支跳过验证码步骤
- 平台启用邮箱注册登录会让云服务重启，启用后需等右侧云服务面板重启完成再测试验证码发送
