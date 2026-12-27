import { cn } from "@/ui/utils";
import type { LucideIcon } from "lucide-react";

interface ChoiceChipProps {
  icon: LucideIcon;
  label: string;
  isSelected: boolean;
  onClick: () => void;
}

export function ChoiceChip({
  icon: Icon,
  label,
  isSelected,
  onClick,
}: ChoiceChipProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-sm font-medium transition-colors whitespace-nowrap border",
        isSelected
          ? "bg-foreground border-foreground text-background"
          : "border-input text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}
