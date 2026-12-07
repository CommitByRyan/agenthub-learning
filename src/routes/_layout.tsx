import { Outlet, useRouterState, createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AssistantPanel } from "@/components/AssistantPanel";
import { AuthModalHost } from "@/components/AuthModal";
import { CommandPalette } from "@/components/CommandPalette";

export const Route = createFileRoute("/_layout")({
  component: LayoutComponent,
});

function LayoutComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideDock = pathname.startsWith("/assistant");

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      {!hideDock && <AssistantPanel variant="dock" />}
      <CommandPalette />
      <AuthModalHost />
    </div>
  );
}
