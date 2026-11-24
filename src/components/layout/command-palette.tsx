"use client";

import { CornerDownLeftIcon, SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type KeyboardEvent } from "react";

import {
  ACCOUNT_NAV,
  PRIMARY_NAV,
  adminNavFor,
  type NavItem,
} from "@/components/layout/nav-items";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminCapabilities } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

type Entry = {
  label: string;
  group: string;
  href: string;
  icon: NavItem["icon"];
};

/** Normaliza para buscar sin acentos ni mayúsculas ("evaluacion" encuentra "Evaluación"). */
export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function buildEntries(capabilities: AdminCapabilities): Entry[] {
  const group = (items: readonly NavItem[], name: string): Entry[] =>
    items.flatMap((item) =>
      item.href
        ? [{ label: item.label, group: name, href: item.href, icon: item.icon }]
        : [],
    );
  return [
    ...group(PRIMARY_NAV, "Plataforma"),
    ...group(adminNavFor(capabilities), "Administración"),
    ...group(ACCOUNT_NAV, "Cuenta"),
  ];
}

export function filterEntries(
  entries: readonly Entry[],
  query: string,
): Entry[] {
  const needle = normalize(query);
  if (!needle) return [...entries];
  return entries.filter((entry) =>
    normalize(`${entry.label} ${entry.group}`).includes(needle),
  );
}

/**
 * Paleta de navegación (Ctrl/⌘ + K). Sin backend: filtra las secciones a las que la persona
 * tiene acceso. Patrón combobox + listbox con `aria-activedescendant`.
 */
export function CommandPalette({
  capabilities,
}: {
  capabilities: AdminCapabilities;
}) {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = filterEntries(buildEntries(capabilities), query);
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(0);
    }
  }

  function go(entry: Entry | undefined) {
    if (!entry) return;
    handleOpenChange(false);
    router.push(entry.href);
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((activeIndex + 1) % Math.max(results.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(
        (activeIndex - 1 + results.length) % Math.max(results.length, 1),
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[activeIndex]);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Buscar sección"
        aria-keyshortcuts="Control+K Meta+K"
        className="h-10 gap-2 rounded-xl bg-card/70 px-3 text-muted-foreground max-md:w-10 max-md:px-0 md:w-56 md:justify-start"
      >
        <SearchIcon aria-hidden="true" />
        <span className="hidden flex-1 text-left md:inline">Buscar</span>
        <kbd
          aria-hidden="true"
          className="hidden rounded-md border bg-muted px-1.5 py-0.5 font-sans text-[0.7rem] font-medium before:content-['Ctrl_K'] md:inline"
        />
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="top-[20%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <DialogTitle className="sr-only">Buscar sección</DialogTitle>
          <DialogDescription className="sr-only">
            Escribe para filtrar y usa las flechas para elegir. Enter abre la
            sección.
          </DialogDescription>
          <div className="flex items-center gap-2 border-b px-4">
            <SearchIcon
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                results[activeIndex] ? `${listId}-${activeIndex}` : undefined
              }
              aria-label="Buscar sección"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Ir a… (usuarios, sesiones, perfil)"
              className="h-13 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-label="Secciones"
            className="max-h-80 overflow-y-auto p-2"
          >
            {results.length === 0 ? (
              <li
                role="presentation"
                className="px-3 py-6 text-center text-sm text-muted-foreground"
              >
                Sin coincidencias para “{query}”.
              </li>
            ) : (
              results.map((entry, index) => {
                const Icon = entry.icon;
                const selected = index === activeIndex;
                return (
                  <li
                    key={entry.href}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={selected}
                    onMouseMove={() => setActive(index)}
                    onClick={() => go(entry)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
                      selected
                        ? "bg-accent text-accent-foreground"
                        : "text-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-8 items-center justify-center rounded-lg bg-tile-blue text-tile-blue-foreground"
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="flex-1 font-medium">{entry.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {entry.group}
                    </span>
                    {selected ? (
                      <CornerDownLeftIcon
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground"
                      />
                    ) : null}
                  </li>
                );
              })
            )}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
