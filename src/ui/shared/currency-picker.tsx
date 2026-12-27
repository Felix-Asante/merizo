"use client";

import { CURRENCIES } from "@/config/constants";
import { Input } from "@/ui/base/input";
import { useMediaQuery } from "@/ui/hooks/use-media-query";
import { cn } from "@/ui/utils";
import { CheckIcon, SearchIcon } from "lucide-react";
import { Popover } from "radix-ui";
import { useState, type ReactElement } from "react";
import { BottomSheet } from "./bottom-sheet";

interface CurrencyPickerProps {
  value: string | undefined;
  onChange: (code: string) => void;
  /** The button that opens it. */
  children: ReactElement;
}

/** A searchable list of currencies, as a sheet on phones. */
export function CurrencyPicker({
  value,
  onChange,
  children,
}: CurrencyPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const query = search.toLowerCase();
  const filtered = CURRENCIES.filter(
    (c) =>
      c.name.toLowerCase().includes(query) ||
      c.code.toLowerCase().includes(query),
  );

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setSearch("");
  };

  const list = (
    <div className="py-2">
      <div className="px-3 pb-2">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            aria-label="Search currencies"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search currencies..."
            className="h-9 rounded-lg pl-8 text-sm"
          />
        </div>
      </div>
      <div className="max-h-[280px] overflow-y-auto">
        {filtered.map((currency) => (
          <button
            key={currency.code}
            type="button"
            aria-pressed={value === currency.code}
            onClick={() => {
              onChange(currency.code);
              handleOpenChange(false);
            }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left",
              value === currency.code && "bg-primary/5",
            )}
          >
            <span className="text-base font-medium w-10">
              {currency.symbol}
            </span>
            <div className="flex-1">
              <span className="text-sm font-medium">{currency.code}</span>
              <span className="text-xs text-muted-foreground ml-2">
                {currency.name}
              </span>
            </div>
            {value === currency.code && (
              <CheckIcon className="size-4 text-primary shrink-0" />
            )}
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">
            No currencies found
          </p>
        )}
      </div>
    </div>
  );

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      {isDesktop ? (
        <Popover.Portal>
          <Popover.Content
            className="z-50 w-[320px] rounded-2xl bg-card shadow-xl overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
            sideOffset={8}
            align="start"
          >
            {list}
          </Popover.Content>
        </Popover.Portal>
      ) : (
        <BottomSheet
          open={open}
          onClose={() => handleOpenChange(false)}
          title="Select currency"
        >
          {list}
        </BottomSheet>
      )}
    </Popover.Root>
  );
}
