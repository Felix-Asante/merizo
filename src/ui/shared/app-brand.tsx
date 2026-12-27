import { AppConfig } from "@/config/app-config";
import { cn } from "@/ui/utils";
import { Logo } from "./logo";

export function AppBrand({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Logo />
      <span className="font-display text-xl font-semibold">
        {AppConfig.name}
      </span>
    </div>
  );
}
