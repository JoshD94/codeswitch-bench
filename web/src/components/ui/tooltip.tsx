import * as React from "react";
import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/ad";

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <T.Provider delayDuration={300} skipDelayDuration={200}>
      {children}
    </T.Provider>
  );
}

export function Tooltip({
  content,
  children,
  side = "top",
  open,
  className,
  ...trigger
}: {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  open?: boolean;

  className?: string;
} & Omit<React.ComponentProps<typeof T.Trigger>, "content" | "children" | "className" | "asChild">) {
  return (
    <T.Root open={open}>
      <T.Trigger asChild {...trigger}>
        {children}
      </T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            "z-[70] max-w-64 rounded-item bg-tip px-2.5 py-1.5 text-small text-tip-ink shadow-raised",
            "origin-(--radix-tooltip-content-transform-origin) data-[state=delayed-open]:animate-[ad-in_160ms_var(--ad-ease)] data-[state=closed]:animate-[ad-out_130ms_var(--ad-ease)]",
            className,
          )}
        >
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
