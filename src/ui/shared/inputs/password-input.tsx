"use client";

import FormInput from "@/ui/shared/inputs/form-input";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";

export function PasswordInput(
  props: Omit<ComponentProps<typeof FormInput>, "type" | "endContent">,
) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOffIcon : EyeIcon;

  return (
    <FormInput
      {...props}
      type={isVisible ? "text" : "password"}
      endContent={
        <button
          type="button"
          aria-label={isVisible ? "Hide password" : "Show password"}
          className="text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setIsVisible(!isVisible)}
        >
          <Icon className="size-4" />
        </button>
      }
    />
  );
}
