
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { suggestBouquetAction } from "./actions";
import type { SuggestBouquetOutput } from "@/ai/flows/ai-bouquet-suggestions";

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
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, Sparkles, Loader2, Lightbulb, Camera } from "lucide-react";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const formSchema = z.object({
  occasion: z.string().min(3, "Please tell us the occasion."),
  preferences: z.string().min(10, "Please describe your preferences in a bit more detail."),
});

type FormValues = z.infer<typeof formSchema>;

export default function AiAssistantPage() {
  const [suggestion, setSuggestion] = useState<SuggestBouquetOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bannerImage = PlaceHolderImages.find(img => img.id === 'ai-assistant-banner');

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      occasion: "",
      preferences: "",
    },
  });

  async function onSubmit(values: FormValues) {
    setIsLoading(true);
    setSuggestion(null);
    setError(null);
    try {
      const result = await suggestBouquetAction(values);
      setSuggestion(result);
    } catch (e) {
      setError("Sorry, we couldn't generate suggestions at this time. Please try again later.");
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <section className="relative w-full h-72 flex items-center justify-center text-center bg-secondary">
        {bannerImage && (
            <Image src={bannerImage.imageUrl} alt={bannerImage.description} fill className="object-cover opacity-20" data-ai-hint={bannerImage.imageHint} />
        )}
        <div className="relative z-10 container px-6 md:px-8 space-y-4">
          <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">AI Bouquet Assistant</h1>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Describe the person, the occasion, or your vision, and let our AI craft the perfect floral arrangement for you.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container px-6 md:px-8">
          <div className="grid md:grid-cols-12 gap-12">
            <div className="md:col-span-5 lg:col-span-4">
              <Card className="shadow-lg sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-headline">
                    <Bot className="h-6 w-6" />
                    Create Your Perfect Bouquet
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField
                        control={form.control}
                        name="occasion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Occasion</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 10th Anniversary, Graduation" {...field} />
                            </FormControl>
                            <FormDescription>What is the event for?</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="preferences"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Preferences & Details</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="e.g., 'Loves pink and white, prefers a modern look, something cheerful.'"
                                className="min-h-32"
                                {...field}
                              />
                            </FormControl>
                             <FormDescription>Colors, favorite flowers, style, etc.</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={isLoading} size="lg">
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Generating Ideas...
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-2 h-4 w-4" />
                            Get Suggestions
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </div>
            <div className="md:col-span-7 lg:col-span-8">
              <div className="h-full rounded-lg bg-card/50 p-8 flex flex-col items-center justify-center text-center border min-h-[500px]">
                {isLoading && (
                  <div className="space-y-4 text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                    <h3 className="text-2xl font-bold font-headline">Crafting Perfection...</h3>
                    <p className="text-muted-foreground">Our AI is curating the perfect bouquet.</p>
                  </div>
                )}
                {error && (
                  <div className="text-destructive-foreground bg-destructive/90 p-6 rounded-lg">
                    <h3 className="font-bold mb-2">Oops!</h3>
                    <p>{error}</p>
                  </div>
                )}
                {suggestion && (
                  <div className="w-full text-left space-y-8 animate-in fade-in duration-500">
                    {suggestion.imageUrl && (
                      <Card className="bg-background shadow-md overflow-hidden">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-primary font-headline">
                            <Camera className="h-6 w-6" />
                            Visual Concept
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Image src={suggestion.imageUrl} alt="AI-generated bouquet" width={500} height={500} className="rounded-lg w-full h-auto object-contain" />
                        </CardContent>
                      </Card>
                    )}
                    <Card className="bg-background shadow-md">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-primary font-headline">
                          <Sparkles className="h-6 w-6" />
                          Bouquet Suggestion
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 prose prose-base max-w-none">
                        <p className="whitespace-pre-wrap">{suggestion.suggestions}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-background shadow-md">
                       <CardHeader>
                        <CardTitle className="flex items-center gap-2 font-headline">
                           <Lightbulb className="h-6 w-6" />
                           Design Rationale
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 prose max-w-none">
                        <p className="whitespace-pre-wrap text-muted-foreground">{suggestion.reasoning}</p>
                      </CardContent>
                    </Card>
                  </div>
                )}
                {!isLoading && !suggestion && !error && (
                  <div className="space-y-6 text-center">
                    <div className="p-4 inline-block rounded-full bg-primary/10">
                      <Bot className="h-16 w-16 text-primary" />
                    </div>
                    <h3 className="text-2xl font-bold font-headline">Awaiting Your Inspiration</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">Fill out the form, and we'll generate beautiful, personalized bouquet ideas for you.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
