
"use client"

import { Order } from "@/services/order-service";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface BestSellersChartProps {
  orders: Order[];
}

const chartConfig = {
  unitsSold: {
    label: "Units Sold",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

export function BestSellersChart({ orders }: BestSellersChartProps) {
  const productSales = new Map<string, { name: string; unitsSold: number }>();

  orders.forEach((order) => {
    if (order.status === "delivered") {
      order.items.forEach((item) => {
        // Exclude custom bouquets from best-seller tracking for simplicity
        if (item.type === 'custom_bouquet') return;

        const existing = productSales.get(item.id);
        if (existing) {
          productSales.set(item.id, {
            ...existing,
            unitsSold: existing.unitsSold + item.quantity,
          });
        } else {
          productSales.set(item.id, {
            name: item.name,
            unitsSold: item.quantity,
          });
        }
      });
    }
  });

  const bestSellers = Array.from(productSales.values())
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 5) // Top 5
    .reverse(); // Reverse for horizontal bar chart display

  if (bestSellers.length === 0) {
    return <div className="flex h-80 w-full items-center justify-center text-muted-foreground">No sales data available for best sellers.</div>
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bestSellers} layout="vertical" margin={{ left: 20, right: 30 }}>
            <XAxis type="number" hide />
            <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
                width={100}
                tickFormatter={(value) => value.length > 15 ? `${value.substring(0, 15)}...` : value}
            />
            <Tooltip
                cursor={{ fill: "hsl(var(--muted))" }}
                content={<ChartTooltipContent indicator="dot" />}
            />
            <Bar dataKey="unitsSold" fill="var(--color-unitsSold)" radius={4} />
            </BarChart>
        </ResponsiveContainer>
    </ChartContainer>
  );
}
