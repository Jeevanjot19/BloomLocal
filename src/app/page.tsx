
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ArrowRight, Bot, MapPin, ShoppingBasket } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-background');

  return (
    <div className="flex flex-col min-h-dvh">
      <section className="relative w-full h-[70vh] md:h-[85vh] flex items-center justify-center text-center">
        {heroImage && (
          <Image
            src={heroImage.imageUrl}
            alt={heroImage.description}
            fill
            className="object-cover object-center"
            priority
            data-ai-hint={heroImage.imageHint}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        <div className="relative z-10 container px-6 md:px-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-6xl md:text-7xl text-foreground">
              Artisanal Flowers, Delivered with Care
            </h1>
            <p className="text-lg md:text-xl text-foreground/80 max-w-3xl mx-auto">
              Discover unique bouquets from local florists or create your own. BloomLocal connects you with the finest flowers in your neighborhood.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/shops" className="w-full sm:w-auto">
                <Button size="lg" className="w-full">
                  Find a Local Florist <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/ai-assistant" className="w-full sm:w-auto">
                <Button size="lg" variant="secondary" className="w-full">
                  Use AI Assistant
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-background">
        <div className="container px-6 md:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl font-bold font-headline tracking-tighter sm:text-4xl">How It Works</h2>
            <p className="max-w-2xl mx-auto text-muted-foreground md:text-lg">
              Fresh flowers in three simple steps.
            </p>
          </div>
          <div className="grid gap-12 md:grid-cols-3 md:gap-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 rounded-full bg-primary/10">
                <MapPin className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-bold font-headline">1. Find Your Florist</h3>
              <p className="text-muted-foreground max-w-xs">Enter your address to discover beautiful flower shops right in your community.</p>
            </div>
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 rounded-full bg-primary/10">
                <ShoppingBasket className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-bold font-headline">2. Choose Your Blooms</h3>
              <p className="text-muted-foreground max-w-xs">Select from pre-made arrangements or build a unique bouquet with our customizer.</p>
            </div>
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 rounded-full bg-primary/10">
                <Bot className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-bold font-headline">3. Get AI Suggestions</h3>
              <p className="text-muted-foreground max-w-xs">Stuck for ideas? Our AI assistant helps you design the perfect bouquet for any occasion.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-secondary/50">
        <div className="container px-6 md:px-8">
          <div className="grid md:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="space-y-6">
                <h2 className="text-3xl font-bold font-headline tracking-tighter sm:text-4xl">Your Personal Florist Assistant</h2>
                <p className="text-muted-foreground md:text-lg">
                  Let our AI help you craft the perfect message. Tell us the occasion and your preferences, and we'll suggest stunning flower combinations, color palettes, and accessories to create a truly memorable bouquet.
                </p>
                <Button asChild size="lg">
                  <Link href="/ai-assistant">
                    Try the AI Assistant <Bot className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
            </div>
            <Card className="shadow-lg">
              <CardContent className="p-8">
                <div className="flex flex-col items-center text-center bg-accent/50 p-8 rounded-lg">
                  <Bot className="h-16 w-16 text-primary mb-6" />
                  <blockquote className="text-lg text-foreground italic">"For a 10th anniversary, consider a mix of daffodils, representing ten years, with classic red roses for passion. Wrap in elegant gold paper to mark the milestone."</blockquote>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
