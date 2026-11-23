"use client";

import { usePathname } from "next/navigation";

import { PAGE_TITLES } from "@/components/layout/nav-items";

/** Breadcrumb compacto del topbar derivado de la ruta actual. */
export function PageTitle() {
  const pathname = usePathname();
  const entry = PAGE_TITLES[pathname];
  if (!entry) return null;

  return (
    <nav aria-label="Ruta de navegación" className="min-w-0">
      <ol className="flex items-center gap-2 text-sm">
        {entry.section ? (
          <>
            <li className="hidden text-muted-foreground sm:block">
              {entry.section}
            </li>
            <li
              aria-hidden="true"
              className="hidden text-muted-foreground/60 sm:block"
            >
              /
            </li>
          </>
        ) : null}
        <li aria-current="page" className="truncate font-medium">
          {entry.title}
        </li>
      </ol>
    </nav>
  );
}
