"use client";

import { Button } from "@/ui/base/button";
import type { CreateGroupFormValues } from "@/validation/group-validation";
import { useFormContext } from "react-hook-form";

export function CreateGroupSubmitButton({ isSuccess }: { isSuccess: boolean }) {
  const { formState } = useFormContext<CreateGroupFormValues>();
  const { isValid, isSubmitting } = formState;

  return (
    <Button
      type="submit"
      size="lg"
      disabled={!isValid || isSubmitting || isSuccess}
      className="w-full sm:w-auto"
    >
      {isSubmitting || isSuccess ? "Creating..." : "Create group"}
    </Button>
  );
}
