

"use client";

import { useState, useEffect, use } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MinusCircle, PlusCircle, Trash2, Wand2, Star, MapPin, AlertTriangle, ShoppingBasket, Flower, Gift, ArrowLeft, Loader2, ShoppingCart, Ribbon } from "lucide-react";
import Image from "next/image";
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { getShopById, Product, Shop } from '@/services/shop-service';
import { notFound, useRouter, useSearchParams } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart, CartItem } from '@/hooks/use-cart';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useAuth } from '@/hooks/use-auth';
import { createOrder } from '@/services/order-service';
import type { Order } from "@/services/order-service";
import { BouquetBuilder } from '@/components/common/BouquetBuilder';
import { Review, getReviewsByShopId } from '@/services/review-service';
import { ReviewsList } from '@/components/common/ReviewsList';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CartSheet } from '@/components/common/CartSheet';

// This is a temporary function to map the new Product `category`
// to the old BouquetItem `type` for the builder UI.
// This should be replaced with a more robust system later.
function mapProductToBuilderType(product: Product): 'flower' | 'wrapping' | 'extra' {
    if (product.category === 'fresh flowers') return 'flower';
    if (product.category === 'wrappers') return 'wrapping';
    if (product.category === 'accessories') return 'extra';
    // Default fallback
    return 'flower';
}

type Category = 'fresh flowers' | 'pre-made bouquets' | 'custom bouquets' | 'wrappers' | 'accessories' | 'reviews';

const TABS: { value: Category, label: string, icon: React.ReactNode }[] = [
    { value: 'fresh flowers', label: 'Fresh Flowers', icon: <Flower className="h-5 w-5" /> },
    { value: 'pre-made bouquets', label: 'Bouquets', icon: <ShoppingBasket className="h-5 w-5" /> },
    { value: 'custom bouquets', label: 'Builder', icon: <Wand2 className="h-5 w-5" /> },
    { value: 'accessories', label: 'Accessories', icon: <Gift className="h-5 w-5" /> },
    { value: 'reviews', label: 'Reviews', icon: <Star className="h-5 w-5" /> },
]

export default function ShopDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const searchParams = useSearchParams();
  const [shop, setShop] = useState<Shop | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<Category | 'cart'>('fresh flowers');
  const [selectedItem, setSelectedItem] = useState<Product | null>(null);
  const [isCartSheetOpen, setIsCartSheetOpen] = useState(false);
  
  const { cart, addToCart, removeFromCart, cartShopId, clearCart, cartItemCount } = useCart();
  const { toast } = useToast();


  useEffect(() => {
    async function fetchShopData() {
      setIsLoading(true);
      const [shopData, reviewsData] = await Promise.all([
          getShopById(params.id),
          getReviewsByShopId(params.id)
      ]);
      
      if (!shopData) {
        notFound();
      } else {
        setShop(shopData);
        setReviews(reviewsData);
        // Check for product ID in URL after shop data is loaded
        const productId = searchParams.get('product');
        if (productId) {
            const product = shopData.inventory.find(p => p.id === productId);
            if (product) {
                setSelectedItem(product);
            }
        }
      }
      setIsLoading(false);
    }
    fetchShopData();
  }, [params.id, searchParams]);

  useEffect(() => {
    const category = searchParams.get('category');
    if (category) {
      setActiveTab(category as Category);
    }
  }, [searchParams]);

  
  if (isLoading) {
    return (
       <div className="container px-6 md:px-8 py-16 md:py-24">
        <Skeleton className="h-72 w-full mb-12" />
        <Skeleton className="h-12 w-full mb-8" />
        <div className="grid md:grid-cols-12 gap-12">
            <div className="md:col-span-12">
                 <Skeleton className="h-screen w-full" />
            </div>
        </div>
      </div>
    )
  }
  
  if (!shop) {
    return null; // notFound() is called in effect
  }
  
  
  const availableItems = shop.inventory.map(p => ({
      ...p,
      quantity: 0, // Not used here, just to satisfy type
      type: mapProductToBuilderType(p)
  }));

  const handleAddToCart = (item: Product) => {
    // Check if adding from a different shop
    if (cartShopId && cartShopId !== shop.id) {
       setPendingItem(item);
       setIsAlertOpen(true);
    } else {
      addToCart(item, shop.id);
       toast({
        title: "Added to Cart",
        description: `${item.name} has been added to your cart.`,
      });
    }
  };

  const handleConfirmNewShop = () => {
    if (pendingItem) {
        clearCart();
        addToCart(pendingItem, shop.id);
        toast({
          title: "New Cart Started",
          description: `Your old cart was cleared. You're now creating a cart from ${shop.name}.`,
        });
        setPendingItem(null);
    }
    setIsAlertOpen(false);
  };

  const renderItemGrid = (category: Product['category']) => {
    const items = availableItems.filter(item => item.category === category);

    if (items.length === 0) {
        return <div className="text-center py-24 text-muted-foreground col-span-full">No items in this category yet.</div>;
    }

    return items.map(item => {
        const cartItem = cart.find(cartItem => cartItem.id === item.id);
        return (
          <Card key={item.id} className={cn("overflow-hidden cursor-pointer transition-all hover:shadow-xl hover:-translate-y-1", cartItem && "ring-2 ring-primary shadow-lg", selectedItem?.id === item.id && "ring-2 ring-primary ring-offset-2")}>
            <CardContent className="p-0 relative" onClick={() => setSelectedItem(item)}>
              {item.imageUrl && <Image src={item.imageUrl} alt={item.name} width={400} height={400} className="aspect-square object-cover" />}
               {cartItem && <div className="absolute top-2 right-2 bg-primary text-primary-foreground h-7 w-7 rounded-full flex items-center justify-center text-sm font-bold">{cartItem.quantity}</div>}
              <div className="p-4 text-center">
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-muted-foreground">₹{item.price.toFixed(2)}</p>
              </div>
            </CardContent>
          </Card>
        );
      })
  };

   const renderDetailedView = () => {
    if (!selectedItem) return null;
    const cartItem = cart.find(ci => ci.id === selectedItem.id);

    return (
      <div className="col-span-full">
        <Button variant="ghost" onClick={() => setSelectedItem(null)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to all items
        </Button>
        <Card className="overflow-hidden shadow-xl">
          <div className="grid md:grid-cols-2">
            <div className="relative aspect-square">
              {selectedItem.imageUrl && <Image src={selectedItem.imageUrl} alt={selectedItem.name} fill className="object-cover" />}
            </div>
            <div className="flex flex-col p-8">
              <h2 className="text-3xl font-bold font-headline mb-2">{selectedItem.name}</h2>
              <p className="text-muted-foreground mb-6">{selectedItem.description}</p>
              <div className="mt-auto">
                <Separator className="my-6"/>
                <div className="flex justify-between items-center">
                  <p className="text-2xl font-bold">₹{selectedItem.price.toFixed(2)}</p>
                  <div className="flex items-center gap-2">
                    {cartItem ? (
                      <>
                        <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => removeFromCart(selectedItem.id)}>
                            {cartItem.quantity > 1 ? <MinusCircle className="h-5 w-5" /> : <Trash2 className="h-5 w-5 text-destructive"/>}
                        </Button>
                        <span className="text-xl font-bold w-10 text-center">{cartItem.quantity}</span>
                         <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => handleAddToCart(selectedItem)}>
                            <PlusCircle className="h-5 w-5" />
                        </Button>
                      </>
                    ) : (
                      <Button size="lg" onClick={() => handleAddToCart(selectedItem)}>Add to Cart</Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  };
  
  const handleTabChange = (value: string) => {
      if (value === 'cart') {
          setIsCartSheetOpen(true);
          // Don't change the active tab state for 'cart'
      } else {
          setActiveTab(value as Category);
          setSelectedItem(null);
      }
  }

  const renderContentForTab = (tab: Category | 'cart') => {
    if (selectedItem && tab !== 'cart') {
        return renderDetailedView();
    }
    
    switch (tab) {
        case 'fresh flowers':
            return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">{renderItemGrid('fresh flowers')}</div>;
        case 'pre-made bouquets':
            return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">{renderItemGrid('pre-made bouquets')}</div>;
        case 'accessories':
            return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">{renderItemGrid('accessories')}</div>;
        case 'custom bouquets':
            return <BouquetBuilder items={availableItems} shopId={shop.id} />;
        case 'reviews':
            return <ReviewsList reviews={reviews} />;
        default:
            return null;
    }
  }


  return (
    <>
    <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive"/> Start a New Cart?</AlertDialogTitle>
            <AlertDialogDescription>
                Your current cart contains items from a different florist. You can only order from one shop at a time.
                <br /><br />
                Would you like to clear your current cart and start a new one at <strong>{shop.name}</strong>?
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingItem(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmNewShop}>Clear and Add</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    
    <CartSheet open={isCartSheetOpen} onOpenChange={setIsCartSheetOpen} />

    <section className="relative w-full h-72 flex items-center justify-center text-center bg-secondary">
        {shop.imageUrl && (
            <Image src={shop.imageUrl} alt={`Banner for ${shop.name}`} fill className="object-cover opacity-20" />
        )}
        <div className="relative z-10 container px-6 md:px-8 space-y-4">
          <h1 className="text-4xl font-headline font-bold tracking-tight text-foreground sm:text-6xl">{shop.name}</h1>
            <div className="flex items-center justify-center gap-x-6 gap-y-2 text-foreground/80 flex-wrap">
                <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-yellow-400 fill-current" />
                    <span>{shop.rating.toFixed(1)} ({reviews.length} reviews)</span>
                </div>
                <Separator orientation="vertical" className="h-5 bg-border" />
                <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    <span>{shop.address}, {shop.pincode}</span>
                </div>
            </div>
        </div>
      </section>

    <div className="container px-6 md:px-8 py-16 md:py-24">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <div className="flex justify-center">
            <TabsList className="grid h-auto grid-cols-3 sm:grid-cols-6 mb-12">
                {TABS.map(tab => (
                    <TabsTrigger key={tab.value} value={tab.value} className="flex-col sm:flex-row h-auto gap-2 py-2 px-4">
                        {tab.icon}
                        <span>{tab.label}</span>
                    </TabsTrigger>
                ))}
                 <TabsTrigger value="cart" className="flex-col sm:flex-row h-auto gap-2 py-2 px-4 relative">
                    <ShoppingCart className="h-5 w-5" />
                    <span>Your Cart</span>
                    {cartItemCount > 0 && (
                        <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                            {cartItemCount}
                        </span>
                    )}
                </TabsTrigger>
            </TabsList>
        </div>
        
        {TABS.map(tab => (
            <TabsContent key={tab.value} value={tab.value}>
                {renderContentForTab(tab.value)}
            </TabsContent>
        ))}

      </Tabs>
    </div>
    </>
  );
}
