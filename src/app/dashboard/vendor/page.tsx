
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building, Edit, Package, PlusCircle, ArrowRight, ShoppingCart, DollarSign, AlertCircle, Clock, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Shop, getShopsByVendorId, addShop } from "@/services/shop-service";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ShopForm, ShopFormValues } from "@/components/vendor/ShopForm";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { doc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import { getOrdersByVendorId, Order } from "@/services/order-service";
import { SalesOverviewChart } from "@/components/vendor/SalesOverviewChart";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { getDisputesByVendorId } from "@/services/dispute-service";
import type { Dispute } from "@/services/dispute-service";

export default function VendorDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [shops, setShops] = useState<Shop[]>([]);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchVendorData = async () => {
        if (user) {
            setIsLoading(true);
            try {
                const [shopsData, ordersData, disputesData] = await Promise.all([
                    getShopsByVendorId(user.uid),
                    getOrdersByVendorId(user.uid),
                    getDisputesByVendorId(user.uid)
                ]);

                setShops(shopsData);
                setOrders(ordersData);
                setDisputes(disputesData);

            } catch (error) {
                 console.error("Error fetching vendor data:", error);
                 toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Could not load dashboard data."
                })
            } finally {
                setIsLoading(false);
            }
        }
    }

    if (!authLoading && user) {
      fetchVendorData();
    } else if (!authLoading && !user) {
        setIsLoading(false);
    }
  }, [user, authLoading, toast]);

  const handleShopSave = async (data: ShopFormValues, imageFile: File | null) => {
    if (user) {
      try {
        let imageUrl = editingShop?.imageUrl || '';

        if (imageFile) {
            const formData = new FormData();
            formData.append('file', imageFile);
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });
            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message || 'Image upload failed');
            }
            imageUrl = result.url;
        }
        
        if (!imageUrl) {
            toast({ variant: "destructive", title: "Image Required", description: "You must provide an image for your shop." });
            return;
        }

        const isNewShop = !editingShop;
        const shopId = editingShop?.id || doc(collection(db, 'shops')).id;
        
        const newShopData: Shop = {
          ...(editingShop || {}),
          ...data,
          id: shopId,
          vendorId: user.uid,
          imageUrl: imageUrl,
          status: isNewShop ? 'pending' : (editingShop?.status || 'pending'),
          rating: editingShop?.rating || 0,
          reviewCount: editingShop?.reviewCount || 0,
          distance: editingShop?.distance || null,
          inventory: editingShop?.inventory || [],
          lat: editingShop?.lat || 0,
          lon: editingShop?.lon || 0,
        } as Shop;

        await addShop(newShopData);
        
        if(isNewShop) {
            setShops(prev => [...prev, newShopData]);
        } else {
            setShops(prev => prev.map(s => s.id === newShopData.id ? newShopData : s));
        }

        setIsSheetOpen(false);
        setEditingShop(null);
        toast({
          title: `Shop ${isNewShop ? 'Created' : 'Updated'}!`,
          description: isNewShop 
            ? "Your shop is pending approval from an admin."
            : "Your shop details have been updated successfully.",
        });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Save Failed",
          description: error.message || "Could not save your shop details. Please try again.",
        });
      }
    }
  };
  
  const handleOpenNewShopSheet = () => {
    setEditingShop(null);
    setIsSheetOpen(true);
  }
  
  const handleOpenEditShopSheet = (shop: Shop) => {
    setEditingShop(shop);
    setIsSheetOpen(true);
  }


  const newOrdersCount = orders.filter(o => o.status === 'pending').length;
  const totalRevenue = orders.filter(o => o.status === 'delivered').reduce((acc, order) => acc + order.totalAmount, 0);
  const openDisputesCount = disputes.filter(d => d.status === 'open').length;
  const totalInventory = shops.reduce((acc, shop) => acc + (shop.inventory?.length || 0), 0);
  const hasPendingShop = shops.some(s => s.status === 'pending');
  const hasDisabledShop = shops.some(s => s.status === 'disabled');

  const renderShopProfileCards = () => {
    if (isLoading) {
      return (
        <div className="space-y-6 md:col-span-2">
            <Card className="shadow-lg">
                <CardHeader>
                    <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent className="space-y-4">
                     <Skeleton className="h-24 w-full" />
                </CardContent>
            </Card>
        </div>
      );
    }
    
    if (shops.length === 0) {
      return (
         <Card className="shadow-lg md:col-span-2">
            <CardHeader>
                <CardTitle className="text-base font-medium">My Shops</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">You haven't created any shops yet.</p>
                <Button onClick={handleOpenNewShopSheet} className="mt-4">
                    <PlusCircle className="mr-2 h-4 w-4" /> Create First Shop
                </Button>
            </CardContent>
        </Card>
      )
    }

    return (
        <div className="space-y-6 md:col-span-2">
            {shops.map(shop => (
                 <Card key={shop.id} className="shadow-lg">
                    <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle>{shop.name}</CardTitle>
                        <CardDescription className="capitalize">Status: {shop.status}</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleOpenEditShopSheet(shop)}>
                        <Edit className="mr-2 h-3 w-3" /> Edit
                    </Button>
                    </CardHeader>
                    <CardContent>
                       <p className="text-sm text-muted-foreground truncate">{shop.description}</p>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
       <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
        <header>
           <h1 className="text-3xl font-bold font-headline">My Dashboard</h1>
           <div className="ml-auto flex items-center gap-2">
                <Button onClick={handleOpenNewShopSheet}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add New Shop
                </Button>
           </div>
        </header>
            {hasPendingShop && (
                <Alert variant="default" className="bg-yellow-100/80 border-yellow-300 text-yellow-800 [&>svg]:text-yellow-600">
                    <Clock className="h-4 w-4" />
                    <AlertTitle className="font-semibold">Shop Pending Approval</AlertTitle>
                    <AlertDescription>
                        One or more of your shops are currently being reviewed. They will not be visible to customers until approved.
                    </AlertDescription>
                </Alert>
            )}
            {hasDisabledShop && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Shop Disabled</AlertTitle>
                    <AlertDescription>
                       One or more of your shops are disabled and not visible to customers. Please contact support if you believe this is an error.
                    </AlertDescription>
                </Alert>
            )}
            <div className="grid gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
                <Card className="shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-base font-medium">
                      New Orders
                      </CardTitle>
                      <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      {isLoading ? <Skeleton className="h-6 w-12" /> : <div className="text-2xl font-bold">{newOrdersCount}</div>}
                      <Button asChild variant="link" className="p-0 h-auto text-sm" disabled={shops.length === 0}>
                          <Link href="/dashboard/vendor/orders">
                              Manage Orders <ArrowRight className="ml-1 h-3 w-3" />
                          </Link>
                      </Button>
                  </CardContent>
                </Card>
                 <Card className="shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base font-medium">
                      Total Revenue
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                     {isLoading ? (
                      <Skeleton className="h-8 w-24" />
                    ) : (
                      <div className="text-2xl font-bold">₹{totalRevenue.toFixed(2)}</div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Based on delivered orders
                    </p>
                  </CardContent>
                </Card>
                <Card className="shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base font-medium">
                    Inventory Items
                    </CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    {isLoading ? <Skeleton className="h-6 w-12" /> : <div className="text-2xl font-bold">{totalInventory}</div>}
                    <Button asChild variant="link" className="p-0 h-auto text-sm" disabled={shops.length === 0}>
                        <Link href="/dashboard/vendor/products">
                            Manage Inventory <ArrowRight className="ml-1 h-3 w-3" />
                        </Link>
                    </Button>
                </CardContent>
                </Card>
                 <Card className="shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-base font-medium">
                      Open Disputes
                      </CardTitle>
                      <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      {isLoading ? <Skeleton className="h-6 w-12" /> : <div className="text-2xl font-bold">{openDisputesCount}</div>}
                      <Button asChild variant="link" className="p-0 h-auto text-sm" disabled={shops.length === 0}>
                          <Link href="/dashboard/vendor/disputes">
                              Manage Disputes <ArrowRight className="ml-1 h-3 w-3" />
                          </Link>
                      </Button>
                  </CardContent>
                </Card>
            </div>
             <div className="grid gap-6 md:grid-cols-2">
                
                <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                    <SheetContent className="overflow-y-auto sm:max-w-lg">
                    <SheetHeader className="mb-6">
                        <SheetTitle>{editingShop ? "Edit Your Shop" : "Create a New Shop"}</SheetTitle>
                        <SheetDescription>
                        {editingShop ? "Update your shop details below." : "Fill in your shop details to get started."}
                        </SheetDescription>
                    </SheetHeader>
                    <ShopForm
                        onSave={handleShopSave}
                        shop={editingShop}
                    />
                    </SheetContent>
                </Sheet>

                {renderShopProfileCards()}

                <Card className="shadow-lg md:col-span-2">
                    <CardHeader>
                        <CardTitle>Sales Overview</CardTitle>
                        <CardDescription>Your sales from the last 7 days across all shops.</CardDescription>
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
             </div>
        </main>
    </div>
  );
}

    