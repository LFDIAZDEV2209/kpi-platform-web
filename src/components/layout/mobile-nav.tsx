"use client";

import { MenuIcon } from "lucide-react";
import { useState } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { BrandMark } from "@/components/layout/brand-mark";
import { UserTenantCard, type ShellUser } from "@/components/layout/sidebar";
import { SidebarExpanded } from "@/components/layout/sidebar-context";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { AdminCapabilities } from "@/lib/auth/permissions";

/** Navegación en sheet para pantallas < lg. Radix gestiona foco, Escape y aria-modal. */
export function MobileNav({
  capabilities,
  badges,
  user,
}: {
  capabilities: AdminCapabilities;
  badges?: Readonly<Record<string, number>>;
  user: ShellUser;
}) {
  const [open, setOpen] = useState(false);
  const pendingTotal = Object.values(badges ?? {}).reduce(
    (sum, value) => sum + value,
    0,
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-xl lg:hidden"
          aria-label={
            pendingTotal > 0
              ? `Abrir menú de navegación (${pendingTotal} pendientes)`
              : "Abrir menú de navegación"
          }
        >
          <span className="relative flex">
            <MenuIcon aria-hidden="true" />
            {pendingTotal > 0 ? (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 size-2.5 rounded-full bg-highlight ring-2 ring-card"
              />
            ) : null}
          </span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="bg-sidebar-surface w-76 max-w-[85vw] gap-0 border-sidebar-border p-0 text-sidebar-foreground [&_[data-slot=sheet-close]]:top-[1.125rem] [&_[data-slot=sheet-close]]:text-sidebar-foreground"
      >
        <SheetHeader className="flex h-16 justify-center border-b border-sidebar-border px-5 py-0">
          <SheetTitle asChild>
            <div>
              <BrandMark />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Menú de navegación principal
          </SheetDescription>
        </SheetHeader>
        <SidebarExpanded>
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <AppNav
              capabilities={capabilities}
              badges={badges}
              onNavigate={() => setOpen(false)}
            />
          </div>
          <div className="border-t border-sidebar-border p-4">
            <UserTenantCard user={user} />
          </div>
        </SidebarExpanded>
      </SheetContent>
    </Sheet>
  );
}
