"use client";

import { MenuIcon } from "lucide-react";
import { useState } from "react";

import { AppNav } from "@/components/layout/app-nav";
import type { AdminCapabilities } from "@/lib/auth/permissions";
import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

/** Navegación en sheet para pantallas < lg. Radix gestiona foco, Escape y aria-modal. */
export function MobileNav({
  capabilities,
}: {
  capabilities: AdminCapabilities;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Abrir menú de navegación"
        >
          <MenuIcon aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 bg-sidebar p-0 text-sidebar-foreground"
      >
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle asChild>
            <div>
              <BrandMark />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Menú de navegación principal
          </SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-5 pb-6">
          <AppNav
            capabilities={capabilities}
            onNavigate={() => setOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
