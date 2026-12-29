import type { ComponentProps } from "react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { cn } from "../lib/utils";

export const panel =
  "rounded-xl border border-white/60 bg-white/50 text-card-foreground shadow-[0_10px_36px_rgb(32_55_55/0.07)] backdrop-blur-[22px] backdrop-saturate-125";
export const muted = "text-sm text-[var(--vp-ink-secondary,#526371)]";
export const kicker = "text-xs font-semibold uppercase tracking-[.15em] text-[#47685f]";
export const th =
  "whitespace-nowrap px-3 py-3 text-left text-xs font-medium text-[#526371] sm:px-4 sm:py-3.5 sm:text-sm";
export const td = "whitespace-nowrap px-3 py-2.5 text-xs sm:px-4 sm:py-3 sm:text-sm";

export const field =
  "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-[#1f2933] placeholder:text-[#596875] shadow-none";

type VPVariant = "primary" | "secondary" | "ghost" | "danger";

export function VPButton({
  variant = "primary",
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "variant"> & { variant?: VPVariant }) {
  const shadcnVariant =
    variant === "primary"
      ? "default"
      : variant === "secondary"
        ? "outline"
        : variant === "danger"
          ? "destructive"
          : "ghost";
  return (
    <Button
      variant={shadcnVariant}
      className={cn(
        "min-h-11 gap-2 rounded-lg px-3.5 text-sm font-medium",
        variant === "primary" && "bg-[#1f2933] text-white hover:bg-[#324452]",
        variant === "secondary" && "border-[#d5dde4] bg-white text-[#263745] hover:bg-[#f3f7f7]",
        variant === "ghost" && "text-[#425563] hover:bg-[#edf4f3]",
        variant === "danger" &&
          "border border-[#efc4c4] bg-white text-[#a32732] hover:bg-[#fff1f1]",
        className,
      )}
      {...props}
    />
  );
}

export function VPInput({ className, ...props }: ComponentProps<typeof Input>) {
  return <Input className={cn(field, className)} {...props} />;
}

export function VPTextarea({ className, ...props }: ComponentProps<typeof Textarea>) {
  return <Textarea className={cn(field, "min-h-24 resize-y", className)} {...props} />;
}

export function VPBadge({ value }: { value: string }) {
  const color = ["Active", "Published", "Completed", "In progress", "Current plan"].includes(value)
    ? "bg-[#e4f3eb] text-[#22624b] border-transparent"
    : ["Pending", "Ringing"].includes(value)
      ? "bg-[#fff0d5] text-[#754812] border-transparent"
      : value === "No answer"
        ? "bg-[#fbeaec] text-[#8b3440] border-transparent"
        : "bg-[#edf1f4] text-[#4d5e6d] border-transparent";
  return (
    <Badge variant="outline" className={cn("gap-1.5 rounded-full px-2.5 py-1 font-semibold", color)}>
      <span className="size-1.5 rounded-full bg-current" />
      {value}
    </Badge>
  );
}