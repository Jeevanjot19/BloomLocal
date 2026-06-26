
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { getAllOrders, Order } from "@/services/order-service";
import { getShops, Shop } from "@/services/shop-service";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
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

export default function AdminAllOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [allOrders, allShops] = await Promise.all([
        getAllOrders(),
        getShops()
      ]);
      setOrders(allOrders);
      setShops(allShops);
      setIsLoading(false);
    }
    fetchData();
  }, []);

  const getShopName = (order: Order) => {
    if (order.shopDetails?.name) {
      return order.shopDetails.name;
    }
    // Fallback for older orders
    const shop = shops.find(s => s.id === order.shopId);
    return shop?.name || 'N/A';
  }


  return (
      <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
        <header>
          <h1 className="text-3xl font-bold font-headline">All Orders</h1>
          <p className="text-muted-foreground">A complete history of all orders placed on the platform.</p>
        </header>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Order History</CardTitle>
            <CardDescription>
                {isLoading ? "Loading orders..." : `A total of ${orders.length} orders found.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 15 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  orders.map(order => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.id.substring(0, 7)}...</TableCell>
                      <TableCell>{format(new Date(order.createdAt as number), "P")}</TableCell>
                      <TableCell>{order.customerName}</TableCell>
                       <TableCell>{getShopName(order)}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(order.status)} className="capitalize">
                            {order.status.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">₹{order.totalAmount.toFixed(2)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
  );
}
