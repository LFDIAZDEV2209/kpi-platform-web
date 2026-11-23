import type { ReactNode } from "react";

type AuthHeadingProps = {
  title: string;
  description?: ReactNode;
};

export function AuthHeading({ title, description }: AuthHeadingProps) {
  return (
    <div className="mb-7 flex flex-col gap-2">
      <span
        aria-hidden="true"
        className="mb-1 h-1 w-8 rounded-full bg-highlight"
      />
      <h1 className="text-[1.65rem] leading-tight font-semibold tracking-[-0.025em]">
        {title}
      </h1>
      {description ? (
        <p className="text-sm text-muted-foreground text-pretty">
          {description}
        </p>
      ) : null}
    </div>
  );
}
