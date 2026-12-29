import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { cn } from "../lib/utils";
import { field } from "./ui";

export type VpSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type Props = {
  value: string;
  onValueChange: (value: string) => void;
  options: VpSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  /** When false, only shadcn trigger styles + `triggerClassName` apply (e.g. toolbar buttons). */
  useFieldStyles?: boolean;
  "aria-label"?: string;
  name?: string;
  id?: string;
  /** Menu alignment relative to the trigger (default opens downward). */
  menuAlign?: "start" | "center" | "end";
  menuSide?: "top" | "bottom";
};

export function VpSelect({
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  disabled,
  className,
  triggerClassName,
  useFieldStyles = true,
  "aria-label": ariaLabel,
  name,
  id,
  menuAlign = "start",
  menuSide = "bottom",
}: Props) {
  const selectedLabel = options.find((option) => option.value === value)?.label;

  return (
    <div className={cn("min-w-0", className)}>
      {name ? <input type="hidden" name={name} value={value} readOnly /> : null}
      <Select
        value={value}
        onValueChange={(next) => {
          if (next != null) onValueChange(String(next));
        }}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          aria-label={ariaLabel}
          className={cn(
            useFieldStyles && field,
            "w-full justify-between text-[#1f2933] data-[size=default]:h-11 data-placeholder:text-[#596875]",
            triggerClassName,
          )}
        >
          <SelectValue placeholder={placeholder}>
            {selectedLabel ?? null}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          side={menuSide}
          align={menuAlign}
          alignItemWithTrigger={false}
          sideOffset={6}
          className="z-[100] min-w-[var(--anchor-width)]"
        >
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}