
"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { Shop } from "@/services/shop-service";
import { Loader2 } from "lucide-react";
import { useState, useRef } from "react";
import { Textarea } from "../ui/textarea";
import dynamic from "next/dynamic";
import { Skeleton } from "../ui/skeleton";

const MapInput = dynamic(() => import('../common/MapInput').then(mod => mod.MapInput), { 
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full" />
});

const formSchema = z.object({
  name: z.string().min(2, "Shop name must be at least 2 characters."),
  description: z.string().min(10, "Description must be at least 10 characters long."),
  address: z.string().min(10, "Please select an address on the map."),
  pincode: z.string().regex(/^\d{5,6}$/, "A valid pincode is required from the map selection."),
  lat: z.number().refine(val => val !== 0, { message: "Please select a location on the map." }),
  lon: z.number().refine(val => val !== 0, { message: "Please select a location on the map." }),
  imageUrl: z.string().optional(),
});

export type ShopFormValues = z.infer<typeof formSchema>;

interface ShopFormProps {
  onSave: (data: ShopFormValues, imageFile: File | null) => Promise<void>;
  shop: Shop | null;
}

export function ShopForm({ onSave, shop }: ShopFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(shop?.imageUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ShopFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: shop?.name || "",
      description: shop?.description || "",
      address: shop?.address || "",
      pincode: shop?.pincode || "",
      lat: shop?.lat || 0,
      lon: shop?.lon || 0,
      imageUrl: shop?.imageUrl || "",
    },
  });

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (values: ShopFormValues) => {
    if (values.lat === 0 || values.lon === 0) {
        form.setError("address", { type: "manual", message: "Please select a valid location on the map."});
        return;
    }
    setIsSubmitting(true);
    await onSave(values, imageFile);
    setIsSubmitting(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8 py-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Shop Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Petal & Stem" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Shop Description</FormLabel>
              <FormControl>
                <Textarea placeholder="Tell customers about your shop..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Controller
            control={form.control}
            name="address"
            render={({ field }) => (
                 <FormItem>
                    <FormLabel>Shop Location</FormLabel>
                    <FormControl>
                        <MapInput
                            onLocationChange={({ lat, lon, address, pincode }) => {
                                form.setValue("lat", lat, { shouldValidate: true });
                                form.setValue("lon", lon, { shouldValidate: true });
                                form.setValue("address", address, { shouldValidate: true });
                                form.setValue("pincode", pincode, { shouldValidate: true });
                            }}
                            initialPosition={shop && shop.lat && shop.lon ? { lat: shop.lat, lon: shop.lon } : null}
                        />
                    </FormControl>
                     <FormMessage />
                </FormItem>
            )}
        />


        <FormItem>
          <FormLabel>Shop Image</FormLabel>
          <FormControl>
            <Input type="file" accept="image/*" onChange={handleImageChange} ref={fileInputRef}/>
          </FormControl>
          {imagePreview && <img src={imagePreview} alt="Shop image preview" className="mt-4 w-full aspect-video object-cover rounded-md" />}
           <FormDescription>
            {shop?.imageUrl ? 'Upload a new image to replace the current one.' : 'An image is required for a new shop.'}
          </FormDescription>
          <FormMessage />
        </FormItem>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
           {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
        </Button>
      </form>
    </Form>
  );
}
