import Link from "next/link";
import type { ReactNode } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { BrandMark } from "@/components/layout/brand-mark";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageTitle } from "@/components/layout/page-title";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SessionActivityProvider } from "@/features/session/session-activity-provider";
import { adminCapabilities } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";

/**
 * Shell autenticado. `proxy.ts` ya filtra sin sesión; aquí se vuelve a exigir en servidor
 * (defensa en profundidad: el proxy no debe ser la única barrera).
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const capabilities = adminCapabilities(session);

  return (
    <SessionActivityProvider>
      <div className="min-h-dvh bg-background">
        <a
          href="#main"
          className="sr-only z-50 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-raised focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Saltar al contenido
        </a>

        <aside className="fixed inset-y-0 left-0 hidden w-68 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
          <div className="flex h-18 shrink-0 items-center px-6">
            <Link
              href="/dashboard"
              className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <BrandMark />
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6">
            <AppNav capabilities={capabilities} />
          </div>
        </aside>

        <div className="flex min-h-dvh flex-col lg:pl-68">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/90 px-3 backdrop-blur-md sm:px-6 lg:h-18 lg:px-10 supports-[backdrop-filter]:bg-card/75">
            <MobileNav capabilities={capabilities} />
            <div className="min-w-0 flex-1">
              <PageTitle />
            </div>
            <ThemeToggle />
            <UserMenu name={session.name} email={session.email} />
          </header>
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SessionActivityProvider>
  );
}
