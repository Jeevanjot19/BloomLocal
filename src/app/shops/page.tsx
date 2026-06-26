
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Star, Loader2, Store, PlusCircle, MinusCircle, Trash2, AlertTriangle, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import type { Shop, Product } from "@/services/shop-service";
import { getShops } from "@/services/shop-service";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useCart } from "@/hooks/use-cart";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

type SearchResult = (Shop & { resultType: 'shop', score?: number, distanceKm?: number }) | (Product & { resultType: 'product', shopName: string, shopId: string, shopImageUrl: string, score?: number });

const ITEMS_PER_PAGE = 20;

// Haversine formula to calculate distance between two lat/lon points
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

// Improved search scoring function
const getScore = (query: string, item: any) => {
  const queryTokens = query.toLowerCase().split(' ').filter(t => t);
  if (queryTokens.length === 0) return 0;
  
  let score = 0;
  const name = (item.name || '').toLowerCase();
  const description = (item.description || '').toLowerCase();
  const keywords = (item.keywords || '').toLowerCase();
  const address = (item.address || '').toLowerCase();
  const pincode = (item.pincode || '').toLowerCase();

  queryTokens.forEach(token => {
      // Higher score for matches in name/keywords
      if (name.includes(token)) score += 10;
      if (keywords.includes(token)) score += 10;
      if (item.resultType === 'shop' && pincode.includes(token)) score += 10;
      
      // Lower score for matches in description/address
      if (description.includes(token)) score += 2;
      if (address.includes(token)) score += 2;
  });

  return score;
}

// Fisher-Yates shuffle algorithm
function shuffleArray(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}


export default function ShopsPage() {
  const [isLocating, setIsLocating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [location, setLocation] = useState<{lat: number; lon: number} | null>(null);
  const [allShops, setAllShops] = useState<Shop[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [searchFilter, setSearchFilter] = useState<"all" | "shop" | "product">("all");
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<{ item: Product, shopId: string, shopName: string} | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { toast } = useToast();
  const { cart, addToCart, removeFromCart, clearCart, cartShopId, removeProductCompletely } = useCart();

  const showInitialContent = useCallback(() => {
    let content: SearchResult[] = [];
    const allProducts = allShops.flatMap(shop => shop.inventory.map(product => ({
        ...product,
        resultType: 'product' as const,
        shopName: shop.name,
        shopId: shop.id,
        shopImageUrl: shop.imageUrl
    })));
    const allShopResults = allShops.map(s => ({ ...s, resultType: 'shop' as const }));

    if (searchFilter === 'shop') {
        content = allShopResults;
    } else if (searchFilter === 'product') {
        content = allProducts;
    } else { // 'all'
        content = [...allShopResults, ...allProducts];
    }
    
    setSearchResults(shuffleArray(content));
    setCurrentPage(1);
}, [allShops, searchFilter]);


  useEffect(() => {
    async function fetchShops() {
      setIsLoading(true);
      const shopsFromDb = await getShops();
      const activeShops = shopsFromDb.filter(shop => shop.status === 'active');
      setAllShops(activeShops);
      setIsLoading(false);
    }
    fetchShops();
  }, []);

  const handleSearch = useCallback(() => {
    setIsLoading(true);
    setLocation(null);

    const query = debouncedSearchQuery.toLowerCase().trim();
    if (!query) {
      showInitialContent();
      setIsLoading(false);
      return;
    }

    let potentialResults: SearchResult[] = [];
    const allProducts = allShops.flatMap(shop => shop.inventory.map(product => ({
        ...product,
        resultType: 'product' as const,
        shopName: shop.name,
        shopId: shop.id,
        shopImageUrl: shop.imageUrl
    })));
    const allShopResults = allShops.map(s => ({ ...s, resultType: 'shop' as const }));

    if (searchFilter === 'shop') {
        potentialResults = allShopResults;
    } else if (searchFilter === 'product') {
        potentialResults = allProducts;
    } else { // 'all'
        potentialResults = [...allShopResults, ...allProducts];
    }

    const resultsWithScores = potentialResults
        .map(item => ({ ...item, score: getScore(query, item) }))
        .filter(item => item.score > 0);
    
    resultsWithScores.sort((a, b) => (b.score || 0) - (a.score || 0));
    
    setSearchResults(resultsWithScores);
    setCurrentPage(1);
    setIsLoading(false);
}, [debouncedSearchQuery, searchFilter, allShops, showInitialContent]);

  useEffect(() => {
    if (allShops.length > 0) { // Ensure shops are loaded before running search/initial content
        if (debouncedSearchQuery) {
            handleSearch();
        } else {
            showInitialContent();
        }
    }
  }, [debouncedSearchQuery, searchFilter, allShops, handleSearch, showInitialContent]);


  const handleUseLocation = () => {
    setIsLocating(true);
    setLocation(null);
    setSearchQuery("");
    setSearchFilter('shop'); 
    setIsLoading(true);

    if (!navigator.geolocation) {
      toast({
        variant: "destructive",
        title: "Geolocation Not Supported",
        description: "Your browser does not support geolocation.",
      });
      setIsLocating(false);
      setIsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const userLocation = { lat: latitude, lon: longitude };
        setLocation(userLocation);
        
        const shopsWithDistance = allShops
          .map(shop => ({
            ...shop,
            distance: null, // Keep distance property but it's not the primary sort key now
            distanceKm: getDistance(userLocation.lat, userLocation.lon, shop.lat, shop.lon),
            resultType: 'shop' as const,
          }));
        
        setSearchResults(shopsWithDistance);
        setCurrentPage(1);

        toast({
          title: "Location Found!",
          description: "Shops sorted by distance.",
        });
        setIsLocating(false);
        setIsLoading(false);
      },
      (error) => {
        toast({
          variant: "destructive",
          title: "Geolocation Error",
          description: error.message || "Could not get your location. Please ensure you have granted permission.",
        });
        setIsLocating(false);
        setIsLoading(false);
      }
    );
  };

  const handleCartAction = (product: Product, shopId: string, shopName: string) => {
    if (cartShopId && cartShopId !== shopId) {
       setPendingItem({item: product, shopId, shopName});
       setIsAlertOpen(true);
    } else {
      const isInCart = cart.some(ci => ci.id === product.id);
      if (isInCart) {
        removeProductCompletely(product.id);
        toast({
          variant: "destructive",
          title: "Removed from Cart",
          description: `${product.name} has been removed from your cart.`,
        });
      } else {
        addToCart(product, shopId);
        toast({
          title: "Added to Cart",
          description: `${product.name} has been added to your cart.`,
        });
      }
    }
  };

   const handleConfirmNewShop = () => {
    if (pendingItem) {
        clearCart();
        addToCart(pendingItem.item, pendingItem.shopId);
        toast({
          title: "New Cart Started",
          description: `Your old cart was cleared. You're now shopping at ${pendingItem.shopName}.`,
        });
        setPendingItem(null);
    }
    setIsAlertOpen(false);
  };
  
    const pageCount = Math.ceil(searchResults.length / ITEMS_PER_PAGE);
    const paginatedResults = useMemo(() => {
        return searchResults.slice(
            (currentPage - 1) * ITEMS_PER_PAGE,
            currentPage * ITEMS_PER_PAGE
        );
    }, [searchResults, currentPage]);


  const renderResults = () => {
    if (isLoading) {
      return Array.from({ length: 12 }).map((_, i) => (
        <Card key={i} className="overflow-hidden group shadow-md">
          <CardHeader className="p-0">
             <Skeleton className="w-full h-56" />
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
      ));
    }

    if (paginatedResults.length === 0) {
      return (
        <div className="col-span-full text-center py-24">
          <h3 className="text-2xl font-headline">No Results Found</h3>
          <p className="text-muted-foreground">Try a different search term or filter.</p>
        </div>
      );
    }

    if (location && searchFilter === 'shop') {
        const nearbyShops = searchResults.filter(item => item.resultType === 'shop' && item.distanceKm !== undefined && item.distanceKm <= 1.5).sort((a,b) => (a as any).distanceKm - (b as any).distanceKm);
        const otherShops = searchResults.filter(item => item.resultType === 'shop' && (item.distanceKm === undefined || item.distanceKm > 1.5)).sort((a,b) => (a as any).distanceKm - (b as any).distanceKm);

        return (
            <>
                {nearbyShops.length > 0 && (
                    <div className="col-span-full">
                        <h2 className="text-2xl font-headline font-bold mb-6">Nearby Shops (within 1.5 km)</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {nearbyShops.map(shop => <ShopCard key={shop.id} shop={shop as Shop & { distanceKm?: number }} />)}
                        </div>
                    </div>
                )}
                {otherShops.length > 0 && (
                    <div className="col-span-full">
                         {nearbyShops.length > 0 && <Separator className="my-12" />}
                        <h2 className="text-2xl font-headline font-bold mb-6">Other Shops</h2>
                         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {otherShops.map(shop => <ShopCard key={shop.id} shop={shop as Shop & { distanceKm?: number }} />)}
                        </div>
                    </div>
                )}
            </>
        )
    }
    
    // Default rendering for search or non-location based views
    return paginatedResults.map((item, index) => {
      const key = item.resultType === 'shop' ? item.id : `${item.id}-${item.shopId}-${index}`;
      return (
        <div key={key} className="animate-in fade-in duration-500">
          {item.resultType === 'shop' && <ShopCard shop={item} />}
          {item.resultType === 'product' && <ProductCard product={item} onCartAction={handleCartAction} cart={cart} />}
        </div>
      )
    });
  }

  return (
    <>
    <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive"/> Start a New Cart?</AlertDialogTitle>
            <AlertDialogDescription>
                Your current cart contains items from a different shop. You can only order from one shop at a time.
                <br /><br />
                Would you like to clear your current cart and start a new one at <strong>{pendingItem?.shopName}</strong>?
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingItem(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmNewShop}>Clear and Add</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    <div className="container px-6 md:px-8 py-16 md:py-24">
      <div className="space-y-4 text-center mb-16">
        <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">Find Flowers & Florists</h1>
        <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
          Search for the perfect bouquet or a local shop near you.
        </p>
        <div className="max-w-2xl mx-auto pt-6 space-y-6">
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by product, shop name, or pincode..." 
                        className="h-12 text-base pl-10" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>
             <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
                <RadioGroup value={searchFilter} onValueChange={(value: "all" | "shop" | "product") => setSearchFilter(value)} className="flex gap-6">
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="all" id="r-all" />
                        <Label htmlFor="r-all">All</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="shop" id="r-shop" />
                        <Label htmlFor="r-shop">By Shop</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="product" id="r-product" />
                        <Label htmlFor="r-product">By Product</Label>
                    </div>
                </RadioGroup>
                <div className="hidden sm:block h-6 w-px bg-border" />
                <Button variant="secondary" className="w-full sm:w-auto" onClick={handleUseLocation} disabled={isLocating}>
                    {isLocating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                    <MapPin className="mr-2 h-4 w-4" />
                    )}
                    Find Nearest Shop
                </Button>
            </div>
        </div>
        {location && (
          <div className="mt-4 text-sm text-muted-foreground animate-in fade-in">
           Showing shops sorted by distance from your location.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {renderResults()}
      </div>

       {pageCount > 1 && (
        <Pagination className="mt-16">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); setCurrentPage(p => Math.max(1, p - 1)); }} disabled={currentPage === 1}/>
            </PaginationItem>
            {Array.from({ length: pageCount }).map((_, i) => (
                <PaginationItem key={i}>
                    <PaginationLink href="#" onClick={(e) => { e.preventDefault(); setCurrentPage(i + 1);}} isActive={currentPage === i + 1}>
                        {i + 1}
                    </PaginationLink>
                </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext href="#" onClick={(e) => { e.preventDefault(); setCurrentPage(p => Math.min(pageCount, p + 1)); }} disabled={currentPage === pageCount}/>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
    </>
  );
}

const ShopCard = ({ shop }: { shop: Shop & { distanceKm?: number } }) => (
    <Card className="overflow-hidden group shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col h-full">
    <CardHeader className="p-0">
        {shop.imageUrl && (
        <div className="overflow-hidden aspect-video">
            <Image
            src={shop.imageUrl}
            alt={`Exterior of ${shop.name}`}
            width={600}
            height={400}
            className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
            />
        </div>
        )}
    </CardHeader>
    <CardContent className="p-6 space-y-2 flex-grow">
        <CardTitle className="text-xl font-headline">{shop.name}</CardTitle>
        <p className="text-sm text-muted-foreground truncate" title={shop.address}>{shop.address}</p>
    </CardContent>
    <CardContent className="p-6 pt-0">
        <div className="flex items-center justify-between text-muted-foreground text-sm">
        <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            <span>{shop.distanceKm !== undefined ? `${shop.distanceKm.toFixed(1)} km` : shop.pincode}</span>
        </div>
        <div className="flex items-center gap-1.5">
            <Star className="h-4 w-4 text-yellow-400 fill-current" />
            <span>{shop.rating}</span>
        </div>
        </div>
    </CardContent>
    <CardFooter className="p-6 pt-0 mt-auto">
        <Button asChild className="w-full" size="lg">
        <Link href={`/shops/${shop.id}`}>View Shop</Link>
        </Button>
    </CardFooter>
    </Card>
);

const ProductCard = ({ product, onCartAction, cart }: { product: Product & { shopName: string, shopId: string, shopImageUrl: string }, onCartAction: Function, cart: any[] }) => {
    const isInCart = cart.some(ci => ci.id === product.id);
    return (
        <Card className="overflow-hidden group shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col h-full">
            <Link href={`/shops/${product.shopId}?category=${product.category}&product=${product.id}`} className="block">
                <CardHeader className="p-0">
                    {product.imageUrl && (
                    <div className="overflow-hidden aspect-square">
                        <Image
                        src={product.imageUrl}
                        alt={product.name}
                        width={400}
                        height={400}
                        className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
                        />
                    </div>
                    )}
                </CardHeader>
                <CardContent className="p-6 space-y-2 flex-grow">
                    <CardTitle className="text-xl font-headline">{product.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">₹{product.price.toFixed(2)}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                        <Store className="h-4 w-4"/>
                        <span>{product.shopName}</span>
                    </div>
                </CardContent>
            </Link>
            <CardFooter className="p-6 pt-0 mt-auto">
              <Button className="w-full" variant={isInCart ? 'destructive' : 'default'} onClick={() => onCartAction(product, product.shopId, product.shopName)}>
                {isInCart ? 'Remove from Cart' : 'Add to Cart'}
              </Button>
            </CardFooter>
        </Card>
    );
};
