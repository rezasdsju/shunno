"use client";

import * as React from "react";
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";

function Progress({
  value,
  className,
  indicatorClassName,
  ...props
}: ProgressPrimitive.Root.Props & {
  indicatorClassName?: string;
}) {
  return (
    <ProgressPrimitive.Root
      value={value}
      className={cn("w-full", className)}
      {...props}
    >
      <ProgressPrimitive.Track className="bg-muted relative h-2 w-full overflow-hidden rounded-full">
        <ProgressPrimitive.Indicator
          className={cn(
            "bg-primary h-full rounded-full transition-[width] duration-500",
            indicatorClassName,
          )}
        />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}

export { Progress };
