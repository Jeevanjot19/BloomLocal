"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, ShoppingCart, Store, Bike, DollarSign, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getAllUsers, UserProfile } from "@/services/user-service";
import { getAllOrders, Order } from "@/services/order-service";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { SalesOverviewChart } from "@/components/vendor/SalesOverviewChart";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    customers: 0,
    vendors: 0,
    riders: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [users, allOrders] = await Promise.all([
          getAllUsers(),
          getAllOrders(),
        ]);

        let customerCount = 0;
        let vendorCount = 0;
        let riderCount = 0;

        users.forEach(user => {
          if (user.roles.includes('customer')) customerCount++;
          if (user.roles.includes('vendor')) vendorCount++;
          if (user.roles.includes('rider')) riderCount++;
        });
        
        const totalOrders = allOrders.length;
        const totalRevenue = allOrders
          .filter(o => o.status === 'delivered')
          .reduce((acc, order) => acc + order.totalAmount, 0);

        setStats({
          totalUsers: users.length,
          customers: customerCount,
          vendors: vendorCount,
          riders: riderCount,
          totalOrders,
          totalRevenue,
        });
        
        const sortedOrders = [...allOrders].sort((a, b) => b.createdAt - a.createdAt);
        setOrders(sortedOrders);

      } catch (error) {
        console.error("Failed to fetch admin dashboard data:", error);
        toast({
            variant: "destructive",
            title: "Error fetching data",
            description: "Could not load dashboard statistics. Please try again later."
        })
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [toast]);

  const StatCard = ({ title, value, icon, description, loading, actions }: { title: string, value: string | number, icon: React.ReactNode, description: string, loading: boolean, actions?: React.ReactNode }) => (
    <Card className="shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{value}</div>}
        <p className="text-xs text-muted-foreground">{description}</p>
        {actions && !loading ? actions : null}
      </CardContent>
    </Card>
  );

  return (
      <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
        <header>
          <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
          <p className="text-muted-foreground">An overview of the BloomLocal platform.</p>
        </header>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Revenue"
            value={`₹${stats.totalRevenue.toFixed(2)}`}
            icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
            description="From all delivered orders"
            loading={isLoading}
          />
          <StatCard
            title="Total Orders"
            value={stats.totalOrders}
            icon={<ShoppingCart className="h-4 w-4 text-muted-foreground" />}
            description="All orders placed on the platform"
            loading={isLoading}
          />
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<Users className="h-4 w-4 text-muted-foreground" />}
            description="Total registered users"
            loading={isLoading}
             actions={
              <Button asChild variant="link" className="p-0 h-auto text-sm mt-2">
                  <Link href="/dashboard/admin/users">
                      Manage Users <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
              </Button>
            }
          />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
           <StatCard
            title="Customers"
            value={stats.customers}
            icon={<Users className="h-4 w-4 text-muted-foreground" />}
            description="Number of customer accounts"
            loading={isLoading}
          />
           <StatCard
            title="Vendors"
            value={stats.vendors}
            icon={<Store className="h-4 w-4 text-muted-foreground" />}
            description="Number of vendor accounts"
            loading={isLoading}
          />
           <StatCard
            title="Riders"
            value={stats.riders}
            icon={<Bike className="h-4 w-4 text-muted-foreground" />}
            description="Number of rider accounts"
            loading={isLoading}
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
            <Card className="shadow-lg md:col-span-2">
                <CardHeader>
                    <CardTitle>Sales Overview</CardTitle>
                    <CardDescription>Platform revenue from the last 7 days.</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                    {isLoading ? (
                        <div className="h-80 w-full flex items-center justify-center">
                             <Skeleton className="h-full w-full" />
                        </div>
                    ) : (
                        <SalesOverviewChart orders={orders} />
                    )}
                </CardContent>
            </Card>

            <Card className="shadow-lg md:col-span-2">
              <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>The last 5 orders placed on the platform.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                          <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                          <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                          <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                        </TableRow>
                      ))
                    ) : orders.slice(0, 5).map(order => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.id.substring(0, 7)}...</TableCell>
                        <TableCell>{order.customerName}</TableCell>
                        <TableCell className="capitalize">{order.status.replace(/_/g, ' ')}</TableCell>
                        <TableCell className="text-right">₹{order.totalAmount.toFixed(2)}</TableCell>
                        <TableCell>{format(new Date(order.createdAt), "PPpp")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
              <CardFooter className="justify-end border-t p-6">
                    <Button asChild size="sm" variant="outline">
                        <Link href="/dashboard/admin/orders">
                            View All Orders
                        </Link>
                    </Button>
              </CardFooter>
            </Card>
        </div>
      </main>
  );
}
