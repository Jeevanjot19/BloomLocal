
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Home, Package, ShoppingCart, Flower2, ShieldAlert, BarChart } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
    { href: "/dashboard/vendor", label: "Dashboard", icon: Home },
    { href: "/dashboard/vendor/orders", label: "Orders", icon: ShoppingCart },
    { href: "/dashboard/vendor/products", label: "Products", icon: Package },
    { href: "/dashboard/vendor/analytics", label: "Analytics", icon: BarChart },
    { href: "/dashboard/vendor/disputes", label: "Disputes", icon: ShieldAlert },
];

export function VendorSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
      <TooltipProvider>
        <nav className="flex flex-col items-center gap-4 px-2 sm:py-5">
           <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href="/"
                className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
              >
                <Flower2 className="h-5 w-5 transition-all group-hover:scale-110" />
                <span className="sr-only">BloomLocal</span>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">BloomLocal Home</TooltipContent>
          </Tooltip>

            {navItems.map((item) => (
            <Tooltip key={item.href}>
                <TooltipTrigger asChild>
                <Link
                    href={item.href}
                    className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:h-8 md:w-8",
                        pathname === item.href && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                    )}
                >
                    <item.icon className="h-5 w-5" />
                    <span className="sr-only">{item.label}</span>
                </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          ))}
        </nav>
      </TooltipProvider>
    </aside>
  );
}
