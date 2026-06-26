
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
import { Skeleton } from "@/components/ui/skeleton";
import { getShops, Shop, updateShopStatus } from "@/services/shop-service";
import Image from "next/image";
import { MapPin, Star, MoreHorizontal, Edit, CheckCircle, XCircle, Clock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const getStatusAppearance = (status?: Shop['status']) => {
  switch (status) {
    case 'active':
      return { variant: "default", className: "bg-green-600 hover:bg-green-700", text: "Active" };
    case 'pending':
      return { variant: "secondary", className: "bg-yellow-500 hover:bg-yellow-600 text-white", text: "Pending" };
    case 'disabled':
      return { variant: "destructive", text: "Disabled" };
    default:
      return { variant: "secondary", className: "bg-yellow-500 hover:bg-yellow-600 text-white", text: "Pending" };
  }
};


export default function AdminAllShopsPage() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user, userProfile } = useAuth();

  const fetchShops = async () => {
    setIsLoading(true);
    const allShops = await getShops();
    setShops(allShops.sort((a,b) => a.name.localeCompare(b.name)));
    setIsLoading(false);
  };
  
  useEffect(() => {
    fetchShops();
  }, []);
  
  const handleStatusChange = async (shopId: string, status: Shop['status']) => {
    if (!user || !userProfile) {
        toast({ variant: "destructive", title: "Authentication Error", description: "Could not verify admin user."});
        return;
    }
    
    try {
      const adminName = `${userProfile.firstName} ${userProfile.lastName}`;
      await updateShopStatus(shopId, status, user.uid, adminName);
      toast({
        title: "Shop Status Updated",
        description: `The shop has been set to ${status}.`,
      });
      // Refresh the list to show the new status
      fetchShops();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not update the shop's status.",
      });
    }
  };


  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Shop Management</h1>
        <p className="text-muted-foreground">Oversee all vendor shops on the platform.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="overflow-hidden shadow-md">
                <CardHeader className="p-0">
                  <Skeleton className="w-full h-48" />
                </CardHeader>
                <CardContent className="p-6 space-y-2">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
                <CardFooter className="p-6 pt-0">
                  <Skeleton className="h-10 w-full" />
                </CardFooter>
              </Card>
            ))
          : shops.map((shop) => {
              const status = getStatusAppearance(shop.status);
              return (
              <Card key={shop.id} className="overflow-hidden group shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col h-full">
                <CardHeader className="p-0 relative">
                  <div className="overflow-hidden aspect-video">
                    <Image
                      src={shop.imageUrl}
                      alt={`Exterior of ${shop.name}`}
                      width={600}
                      height={400}
                      className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <Badge variant={status.variant} className={cn("absolute top-2 right-2 capitalize", status.className)}>
                    {status.text}
                  </Badge>
                </CardHeader>
                <CardContent className="p-6 space-y-2 flex-grow">
                  <CardTitle className="text-xl font-headline">{shop.name}</CardTitle>
                  <p className="text-sm text-muted-foreground truncate" title={shop.address}>
                    {shop.address}, {shop.pincode}
                  </p>
                </CardContent>
                <CardContent className="p-6 pt-0">
                  <div className="flex items-center justify-between text-muted-foreground text-sm">
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span>{shop.rating.toFixed(1)} ({shop.reviewCount})</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="p-6 pt-0 mt-auto flex justify-between items-center">
                  <Button asChild variant="outline">
                    <Link href={`/shops/${shop.id}`}>View Shop</Link>
                  </Button>
                   <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Manage Status</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => handleStatusChange(shop.id, 'active')} disabled={shop.status === 'active'}>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Approve (Active)
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => handleStatusChange(shop.id, 'pending')} disabled={shop.status === 'pending'}>
                        <Clock className="mr-2 h-4 w-4" />
                        Set to Pending
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => handleStatusChange(shop.id, 'disabled')} disabled={shop.status === 'disabled'} className="text-destructive focus:text-destructive">
                        <XCircle className="mr-2 h-4 w-4" />
                        Disable
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardFooter>
              </Card>
              )
            })}
      </div>
    </main>
  );
}
