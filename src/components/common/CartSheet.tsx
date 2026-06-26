
"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";
import { Loader2, MinusCircle, PlusCircle, ShoppingCart, Trash2, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { createOrder } from "@/services/order-service";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import type { Order } from "@/services/order-service";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";
import { Label } from "../ui/label";
import { getShopById } from "@/services/shop-service";
import { Textarea } from "../ui/textarea";
import dynamic from "next/dynamic";
import { Skeleton } from "../ui/skeleton";

const MapInput = dynamic(() => import('./MapInput').then(mod => mod.MapInput), { 
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full" />
});

interface CartSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function CartSheet({ open, onOpenChange }: CartSheetProps) {
  const { cart, removeFromCart, addToCart, getCartTotal, clearCart, cartShopId, removeProductCompletely } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [mapAddress, setMapAddress] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [shippingCoords, setShippingCoords] = useState<{lat: number, lon: number} | null>(null);

  const handlePlaceOrder = async () => {
     if (!user) {
      toast({
        variant: "destructive",
        title: "Not Logged In",
        description: "Please log in to place an order.",
      });
      onOpenChange(false);
      router.push('/login');
      return;
    }

    if (!cartShopId) {
        toast({ variant: "destructive", title: "Error", description: "Cart is missing shop information." });
        return;
    }
     if (!mapAddress.trim() || !shippingCoords) {
      toast({ variant: "destructive", title: "Address Required", description: "Please select your delivery area on the map." });
      return;
    }
    if (!manualAddress.trim()) {
        toast({ variant: "destructive", title: "Address Required", description: "Please enter your detailed address." });
        return;
    }

    const fullShippingAddress = `${manualAddress}, ${mapAddress}`;
    
    setIsPlacingOrder(true);
    try {
        const shop = await getShopById(cartShopId);
        if (!shop) {
             toast({ variant: "destructive", title: "Error", description: "Shop not found." });
             setIsPlacingOrder(false);
             return;
        }

        const orderInput: Omit<Order, 'id' | 'createdAt'> = {
            userId: user.uid,
            vendorId: shop.vendorId, 
            shopId: cartShopId,
            items: cart,
            totalAmount: getCartTotal(),
            status: 'pending',
            paymentIntentId: 'cod', // Cash on Delivery
            customerName: `${user.displayName || user.email}`,
            shippingAddress: fullShippingAddress,
            shippingLat: shippingCoords.lat,
            shippingLon: shippingCoords.lon,
        };

        await createOrder(orderInput);

        toast({
            title: "Order Placed!",
            description: "Your order has been sent to the vendor.",
        });

        clearCart();
        setMapAddress('');
        setManualAddress('');
        onOpenChange(false);
        router.push('/my-orders');

    } catch(error: any) {
        toast({
            variant: "destructive",
            title: "Order Failed",
            description: error.message || "There was a problem placing your order.",
        });
    } finally {
        setIsPlacingOrder(false);
    }
  }


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col pr-0 sm:max-w-3xl">
        <SheetHeader className="px-6">
          <SheetTitle>My Bouquet</SheetTitle>
           <SheetDescription>
            {cart.length > 0 ? "Review your items before checkout." : "Your cart is empty."}
          </SheetDescription>
        </SheetHeader>
        
        {cart.length > 0 ? (
          <>
            <ScrollArea className="flex-1 my-4">
              <div className="flex flex-col gap-8 pr-6">
              {cart.map((item) => (
                item.type === 'custom_bouquet' ? (
                  <Accordion type="single" collapsible className="w-full" key={item.id}>
                    <AccordionItem value="item-1">
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                           <AccordionTrigger className="p-0">
                            <div className="flex items-center gap-2">
                              <Wand2 className="h-5 w-5 text-primary" />
                              <h4 className="font-semibold text-left">{item.bouquetName || 'Custom Bouquet'}</h4>
                            </div>
                          </AccordionTrigger>
                           <p className="text-sm text-muted-foreground ml-1">
                              {item.items?.length} items
                            </p>
                        </div>
                        <div className="flex flex-col items-end">
                           <p className="font-semibold">
                            ₹{(item.price * item.quantity).toFixed(2)}
                          </p>
                          <Button variant="ghost" size="icon" className="h-7 w-7 mt-1" onClick={() => removeProductCompletely(item.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="pl-8 mt-2 space-y-3">
                          {item.items?.map(subItem => (
                            <div key={subItem.id} className="flex justify-between items-center text-sm">
                              <span className="text-muted-foreground">{subItem.name}</span>
                              <span className="text-muted-foreground">₹{subItem.price.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                ) : (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md">
                      {item.imageUrl && (
                          <Image
                              src={item.imageUrl}
                              alt={item.name}
                              fill
                              className="object-cover"
                          />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold">{item.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        ₹{item.price.toFixed(2)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => removeFromCart(item.id)}>
                              {item.quantity > 1 ? <MinusCircle className="h-4 w-4" /> : <Trash2 className="h-4 w-4 text-destructive"/>}
                          </Button>
                          <span className="w-6 text-center font-medium">{item.quantity}</span>
                          {(item.type === 'flower' || item.category === 'pre-made bouquets') && (
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => addToCart(item, cartShopId!)}>
                              <PlusCircle className="h-4 w-4" />
                            </Button>
                          )}
                      </div>
                    </div>
                    <p className="font-semibold">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </p>
                  </div>
                )
              ))}
                <div className="space-y-6">
                    <Separator />
                    <div className="grid w-full gap-4">
                        <Label htmlFor="manual-address-sheet" className="font-semibold">House/Flat No., Street, Landmark</Label>
                        <Textarea 
                            id="manual-address-sheet"
                            placeholder="e.g., #123, Rosewood Apartments, Near City Park"
                            value={manualAddress}
                            onChange={(e) => setManualAddress(e.target.value)}
                        />
                    </div>
                    <div className="grid w-full gap-4">
                        <Label htmlFor="shipping-address-sheet" className="font-semibold">Area / Pincode</Label>
                        <MapInput onLocationChange={({lat, lon, address}) => {
                          setMapAddress(address);
                          setShippingCoords({lat, lon: lon});
                        }} />
                    </div>
                </div>
              </div>
            </ScrollArea>
            <SheetFooter className="px-6 pt-4 mt-auto">
              <div className="w-full space-y-4">
                <Separator />
                <div className="flex justify-between font-semibold text-lg">
                    <span>Subtotal</span>
                    <span>₹{getCartTotal().toFixed(2)}</span>
                </div>
                 <Button className="w-full" size="lg" disabled={isPlacingOrder} onClick={handlePlaceOrder}>
                    {isPlacingOrder ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Placing Order...</> : 'Place Order (Pay on Delivery)'}
                </Button>
                <Button variant="outline" className="w-full" onClick={() => clearCart()}>
                    Clear Bouquet
                </Button>
              </div>
            </SheetFooter>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center space-y-4">
            <ShoppingCart className="h-20 w-20 text-muted-foreground/30" />
            <p className="text-muted-foreground">Your bouquet is waiting to be created!</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
