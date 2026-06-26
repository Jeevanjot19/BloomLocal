
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bike, Loader2, PackageCheck, ListOrdered, ShoppingBasket, Home, Store, Map as MapIcon } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import type { Order } from "@/services/order-service";
import { getAvailableOrders, getOrdersByRiderId, updateOrderRider, updateOrderStatus } from "@/services/order-service";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { updateRiderLocation } from "@/services/tracking-service";

export default function RiderDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [myDeliveries, setMyDeliveries] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // New state for location tracking
  const [isTracking, setIsTracking] = useState(false);
  const [locationWatchId, setLocationWatchId] = useState<number | null>(null);

  const fetchOrders = async () => {
    if (user) {
      setIsLoading(true);
      try {
        const [available, assigned] = await Promise.all([
          getAvailableOrders(),
          getOrdersByRiderId(user.uid)
        ]);
        setAvailableOrders(available);
        setMyDeliveries(assigned);
      } catch (error) {
        console.error("Failed to fetch orders:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not fetch orders. Please refresh the page.",
        });
      } finally {
        setIsLoading(false);
      }
    }
  };
  
  // Start tracking location
  const startTracking = () => {
    if (!user) return;

    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            await updateRiderLocation(user.uid, { lat: latitude, lon: longitude });
          } catch (error) {
            console.error("Failed to update rider location:", error);
          }
        },
        (error) => {
          toast({ variant: "destructive", title: "Location Error", description: `Could not get your location: ${error.message}`});
          stopTracking();
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
      setLocationWatchId(watchId);
      setIsTracking(true);
      toast({ title: "Tracking Started", description: "Your location is now being shared for active deliveries."});
    } else {
        toast({ variant: "destructive", title: "Location Not Supported", description: "Your browser does not support geolocation."});
    }
  };

  // Stop tracking location
  const stopTracking = () => {
    if (locationWatchId !== null) {
      navigator.geolocation.clearWatch(locationWatchId);
      setLocationWatchId(null);
      setIsTracking(false);
      toast({ title: "Tracking Stopped", description: "Your location is no longer being shared."});
    }
  };

  // Effect to manage tracking based on active deliveries
  useEffect(() => {
    const hasActiveDeliveries = myDeliveries.some(o => o.status === 'out_for_delivery');
    if (hasActiveDeliveries && !isTracking) {
      startTracking();
    } else if (!hasActiveDeliveries && isTracking) {
      stopTracking();
    }

    // Cleanup on component unmount
    return () => {
      if (isTracking) {
        stopTracking();
      }
    };
  }, [myDeliveries, isTracking]);


  useEffect(() => {
    if (!authLoading && user) {
      fetchOrders();
    }
  }, [user, authLoading]);

  const handleAcceptDelivery = async (orderId: string) => {
    if (!user) return;
    try {
      await updateOrderRider(orderId, user.uid, 'out_for_delivery');
      toast({
        title: "Delivery Accepted",
        description: "The order has been added to your deliveries.",
      });
      fetchOrders(); // Refresh all orders
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Accept Failed",
        description: error.message || "Could not accept the delivery. It may have been taken by another rider.",
      });
      fetchOrders(); // Refresh to see the latest state
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
    if (!user) return;
    try {
      await updateOrderStatus(orderId, newStatus);
      toast({
        title: "Order Updated",
        description: `The order status has been changed to ${newStatus}.`,
      });
      fetchOrders(); // Refresh orders
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not update the order status.",
      });
    }
  };
  
  const handleViewRoute = (order: Order) => {
    if (!order.shopDetails?.lat || !order.shopDetails?.lon || !order.shippingLat || !order.shippingLon) {
      toast({ variant: "destructive", title: "Location Error", description: "This order is missing critical location data for navigation." });
      return;
    }
  
    // Use OpenStreetMap for directions
    const from = `${order.shopDetails.lat},${order.shopDetails.lon}`;
    const to = `${order.shippingLat},${order.shippingLon}`;
    const osmUrl = `https://www.openstreetmap.org/directions?route=${from}%3B${to}&engine=fossgis_osrm_car`;
    
    window.open(osmUrl, '_blank');
  };


  const OrderCard = ({ order, actions, showMapButton = false }: { order: Order, actions: React.ReactNode, showMapButton?: boolean }) => (
    <Card className="shadow-md">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg font-headline">Order #{order.id.substring(0, 7)}</CardTitle>
            <CardDescription>
                Ready {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
            </CardDescription>
          </div>
          <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'} className="capitalize">{order.status.replace(/_/g, ' ')}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-semibold text-lg">Total Payout: ₹{order.totalAmount.toFixed(2)}</p>
        <Separator/>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <Store className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Pickup From</p>
              <p className="text-sm text-muted-foreground">{order.shopDetails?.name || 'N/A'}</p>
              <p className="text-sm text-muted-foreground">{order.shopDetails?.address || 'N/A'}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Home className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Deliver To</p>
              <p className="text-sm text-muted-foreground">{order.shippingAddress || 'N/A'}</p>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        {showMapButton && (
             <Button variant="outline" onClick={() => handleViewRoute(order)}>
                <MapIcon className="mr-2 h-4 w-4"/> View Route
            </Button>
        )}
        {actions}
      </CardFooter>
    </Card>
  );

  const OrderSkeleton = () => (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-24 mt-2" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-20" />
        <Separator className="my-4"/>
        <div className="space-y-4">
          <Skeleton className="h-10 w-full"/>
          <Skeleton className="h-10 w-full"/>
        </div>
      </CardContent>
      <CardFooter className="justify-end">
        <Skeleton className="h-10 w-28" />
      </CardFooter>
    </Card>
  );


  return (
    <>
    <div className="container mx-auto px-4 py-8 md:px-6 md:py-12">
        <div className="space-y-4 mb-12">
             <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">Rider Dashboard</h1>
             <p className="text-lg text-muted-foreground max-w-3xl">
                Find available deliveries and manage your current jobs.
            </p>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        <section className="space-y-6">
          <div className="flex items-center gap-4">
            <ShoppingBasket className="h-8 w-8 text-primary" />
            <h2 className="text-3xl font-bold font-headline">Available Deliveries</h2>
          </div>
          <div className="space-y-6">
            {isLoading ? (
                <>
                 <OrderSkeleton />
                 <OrderSkeleton />
                </>
            ): availableOrders.length > 0 ? (
              availableOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  actions={
                    <Button onClick={() => handleAcceptDelivery(order.id)}>
                      <Bike className="mr-2 h-4 w-4" /> Accept Delivery
                    </Button>
                  }
                />
              ))
            ) : (
              <p className="text-muted-foreground text-center py-10">No available deliveries right now. Check back soon!</p>
            )}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-4">
            <ListOrdered className="h-8 w-8 text-primary" />
            <h2 className="text-3xl font-bold font-headline">My Deliveries</h2>
          </div>
          <div className="space-y-6">
            {isLoading ? (
                 <OrderSkeleton />
            ): myDeliveries.filter(o => o.status !== 'delivered').length > 0 ? (
              myDeliveries.filter(o => o.status !== 'delivered').map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  showMapButton={true}
                  actions={
                    <Button onClick={() => handleUpdateStatus(order.id, 'delivered')}>
                      <PackageCheck className="mr-2 h-4 w-4" /> Mark as Delivered
                    </Button>
                  }
                />
              ))
            ) : (
              <p className="text-muted-foreground text-center py-10">You have no active deliveries.</p>
            )}
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
