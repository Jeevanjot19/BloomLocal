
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
import { CheckCircle, Clock, Package, Truck, User, XCircle, CheckCheck, Bike } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import type { Order } from "@/services/order-service";
import { getOrdersByVendorId, updateOrderStatus } from "@/services/order-service";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const getStatusVariant = (status: Order['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
        case 'pending': return 'destructive';
        case 'cancelled': return 'destructive';
        case 'accepted': return 'secondary';
        case 'preparing': return 'secondary';
        case 'ready': return 'outline';
        case 'out_for_delivery': return 'default';
        case 'delivered': return 'default';
        default: return 'secondary';
    }
};

const getStatusInfo = (status: Order['status']): { color: string, icon: React.ReactNode, text: string } => {
    switch (status) {
        case 'pending': return { color: 'bg-orange-500 text-orange-50', icon: <Clock className="h-4 w-4" />, text: 'Pending' };
        case 'accepted': return { color: '', icon: <CheckCircle className="h-4 w-4" />, text: 'Accepted' };
        case 'preparing': return { color: '', icon: <Package className="h-4 w-4" />, text: 'Preparing' };
        case 'ready': return { color: 'bg-yellow-500 text-yellow-50', icon: <Truck className="h-4 w-4" />, text: 'Ready for Pickup' };
        case 'out_for_delivery': return { color: 'bg-blue-500 text-blue-50', icon: <Bike className="h-4 w-4" />, text: 'Out for Delivery' };
        case 'delivered': return { color: 'bg-green-600 text-green-50', icon: <CheckCheck className="h-4 w-4" />, text: 'Delivered' };
        case 'cancelled': return { color: '', icon: <XCircle className="h-4 w-4" />, text: 'Cancelled' };
        default: return { color: '', icon: <Package className="h-4 w-4" />, text: status.replace(/_/g, ' ') };
    }
};

export default function VendorOrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchOrders = async () => {
    if (user) {
      setIsLoading(true);
      const ordersData = await getOrdersByVendorId(user.uid);
      setOrders(ordersData);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchOrders();
    }
  }, [user, authLoading]);

  const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      toast({
        title: "Order Updated",
        description: `The order status has been changed to ${newStatus.replace(/_/g, ' ')}.`,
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
  
  const OrderCard = ({ order, actions }: { order: Order, actions?: React.ReactNode }) => {
    const statusInfo = getStatusInfo(order.status);
    return (
        <Card className="shadow-lg">
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle className="text-lg font-headline">Order #{order.id.substring(0, 7)}</CardTitle>
                    <CardDescription>{format(new Date(order.createdAt), "PPpp")}</CardDescription>
                </div>
                <Badge variant={getStatusVariant(order.status)} className={cn("capitalize items-center gap-2", statusInfo.color)}>
                    {statusInfo.icon}
                    {statusInfo.text}
                </Badge>
            </div>
            <div className="flex items-center pt-2 text-sm text-muted-foreground">
                <User className="mr-2 h-4 w-4" />
                <span>{order.customerName || 'N/A'}</span>
            </div>
        </CardHeader>
        <CardContent>
            <div className="space-y-4">
                {order.items.map(item => (
                    <div key={item.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            {item.imageUrl && <Image src={item.imageUrl} alt={item.name} width={40} height={40} className="rounded-md object-cover" />}
                            <div>
                                <p className="font-semibold">{item.name}</p>
                                <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                            </div>
                        </div>
                        <p className="font-semibold">₹{(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                ))}
            </div>
        </CardContent>
        <Separator />
        <CardFooter className="flex-col items-stretch p-4 space-y-4">
            <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>₹{order.totalAmount.toFixed(2)}</span>
            </div>
            {actions && <div className="flex gap-2 justify-end">{actions}</div>}
        </CardFooter>
        </Card>
    );
  }


  const OrderSkeleton = () => (
    <Card className="shadow-lg">
        <CardHeader>
            <div className="flex justify-between">
                 <Skeleton className="h-6 w-32" />
                 <Skeleton className="h-6 w-20" />
            </div>
             <Skeleton className="h-4 w-48 mt-2" />
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-md" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
        </CardContent>
         <CardFooter className="flex-col items-stretch p-4 space-y-4">
            <div className="flex justify-between">
                 <Skeleton className="h-6 w-24" />
                 <Skeleton className="h-6 w-20" />
            </div>
             <Skeleton className="h-10 w-full mt-2" />
        </CardFooter>
    </Card>
  )
  
  const renderOrderList = (orders: Order[], title: string, icon: React.ReactNode, actions?: (order: Order) => React.ReactNode) => (
    <section className="space-y-6">
      <div className="flex items-center gap-4">
        {icon}
        <h2 className="text-2xl font-bold font-headline">{title}</h2>
      </div>
      <div className="space-y-6">
        {isLoading ? (
            <>
             <OrderSkeleton />
             <OrderSkeleton />
            </>
        ): orders.length > 0 ? (
          orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              actions={actions ? actions(order) : undefined}
            />
          ))
        ) : (
          <p className="text-muted-foreground text-center py-10">No orders in this category.</p>
        )}
      </div>
    </section>
  );

  return (
    <div className="container mx-auto px-4 py-8 md:px-6 md:py-12">
        <div className="space-y-4 mb-12">
             <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">Manage Orders</h1>
             <p className="text-lg text-muted-foreground max-w-3xl">
                Review new orders, manage preparations, and track deliveries to completion.
            </p>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 items-start">
        {renderOrderList(orders.filter(o => o.status === 'pending'), 'New Orders', <Clock className="h-8 w-8 text-primary" />, order => (
            <>
                <Button variant="outline" size="sm" onClick={() => handleUpdateStatus(order.id, 'cancelled')}>
                <XCircle className="mr-2 h-4 w-4" /> Reject
                </Button>
                <Button size="sm" onClick={() => handleUpdateStatus(order.id, 'accepted')}>
                <CheckCircle className="mr-2 h-4 w-4" /> Accept
                </Button>
            </>
        ))}

        {renderOrderList(orders.filter(o => ['accepted', 'preparing'].includes(o.status)), 'In Progress', <Package className="h-8 w-8 text-primary" />, order => (
            order.status === 'accepted' ? (
                <Button onClick={() => handleUpdateStatus(order.id, 'preparing')}>
                    <Package className="mr-2 h-4 w-4" /> Start Preparing
                </Button>
            ) : (
                <Button onClick={() => handleUpdateStatus(order.id, 'ready')}>
                    <Truck className="mr-2 h-4 w-4" /> Mark as Ready
                </Button>
            )
        ))}

        {renderOrderList(orders.filter(o => ['ready', 'out_for_delivery', 'delivered'].includes(o.status)), 'Ready & Delivered', <CheckCheck className="h-8 w-8 text-green-600" />)}
      </div>
    </div>
  );
}
