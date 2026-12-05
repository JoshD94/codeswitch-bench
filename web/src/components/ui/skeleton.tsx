import * as React from "react";
import { cn, skeletonFill, skeletonText } from "@/lib/ad";

export interface SkeletonToneProps {

  onFill?: boolean;
}

export function Skeleton({ className, onFill, ...props }: React.HTMLAttributes<HTMLDivElement> & SkeletonToneProps) {
  return <div aria-hidden className={cn("rounded-item", skeletonFill(onFill), className)} {...props} />;
}

export function Loading({ loading, onFill, children, className }: { loading: boolean; children: React.ReactNode; className?: string } & SkeletonToneProps) {
  if (!loading) return <>{children}</>;
  return (
    <span aria-busy className={cn("relative inline-flex max-w-full align-top", className)}>
      <span className="invisible inline-flex max-w-full">{children}</span>
      <span aria-hidden className={cn("absolute inset-0 rounded-small", skeletonFill(onFill))} />
    </span>
  );
}

export function LoadingText({ loading, onFill, children, className }: { loading: boolean; children: React.ReactNode; className?: string } & SkeletonToneProps) {
  if (!loading) return <>{children}</>;
  return (
    <span aria-busy className={cn(skeletonText(onFill), className)}>
      {children}
    </span>
  );
}
