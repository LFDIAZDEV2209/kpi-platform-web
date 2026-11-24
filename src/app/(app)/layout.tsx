import { Building2Icon } from "lucide-react";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { CommandPalette } from "@/components/layout/command-palette";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageTitle } from "@/components/layout/page-title";
import {
  ShellContent,
  Sidebar,
  type ShellUser,
} from "@/components/layout/sidebar";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import { SIDEBAR_COOKIE } from "@/lib/ui-preferences";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SessionActivityProvider } from "@/features/session/session-activity-provider";
import { countPendingAccessRequests } from "@/lib/admin/api";
import { adminCapabilities } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";

/**
 * Shell ERP autenticado: sidebar blanco con grupos o riel compacto (desktop) / drawer (móvil), topbar traslúcida con
 * breadcrumb, organización, búsqueda de secciones, tema y menú de usuario.
 * `proxy.ts` ya filtra sin sesión; aquí se vuelve a exigir (defensa en profundidad).
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const [session, cookieStore] = await Promise.all([
    requireSession(),
    cookies(),
  ]);
  const capabilities = adminCapabilities(session);
  const initialCollapsed =
    cookieStore.get(SIDEBAR_COOKIE)?.value === "collapsed";
  // Badge de solicitudes pendientes: solo con permiso para revisarlas (tolerante a fallos del API).
  const pendingAccessRequests = capabilities.canWriteUsers
    ? await countPendingAccessRequests()
    : 0;
  const badges = { "/admin/access-requests": pendingAccessRequests };
  const user: ShellUser = {
    name: session.name,
    email: session.email,
    tenantName: session.tenantName,
  };

  return (
    <SessionActivityProvider>
      <SidebarProvider initialCollapsed={initialCollapsed}>
        <div className="min-h-dvh bg-background">
          <a
            href="#main"
            className="sr-only z-50 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-raised focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Saltar al contenido
          </a>

          <Sidebar capabilities={capabilities} badges={badges} user={user} />

          <ShellContent>
            <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/85 px-3 backdrop-blur-xl sm:gap-3 sm:px-6 lg:h-18 lg:px-10 supports-[backdrop-filter]:bg-card/70">
              <MobileNav
                capabilities={capabilities}
                badges={badges}
                user={user}
              />
              <div className="min-w-0 flex-1">
                <PageTitle />
              </div>
              {session.tenantName ? (
                <span
                  className="hidden items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground xl:inline-flex"
                  title="Organización"
                >
                  <Building2Icon
                    aria-hidden="true"
                    className="size-3.5 text-brand"
                  />
                  <span className="sr-only">Organización: </span>
                  {session.tenantName}
                </span>
              ) : null}
              <CommandPalette capabilities={capabilities} />
              <ThemeToggle />
              <UserMenu
                name={session.name}
                email={session.email}
                tenantName={session.tenantName}
              />
            </header>
            <main id="main" tabIndex={-1} className="flex-1 outline-none">
              <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
                {children}
              </div>
            </main>
          </ShellContent>
        </div>
      </SidebarProvider>
    </SessionActivityProvider>
  );
}
