"use client";

import { ErrorState } from "@/components/layout/error-state";

export default function RootError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main id="main" className="px-5">
      <ErrorState error={error} retry={retry} />
    </main>
  );
}
