import type { ComponentProps } from "react";
import { cn } from "cn";

function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("vp-skeleton animate-pulse rounded-md bg-[#e6eeea]", className)}
      {...props}
    />
  );
}

export { Skeleton };