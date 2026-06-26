
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const formSchema = z.object({
  reason: z.string().min(20, "Please provide a detailed reason of at least 20 characters.").max(1000, "Reason cannot exceed 1000 characters."),
});

export type DisputeFormValues = z.infer<typeof formSchema>;

interface DisputeFormProps {
  onSubmit: (data: DisputeFormValues) => Promise<void>;
}

export function DisputeForm({ onSubmit }: DisputeFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<DisputeFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reason: "",
    },
  });

  const handleSubmit = async (values: DisputeFormValues) => {
    setIsSubmitting(true);
    await onSubmit(values);
    setIsSubmitting(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 py-4">
        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason for Dispute</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Please explain the issue with your order in detail. For example: 'The bouquet arrived with wilted flowers' or 'Received the wrong item'."
                  className="min-h-[150px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
           {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
           Submit Dispute
        </Button>
      </form>
    </Form>
  );
}
