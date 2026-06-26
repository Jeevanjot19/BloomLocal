
"use client"

import { Order } from "@/services/order-service";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { subDays, format } from 'date-fns';

interface SalesOverviewChartProps {
  orders: Order[];
}

const chartConfig = {
  revenue: {
    label: "Revenue (₹)",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig

export function SalesOverviewChart({ orders }: SalesOverviewChartProps) {

  // Process data to get sales for the last 7 days
  const salesData = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), i);
    const dateString = format(date, "MMM d");
    
    const dailyRevenue = orders
      .filter(order => order.status === 'delivered')
      .filter(order => {
        const orderDate = new Date(order.createdAt as number);
        return format(orderDate, "MMM d") === dateString;
      })
      .reduce((total, order) => total + order.totalAmount, 0);

    return {
      date: dateString,
      revenue: dailyRevenue,
    };
  }).reverse(); // reverse to show oldest day first

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-80">
      <BarChart accessibilityLayer data={salesData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
        <XAxis
          dataKey="date"
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `₹${value}`}
        />
        <Tooltip
            cursor={false}
            content={<ChartTooltipContent
                labelClassName="font-bold"
                indicator="dot"
            />}
        />
        <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
