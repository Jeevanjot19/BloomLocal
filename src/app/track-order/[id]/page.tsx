
"use client";

import { useState, useEffect } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Order } from "@/services/order-service";
import type { RiderLocation } from "@/services/tracking-service";
import { getOrderById } from "@/services/order-service";
import { getRiderLocation } from "@/lib/tracking-client";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bike, Home, Store, Timer } from "lucide-react";
import { format } from "date-fns";
import OrderTrackingMap from '@/components/common/OrderTrackingMap';


export default function TrackOrderPage({ params }: { params: { id: string } }) {
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [riderLocation, setRiderLocation] = useState<RiderLocation | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
        notFound();
        return;
    };

    async function fetchOrder() {
      setIsLoading(true);
      const orderData = await getOrderById(params.id);
      
      if (!orderData || orderData.userId !== user.uid) {
        return notFound();
      }

      setOrder(orderData);
      setIsLoading(false);
    }
    
    fetchOrder();
  }, [params.id, authLoading, user]);


  useEffect(() => {
    if (!order || !order.riderId) return;

    const unsubscribe = getRiderLocation(order.riderId, (location) => {
      setRiderLocation(location);
    });

    return () => unsubscribe();
  }, [order]);
  
  if (isLoading) {
    return (
        <div className="container mx-auto p-4 md:p-8">
            <Skeleton className="h-16 w-1/2 mb-8" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Skeleton className="h-[70vh] w-full" />
                </div>
                <div>
                     <Skeleton className="h-64 w-full" />
                </div>
            </div>
        </div>
    )
  }

  if (!order) {
    return null; // notFound() is called in the effect
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
        <div className="mb-8">
            <h1 className="text-4xl font-headline font-bold">Track Your Order</h1>
            <p className="text-muted-foreground">Order #{order.id.substring(0, 7)} placed on {format(order.createdAt, 'PP')}</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 h-[70vh]">
                <OrderTrackingMap order={order} riderLocation={riderLocation} />
            </div>
            <div className="lg:col-span-1">
                <Card className="shadow-lg">
                    <CardHeader>
                        <CardTitle>Delivery Details</CardTitle>
                        <CardDescription>Estimated arrival time is just a projection and can change.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex items-center gap-4">
                            <Store className="h-6 w-6 text-primary" />
                            <div>
                                <p className="font-semibold">From</p>
                                <p className="text-sm text-muted-foreground">{order.shopDetails?.name}</p>
                            </div>
                        </div>
                         <div className="flex items-center gap-4">
                            <Home className="h-6 w-6 text-primary" />
                            <div>
                                <p className="font-semibold">To</p>
                                <p className="text-sm text-muted-foreground">{order.shippingAddress}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Bike className="h-6 w-6 text-primary" />
                            <div>
                                <p className="font-semibold">Status</p>
                                <p className="text-sm text-muted-foreground capitalize">{order.status.replace(/_/g, ' ')}</p>
                            </div>
                        </div>
                         {riderLocation?.estimatedTime && (
                             <div className="flex items-center gap-4">
                                <Timer className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Estimated Arrival</p>
                                    <p className="text-sm text-muted-foreground">{riderLocation.estimatedTime}</p>
                                </div>
                            </div>
                         )}
                    </CardContent>
                </Card>
            </div>
        </div>
    </div>
  );
}
