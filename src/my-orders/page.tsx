
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import type { Order } from "@/services/order-service";
import { getOrdersByUserId, updateOrderAsReviewed } from "@/services/order-service";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import { format } from "date-fns";
import { ShoppingBag, Wand2, Bike, PackageCheck, Clock, Package, Truck, XCircle, CheckCircle, Star, ShieldAlert, MapPin, MessageSquare, ShieldHalf, Handshake } from "lucide-react";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { ReviewForm, ReviewFormValues } from "@/components/common/ReviewForm";
import { addShopReview } from "@/services/review-service";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { DisputeForm, DisputeFormValues } from "@/components/common/DisputeForm";
import { createDispute, updateOrderAsDisputed } from "@/services/dispute-service";
import type { Dispute } from "@/services/dispute-service";
import { getShopById } from "@/services/shop-service";
import Link from "next/link";


const getStatusInfo = (status: Order['status']): { variant: "default" | "secondary" | "destructive" | "outline", color?: string, icon: React.ReactNode, text: string } => {
    switch (status) {
        case 'pending':
            return { variant: 'secondary', color: 'bg-orange-500 text-orange-50', icon: <Clock className="h-4 w-4" />, text: 'Pending' };
        case 'accepted':
            return { variant: 'secondary', icon: <CheckCircle className="h-4 w-4" />, text: 'Accepted' };
        case 'preparing':
            return { variant: 'secondary', icon: <Package className="h-4 w-4" />, text: 'Preparing' };
        case 'ready':
            return { variant: 'outline', color: 'bg-yellow-500 text-yellow-50', icon: <Truck className="h-4 w-4" />, text: 'Ready' };
        case 'out_for_delivery':
            return { variant: 'default', color: 'bg-blue-500 text-blue-50', icon: <Bike className="h-4 w-4" />, text: 'Out for Delivery' };
        case 'delivered':
            return { variant: 'default', color: 'bg-green-600 text-green-50', icon: <PackageCheck className="h-4 w-4" />, text: 'Delivered' };
        case 'cancelled':
             return { variant: 'destructive', icon: <XCircle className="h-4 w-4" />, text: 'Cancelled' };
        default:
            return { variant: 'secondary', icon: <Package className="h-4 w-4" />, text: status };
    }
};


export default function MyOrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isReviewFormOpen, setReviewFormOpen] = useState(false);
  const [isDisputeFormOpen, setDisputeFormOpen] = useState(false);

  const fetchOrders = async () => {
    if (user) {
      setIsLoading(true);
      const userOrders = await getOrdersByUserId(user.uid);
      setOrders(userOrders);
      setIsLoading(false);
    }
  };


  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!authLoading && user) {
        fetchOrders();
    }
  }, [user, authLoading]);
  
  const handleOpenReviewDialog = (order: Order) => {
    setSelectedOrder(order);
    setReviewFormOpen(true);
  };

   const handleOpenDisputeDialog = (order: Order) => {
    setSelectedOrder(order);
    setDisputeFormOpen(true);
  };

  const handleReviewSubmit = async (values: ReviewFormValues) => {
    if (!user || !selectedOrder) return;
    try {
      await addShopReview({
        shopId: selectedOrder.shopId,
        orderId: selectedOrder.id,
        userId: user.uid,
        userName: user.displayName || 'Anonymous',
        rating: values.rating,
        comment: values.comment,
      });
      await updateOrderAsReviewed(selectedOrder.id);
      toast({ title: "Review Submitted", description: "Thank you for your feedback!" });
      fetchOrders(); 
    } catch (error) {
      toast({ variant: "destructive", title: "Submission Failed", description: "Could not submit your review. Please try again." });
    } finally {
      setReviewFormOpen(false);
      setSelectedOrder(null);
    }
  };

   const handleDisputeSubmit = async (values: DisputeFormValues) => {
    if (!user || !selectedOrder) return;
    try {
      const shop = await getShopById(selectedOrder.shopId);
      if (!shop) {
        throw new Error("Vendor for this order not found.");
      }
      
      await createDispute({
        orderId: selectedOrder.id,
        shopId: selectedOrder.shopId,
        userId: user.uid,
        customerName: selectedOrder.customerName,
        reason: values.reason,
        vendorId: shop.vendorId
      });
      await updateOrderAsDisputed(selectedOrder.id);
      toast({ title: "Dispute Submitted", description: "Your issue has been sent to the vendor for review." });
      fetchOrders();
      router.push('/my-disputes');
    } catch (error: any) {
      toast({ variant: "destructive", title: "Submission Failed", description: error.message || "Could not submit your dispute. Please try again." });
    } finally {
      setDisputeFormOpen(false);
      setSelectedOrder(null);
    }
  };


  const OrderSkeleton = () => (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex justify-between">
          <Skeleton className="h-6 w-3/5" />
          <Skeleton className="h-6 w-1/4" />
        </div>
        <Skeleton className="h-4 w-2/5 mt-2" />
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-md" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Skeleton className="h-10 w-full" />
      </CardFooter>
    </Card>
  );

  return (
    <>
    <Dialog open={isReviewFormOpen} onOpenChange={setReviewFormOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Rate Your Order</DialogTitle>
                <DialogDescription>
                    Share your experience for order #{selectedOrder?.id.substring(0,7)} to help others.
                </DialogDescription>
            </DialogHeader>
            <ReviewForm onSubmit={handleReviewSubmit} />
        </DialogContent>
    </Dialog>

    <Dialog open={isDisputeFormOpen} onOpenChange={setDisputeFormOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Report an Issue</DialogTitle>
                <DialogDescription>
                    Describe the problem with order #{selectedOrder?.id.substring(0,7)}. The vendor will be notified.
                </DialogDescription>
            </DialogHeader>
            <DisputeForm onSubmit={handleDisputeSubmit} />
        </DialogContent>
    </Dialog>

    <div className="container mx-auto px-4 py-8 md:px-6 md:py-16">
      <div className="space-y-4 mb-12">
        <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">My Orders</h1>
        <p className="text-lg text-muted-foreground max-w-3xl">
          Track the status of your past and current orders.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-8">
            <OrderSkeleton />
            <OrderSkeleton />
        </div>
      ) : orders.length > 0 ? (
        <div className="space-y-8">
          {orders.map((order) => {
            const statusInfo = getStatusInfo(order.status);
            
            return (
                <Card key={order.id} className="shadow-lg animate-in fade-in duration-500 overflow-hidden">
                  <CardHeader className="flex-row justify-between items-start">
                      <div>
                      <CardTitle className="font-headline">Order #{order.id.substring(0, 7)}</CardTitle>
                      <CardDescription>{format(new Date(order.createdAt), "PPpp")}</CardDescription>
                      </div>
                       <Badge variant={statusInfo.variant} className={cn("capitalize text-sm items-center gap-2", statusInfo.color)}>
                          {statusInfo.icon}
                          {statusInfo.text}
                      </Badge>
                  </CardHeader>
                  <CardContent>
                      <div className="space-y-4">
                      {order.items.map((item) => (
                          item.type === 'custom_bouquet' ? (
                          <Accordion type="single" collapsible className="w-full" key={item.id}>
                              <AccordionItem value="item-1">
                              <div className="flex items-center justify-between">
                                  <AccordionTrigger className="flex-1 py-2">
                                  <div className="flex items-center gap-4">
                                      <Wand2 className="h-6 w-6 text-primary" />
                                      <div>
                                      <p className="font-semibold text-left">{item.bouquetName || 'Custom Bouquet'}</p>
                                      <p className="text-sm text-muted-foreground">{item.items?.length} items</p>
                                      </div>
                                  </div>
                                  </AccordionTrigger>
                                  <p className="font-semibold pr-4">₹{(item.price * item.quantity).toFixed(2)}</p>
                              </div>
                              <AccordionContent>
                                  <div className="pl-12 mt-2 space-y-3 border-l ml-2">
                                  {item.items?.map(subItem => (
                                      <div key={subItem.id} className="flex justify-between items-center text-sm pl-4">
                                      <span className="text-muted-foreground">{subItem.name}</span>
                                      <span className="text-muted-foreground">₹{subItem.price.toFixed(2)}</span>
                                      </div>
                                  ))}
                                  </div>
                              </AccordionContent>
                              </AccordionItem>
                          </Accordion>
                          ) : (
                          <div key={item.id} className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                              {item.imageUrl && (
                                  <Image src={item.imageUrl} alt={item.name} width={64} height={64} className="rounded-md object-cover"/>
                              )}
                              <div>
                                  <p className="font-semibold">{item.name}</p>
                                  <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                              </div>
                              </div>
                              <p className="font-semibold">₹{(item.price * item.quantity).toFixed(2)}</p>
                          </div>
                          )
                      ))}
                      </div>
                  </CardContent>
                  <Separator />
                  <CardFooter className="py-4 flex-col items-stretch space-y-4">
                      <div className="flex justify-between font-bold text-lg">
                          <span>Total</span>
                          <span>₹{order.totalAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-2">
                          {order.status === 'out_for_delivery' && (
                              <Button asChild className="flex-1">
                                  <Link href={`/track-order/${order.id}`}>
                                      <MapPin className="mr-2 h-4 w-4"/>
                                      Track Order
                                  </Link>
                              </Button>
                          )}
                          {order.status === 'delivered' && !order.isReviewed && !order.isDisputed && (
                              <Button onClick={() => handleOpenReviewDialog(order)} variant="outline" className="flex-1">
                                  <Star className="mr-2 h-4 w-4" /> Rate & Review
                              </Button>
                          )}
                          {order.status === 'delivered' && !order.isDisputed && (
                              <Button onClick={() => handleOpenDisputeDialog(order)} variant="destructive" className="flex-1">
                                  <ShieldAlert className="mr-2 h-4 w-4" /> Report Issue
                              </Button>
                          )}
                           {order.isDisputed && (
                               <Button asChild variant="secondary" className="flex-1">
                                  <Link href="/my-disputes">
                                    <MessageSquare className="mr-2 h-4 w-4" /> View Dispute
                                  </Link>
                               </Button>
                           )}
                      </div>
                  </CardFooter>
                </Card>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center py-24 border rounded-lg bg-muted/20">
          <ShoppingBag className="h-20 w-20 text-muted-foreground/30 mb-4" />
          <h2 className="text-2xl font-bold font-headline">No Orders Yet</h2>
          <p className="text-muted-foreground">You haven't placed any orders. Start shopping to see them here!</p>
        </div>
      )}
    </div>
    </>
  );
}
