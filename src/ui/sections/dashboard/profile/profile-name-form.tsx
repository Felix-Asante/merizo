"use client";

import { authService } from "@/services/auth/auth-service";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import { getErrorMessage } from "@/utils/errors";
import {
  profileNameSchema,
  type ProfileNameInput,
} from "@/validation/auth-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

export function ProfileNameForm({ name }: { name: string }) {
  const router = useRouter();
  const form = useForm<ProfileNameInput>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: { name },
  });

  const handleSubmit = async (values: ProfileNameInput) => {
    try {
      await authService.updateName(values.name);
      form.reset(values);
      toast.success("Name updated");
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormInput name="name" label="Name" autoComplete="name" />
        <Button
          type="submit"
          disabled={!form.formState.isDirty || form.formState.isSubmitting}
        >
          Save name
        </Button>
      </form>
    </Form>
  );
}
