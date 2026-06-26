
"use client";

import { useState } from 'react';
import { Product } from '@/services/shop-service';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useCart } from '@/hooks/use-cart';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { PlusCircle, Trash2, Wand2, Flower, Ribbon, Gift } from 'lucide-react';

interface BouquetBuilderProps {
  items: Product[];
  shopId: string;
}

type SelectedItem = Product & { tempId: number };

export function BouquetBuilder({ items, shopId }: BouquetBuilderProps) {
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [bouquetName, setBouquetName] = useState('');
  const { addCustomBouquetToCart, cartShopId } = useCart();
  const { toast } = useToast();

  const flowers = items.filter(item => item.category === 'fresh flowers');
  const wrappers = items.filter(item => item.category === 'wrappers');
  const accessories = items.filter(item => item.category === 'accessories');

  const addItemToBouquet = (item: Product) => {
    setSelectedItems(prev => [...prev, { ...item, tempId: Date.now() + Math.random() }]);
  };

  const removeItemFromBouquet = (tempId: number) => {
    setSelectedItems(prev => prev.filter(item => item.tempId !== tempId));
  };
  
  const total = selectedItems.reduce((acc, item) => acc + item.price, 0);

  const handleAddBouquetToCart = () => {
    if (selectedItems.length === 0) {
      toast({ variant: 'destructive', title: 'Empty Bouquet', description: 'Please add at least one item to your bouquet.' });
      return;
    }
     if (cartShopId && cartShopId !== shopId) {
      toast({ variant: 'destructive', title: 'Different Shop', description: 'You can only add items from one shop at a time. Please clear your cart first.' });
      return;
    }

    addCustomBouquetToCart({
      bouquetName: bouquetName || 'My Custom Bouquet',
      items: selectedItems,
      quantity: 1, // Custom bouquets are unique
      // other required fields that are not relevant here
      name: bouquetName || 'My Custom Bouquet',
      category: 'custom bouquets',
      description: 'A custom bouquet created by you.',
      keywords: 'custom, bespoke',
      imageUrl: selectedItems.find(i => i.category === 'fresh flowers')?.imageUrl || '/placeholder.jpg'
    }, shopId);

    toast({ title: 'Bouquet Added!', description: 'Your custom bouquet has been added to your cart.' });
    setSelectedItems([]);
    setBouquetName('');
  };

  const ItemCard = ({ item, onAdd }: { item: Product; onAdd: (item: Product) => void }) => (
    <div className="flex items-center gap-4 rounded-lg p-3 transition-colors hover:bg-muted/50">
      {item.imageUrl && <Image src={item.imageUrl} alt={item.name} width={56} height={56} className="rounded-md aspect-square object-cover" />}
      <div className="flex-1">
        <h4 className="font-medium leading-tight">{item.name}</h4>
        <p className="text-sm text-muted-foreground">₹{item.price.toFixed(2)}</p>
      </div>
      <Button size="sm" variant="outline" className="h-8 w-8 p-0" onClick={() => onAdd(item)}>
        <PlusCircle className="h-4 w-4" />
      </Button>
    </div>
  );

  const renderSection = (title: string, icon: React.ReactNode, items: Product[]) => (
     <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-lg font-headline">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length > 0 ? items.map(item => <ItemCard key={item.id} item={item} onAdd={addItemToBouquet} />) : <p className="text-muted-foreground text-sm text-center py-4 px-6">No {title.toLowerCase()} available for this shop.</p>}
      </CardContent>
    </Card>
  )

  return (
    <div className="grid lg:grid-cols-12 gap-12">
      {/* Left: Item Selection */}
      <div className="lg:col-span-7 space-y-8">
        {renderSection("Flowers", <Flower className="h-5 w-5 text-primary" />, flowers)}
        {renderSection("Wrappers", <Ribbon className="h-5 w-5 text-primary" />, wrappers)}
        {renderSection("Accessories", <Gift className="h-5 w-5 text-primary" />, accessories)}
      </div>

      {/* Right: Bouquet Summary */}
      <div className="lg:col-span-5">
        <div className="sticky top-24">
            <Card className="shadow-xl">
            <CardHeader>
                <CardTitle className="flex items-center gap-3 font-headline">
                    <Wand2 className="h-6 w-6 text-primary"/> Your Creation
                </CardTitle>
                <CardDescription>Mix and match to create your perfect bouquet.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <Input 
                placeholder="Give your bouquet a name (optional)"
                value={bouquetName}
                onChange={(e) => setBouquetName(e.target.value)}
                />
                <Separator />
                <ScrollArea className="h-64">
                <div className="space-y-4 pr-4">
                    {selectedItems.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                        <p>Start by adding items to your bouquet.</p>
                    </div>
                    ) : (
                    selectedItems.map((item) => (
                        <div key={item.tempId} className="flex items-center justify-between animate-in fade-in duration-300">
                        <div className="flex items-center gap-3">
                            {item.imageUrl && <Image src={item.imageUrl} alt={item.name} width={40} height={40} className="rounded-md aspect-square object-cover" />}
                            <div>
                                <p className="font-medium text-sm">{item.name}</p>
                                <p className="text-xs text-muted-foreground">₹{item.price.toFixed(2)}</p>
                            </div>
                        </div>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => removeItemFromBouquet(item.tempId)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                        </div>
                    ))
                    )}
                </div>
                </ScrollArea>
                <Separator />
                <div className="flex justify-between font-bold text-xl">
                    <span>Total</span>
                    <span>₹{total.toFixed(2)}</span>
                </div>
                <Button size="lg" className="w-full" onClick={handleAddBouquetToCart} disabled={selectedItems.length === 0}>
                    Add Bouquet to Cart
                </Button>
            </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
