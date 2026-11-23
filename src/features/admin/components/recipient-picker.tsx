"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Loader2Icon, SearchIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchUsers } from "@/features/admin/api";
import { formatNumber, fullName } from "@/features/admin/format";
import { adminMessageForCode } from "@/features/admin/messages";
import { MAX_RECIPIENTS } from "@/features/admin/schemas";
import { BffRequestError, unwrap } from "@/lib/bff/browser";

export type Recipient = { id: string; name: string; email: string };

type RecipientPickerProps = {
  selected: ReadonlyMap<string, Recipient>;
  onChange: (next: Map<string, Recipient>) => void;
  error?: string;
};

const DEBOUNCE_MS = 300;

/** Selector de destinatarios: búsqueda en vivo de usuarios activos y lista de seleccionados. */
export function RecipientPicker({
  selected,
  onChange,
  error,
}: RecipientPickerProps) {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term]);

  const results = useQuery({
    queryKey: ["admin", "recipient-search", debounced],
    queryFn: async ({ signal }) =>
      unwrap(await searchUsers(debounced, { signal })),
    placeholderData: keepPreviousData,
  });

  const atLimit = selected.size >= MAX_RECIPIENTS;

  function toggle(recipient: Recipient, checked: boolean) {
    const next = new Map(selected);
    if (checked) {
      if (next.size >= MAX_RECIPIENTS) return;
      next.set(recipient.id, recipient);
    } else {
      next.delete(recipient.id);
    }
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="recipient-search">Buscar personas</Label>
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="recipient-search"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Nombre o correo"
            autoComplete="off"
            maxLength={100}
            className="h-10 pr-9 pl-9"
            aria-describedby="recipient-count"
          />
          {results.isFetching ? (
            <Loader2Icon
              aria-hidden="true"
              className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            />
          ) : null}
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto rounded-lg border">
        {results.isError ? (
          <p role="alert" className="p-3 text-sm text-destructive">
            {results.error instanceof BffRequestError
              ? adminMessageForCode(results.error.code)
              : "No pudimos buscar usuarios."}
          </p>
        ) : !results.data ? (
          <p className="p-3 text-sm text-muted-foreground" role="status">
            Buscando…
          </p>
        ) : results.data.items.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">
            Sin resultados para “{debounced}”.
          </p>
        ) : (
          <ul aria-label="Resultados de búsqueda" className="divide-y">
            {results.data.items.map((user) => {
              const id = `recipient-${user.id}`;
              const checked = selected.has(user.id);
              return (
                <li key={user.id}>
                  <label
                    htmlFor={id}
                    className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted/50"
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!checked && atLimit}
                      onCheckedChange={(value) =>
                        toggle(
                          {
                            id: user.id,
                            name: fullName(user),
                            email: user.email,
                          },
                          value === true,
                        )
                      }
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">
                        {fullName(user)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <p
          id="recipient-count"
          className="text-sm text-muted-foreground tabular-nums"
          aria-live="polite"
        >
          {formatNumber(selected.size)} de {formatNumber(MAX_RECIPIENTS)}{" "}
          destinatarios seleccionados
        </p>
        {selected.size > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(new Map())}
          >
            Quitar todos
          </Button>
        ) : null}
      </div>

      {selected.size > 0 ? (
        <ul
          aria-label="Destinatarios seleccionados"
          className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto"
        >
          {Array.from(selected.values()).map((recipient) => (
            <li key={recipient.id}>
              <span className="inline-flex items-center gap-1 rounded-full border bg-muted/40 py-0.5 pr-0.5 pl-2.5 text-xs">
                {recipient.name}
                <button
                  type="button"
                  onClick={() => toggle(recipient, false)}
                  aria-label={`Quitar a ${recipient.name}`}
                  className="flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <XIcon aria-hidden="true" className="size-3.5" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
