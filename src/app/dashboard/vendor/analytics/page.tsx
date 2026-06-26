
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getOrdersByVendorId, Order } from "@/services/order-service";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, ShoppingCart, Users, BarChart, PieChart, Star } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Pie,
  Cell,
  Sector,
} from "recharts";
import { subDays, format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { BestSellersChart } from "@/components/vendor/BestSellersChart";

const thirtyDaySalesChartConfig = {
  revenue: {
    label: "Revenue",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

const orderStatusChartConfig = {
  delivered: { label: "Delivered", color: "hsl(var(--chart-2))" },
  cancelled: { label: "Cancelled", color: "hsl(var(--chart-5))" },
  pending: { label: "Pending", color: "hsl(var(--chart-3))" },
  in_progress: { label: "In Progress", color: "hsl(var(--chart-1))" },
} satisfies ChartConfig;

export default function VendorAnalyticsPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    async function fetchOrders() {
      if (user) {
        setIsLoading(true);
        try {
          const ordersData = await getOrdersByVendorId(user.uid);
          setOrders(ordersData);
        } catch (error) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Could not fetch analytics data.",
          });
        } finally {
          setIsLoading(false);
        }
      }
    }
    if (!authLoading) fetchOrders();
  }, [user, authLoading, toast]);

  // --- Calculate Metrics ---
  const deliveredOrders = orders.filter(o => o.status === 'delivered');
  const totalRevenue = deliveredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.length;
  const avgOrderValue = deliveredOrders.length > 0 ? totalRevenue / deliveredOrders.length : 0;
  const totalCustomers = new Set(orders.map(o => o.userId)).size;

  // --- Prepare Chart Data ---
  const thirtyDaySalesData = Array.from({ length: 30 }).map((_, i) => {
    const date = subDays(new Date(), i);
    const dateString = format(date, "MMM d");
    const dailyRevenue = orders
      .filter(o => o.status === 'delivered' && format(new Date(o.createdAt), "MMM d") === dateString)
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return { date: dateString, revenue: dailyRevenue };
  }).reverse();

  const orderStatusData = Object.entries(orders.reduce((acc, order) => {
      let statusKey: keyof typeof orderStatusChartConfig = 'in_progress';
      if (order.status === 'delivered' || order.status === 'cancelled' || order.status === 'pending') {
          statusKey = order.status;
      } else if (['accepted', 'preparing', 'ready', 'out_for_delivery'].includes(order.status)) {
          statusKey = 'in_progress';
      }
      acc[statusKey] = (acc[statusKey] || 0) + 1;
      return acc;
  }, {} as Record<keyof typeof orderStatusChartConfig, number>))
  .map(([name, value]) => ({ name, value, fill: `var(--color-${name})`}));

  const StatCard = ({ title, value, icon, description, loading }: { title: string, value: string | number, icon: React.ReactNode, description: string, loading: boolean }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{value}</div>}
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );

  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Analytics Dashboard</h1>
        <p className="text-muted-foreground">Your business performance at a glance.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Revenue" value={`₹${totalRevenue.toFixed(2)}`} icon={<DollarSign className="h-4 w-4 text-muted-foreground" />} description="From all delivered orders" loading={isLoading} />
        <StatCard title="Total Orders" value={totalOrders} icon={<ShoppingCart className="h-4 w-4 text-muted-foreground" />} description="Across all statuses" loading={isLoading} />
        <StatCard title="Average Order Value" value={`₹${avgOrderValue.toFixed(2)}`} icon={<BarChart className="h-4 w-4 text-muted-foreground" />} description="For delivered orders" loading={isLoading} />
        <StatCard title="Unique Customers" value={totalCustomers} icon={<Users className="h-4 w-4 text-muted-foreground" />} description="Number of unique customers" loading={isLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Sales Trend (Last 30 Days)</CardTitle>
            <CardDescription>Revenue from delivered orders.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-80 w-full" /> : (
              <ChartContainer config={thirtyDaySalesChartConfig} className="min-h-[200px] w-full h-80">
                <LineChart data={thirtyDaySalesData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(value) => `₹${value}`} tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                  <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} dot={false} />
                </LineChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Best Sellers</CardTitle>
            <CardDescription>Top 5 products by units sold.</CardDescription>
          </CardHeader>
          <CardContent>
             {isLoading ? <Skeleton className="h-80 w-full" /> : <BestSellersChart orders={orders} />}
          </CardContent>
        </Card>

         <Card className="shadow-lg lg:col-span-2">
            <CardHeader>
                <CardTitle>Order Status Breakdown</CardTitle>
                <CardDescription>A summary of all your orders by their current status.</CardDescription>
            </CardHeader>
            <CardContent>
                 {isLoading ? <Skeleton className="h-80 w-full" /> : (
                    <ChartContainer config={orderStatusChartConfig} className="min-h-[200px] w-full h-80">
                         <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                <Pie data={orderStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                                    const RADIAN = Math.PI / 180;
                                    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                    const x = cx + radius * Math.cos(-midAngle * RADIAN);
                                    const y = cy + radius * Math.sin(-midAngle * RADIAN);
                                    return (
                                        <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
                                            {`${(percent * 100).toFixed(0)}%`}
                                        </text>
                                    );
                                }}>
                                    {orderStatusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartContainer>
                 )}
            </CardContent>
         </Card>
      </div>
    </main>
  );
}
