
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import { PlusCircle, MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getShopsByVendorId, Product, Shop, updateProductInShop, deleteProductFromShop, addProductToShop } from "@/services/shop-service";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductForm, ProductSaveData } from "@/components/vendor/ProductForm";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Image from "next/image";
import { doc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";


export default function VendorProductsPage() {
  const { user } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const { toast } = useToast();

  const fetchShop = async () => {
    if (user) {
      const shops = await getShopsByVendorId(user.uid);
      if (shops && shops.length > 0) {
        setShop(shops[0]); // For now, manage the first shop
      }
    }
  };

  useEffect(() => {
    if(user) {
      setIsLoading(true);
      fetchShop().finally(() => setIsLoading(false));
    }
  }, [user]);

  const handleSaveProduct = async (productData: ProductSaveData, imageFile: File | null) => {
     if (!shop || !user) return;
     
     try {
        let imageUrl = editingProduct?.imageUrl || productData.imageUrl || ''; // Keep existing image if not changed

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


       if (editingProduct) {
         // Update existing product
         const updatedProduct: Product = { 
             ...editingProduct, 
             ...productData,
             imageUrl,
        };
         await updateProductInShop(shop.id, updatedProduct);
         toast({ title: "Product Updated", description: "The product has been successfully updated." });
       } else {
         // Create new product
         if (!imageUrl) {
            toast({ variant: "destructive", title: "Image Required", description: "You must provide an image for a new product." });
            return;
         }
         const newProductId = doc(collection(db, 'shops', shop.id, 'inventory')).id;
         const newProduct: Product = {
           ...productData,
           id: newProductId,
           imageUrl,
         };
         await addProductToShop(shop.id, newProduct);
         toast({ title: "Product Added", description: "The new product has been added to your inventory." });
       }
       await fetchShop(); // Refresh data
       setIsFormOpen(false);
       setEditingProduct(null);
     } catch (error: any) {
        console.error(error);
        toast({ variant: "destructive", title: "Save Failed", description: error.message || "Could not save the product. Please try again." });
     }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!shop) return;
    try {
        await deleteProductFromShop(shop.id, productId);
        toast({ title: "Product Deleted", description: "The product has been removed from your inventory." });
        await fetchShop();
    } catch (error) {
        toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the product. Please try again." });
    }
  };


  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  }

  const openNewDialog = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <main className="container flex flex-1 flex-col gap-6 p-4 sm:p-6 md:gap-8 md:p-8">
        <Card className="shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Products</CardTitle>
              <CardDescription>
                Manage your shop's inventory here.
              </CardDescription>
            </div>
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogTrigger asChild>
                    <Button size="sm" className="gap-1" onClick={openNewDialog} disabled={!shop || isLoading}>
                        <PlusCircle className="h-3.5 w-3.5" />
                        Add Product
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
                      <DialogDescription>
                          {editingProduct ? 'Update the details for this product.' : 'Fill in the details for your new product.'}
                      </DialogDescription>
                    </DialogHeader>
                    <ProductForm onSave={handleSaveProduct} product={editingProduct} />
                </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="hidden w-[100px] sm:table-cell">
                    Image
                  </TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="hidden md:table-cell">Price</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <TableRow key={i}>
                            <TableCell className="hidden sm:table-cell"><Skeleton className="h-16 w-16 rounded-md" /></TableCell>
                            <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                            <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                            <TableCell className="hidden md:table-cell"><Skeleton className="h-6 w-16" /></TableCell>
                            <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                        </TableRow>
                    ))
                ) : shop && shop.inventory.length > 0 ? (
                    shop.inventory.map((product) => {
                        return (
                          <TableRow key={product.id}>
                            <TableCell className="hidden sm:table-cell">
                              {product.imageUrl && (
                                <Image
                                  alt={product.name}
                                  className="aspect-square rounded-md object-cover"
                                  height="64"
                                  src={product.imageUrl}
                                  width="64"
                                />
                              )}
                            </TableCell>
                            <TableCell className="font-medium">{product.name}</TableCell>
                            <TableCell>{product.category}</TableCell>
                            <TableCell className="hidden md:table-cell">₹{product.price.toFixed(2)}</TableCell>
                            <TableCell>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                            <MoreHorizontal className="h-4 w-4" />
                                            <span className="sr-only">Toggle menu</span>
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onSelect={() => openEditDialog(product)}>
                                            <Edit className="mr-2 h-4 w-4"/> Edit
                                        </DropdownMenuItem>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                                                    <Trash2 className="mr-2 h-4 w-4"/> Delete
                                                </DropdownMenuItem>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone. This will permanently delete the product from your inventory.
                                                </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteProduct(product.id)}>Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        )
                    })
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center h-48">
                          <h3 className="font-semibold">{shop ? 'No products yet' : 'Create a shop to add products'}</h3>
                          <p className="text-muted-foreground">{shop ? 'Add your first product to get started.' : 'You can create a shop from your main vendor dashboard.'}</p>
                        </TableCell>
                    </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
