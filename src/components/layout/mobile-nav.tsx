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

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-xl lg:hidden"
          aria-label="Abrir menú de navegación"
        >
          <MenuIcon aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="bg-sidebar-surface w-76 max-w-[85vw] gap-0 border-sidebar-border p-0 text-sidebar-foreground [&_[data-slot=sheet-close]]:text-sidebar-foreground"
      >
        <SheetHeader className="px-5 py-5">
          <SheetTitle asChild>
            <div>
              <BrandMark tone="inverse" />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Menú de navegación principal
          </SheetDescription>
        </SheetHeader>
        <SidebarExpanded>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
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
