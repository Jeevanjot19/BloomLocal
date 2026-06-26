
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Textarea } from "@/components/ui/textarea";
import { updateRiderDetails } from "@/services/user-service";

const formSchema = z.object({
  contactNumber: z.string().min(10, "Please enter a valid contact number.").max(15),
  address: z.string().min(10, "Please enter a complete address."),
});

type FormValues = z.infer<typeof formSchema>;

export default function RiderDetailsPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const { toast } = useToast();
  const { user, reload } = useAuth();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      contactNumber: "",
      address: "",
    },
  });

  const uploadFile = async (file: File): Promise<string> => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
      });
      const result = await response.json();
      if (!result.success) {
          throw new Error(result.message || 'File upload failed');
      }
      return result.url;
  }

  const handleSubmit = async (values: FormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "You must be logged in." });
        return;
    }
    if (!idProofFile || !licenseFile) {
        toast({ variant: "destructive", title: "Documents Required", description: "Please upload both ID proof and license." });
        return;
    }

    setIsSubmitting(true);
    try {
        const [idProofUrl, licenseUrl] = await Promise.all([
            uploadFile(idProofFile),
            uploadFile(licenseFile)
        ]);

        await updateRiderDetails(user.uid, { ...values, idProofUrl, licenseUrl });

        toast({
            title: "Details Submitted!",
            description: "Your application is now pending approval from an admin.",
        });

        await reload(); // Reload auth context to get new profile state

    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "Submission Failed",
            description: error.message || "Could not save your details. Please try again.",
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 md:px-6 md:py-16">
      <div className="max-w-2xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-3xl font-headline">Complete Your Rider Profile</CardTitle>
            <CardDescription>
              We need a few more details to get you on the road. Please fill out the information below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
                <FormField
                  control={form.control}
                  name="contactNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Your phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Address</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Your complete residential address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormItem>
                  <FormLabel>ID Proof</FormLabel>
                  <FormControl>
                    <Input type="file" accept="image/*,application/pdf" onChange={(e) => setIdProofFile(e.target.files?.[0] || null)} />
                  </FormControl>
                  <FormDescription>Please upload a clear image or PDF of your government-issued ID (e.g., Aadhaar, Voter ID).</FormDescription>
                </FormItem>
                 <FormItem>
                  <FormLabel>Driving License</FormLabel>
                  <FormControl>
                    <Input type="file" accept="image/*,application/pdf" onChange={(e) => setLicenseFile(e.target.files?.[0] || null)} />
                  </FormControl>
                  <FormDescription>Please upload a clear image or PDF of your valid driving license.</FormDescription>
                </FormItem>

                <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Submit for Approval
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
