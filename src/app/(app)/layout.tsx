import Link from "next/link";
import type { ReactNode } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { BrandMark } from "@/components/layout/brand-mark";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageTitle } from "@/components/layout/page-title";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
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
    <div className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-14 shrink-0 items-center border-b px-5">
          <Link
            href="/dashboard"
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <BrandMark />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <AppNav capabilities={capabilities} />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur-sm sm:px-6 supports-[backdrop-filter]:bg-background/75">
          <MobileNav capabilities={capabilities} />
          <div className="min-w-0 flex-1">
            <PageTitle />
          </div>
          <ThemeToggle />
          <UserMenu name={session.name} email={session.email} />
        </header>
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
