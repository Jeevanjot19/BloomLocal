
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Product } from "@/services/shop-service";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useState, useRef } from "react";

const formSchema = z.object({
  name: z.string().min(2, "Product name must be at least 2 characters."),
  price: z.coerce.number().min(0.01, "Price must be a positive number."),
  category: z.enum(["fresh flowers", "pre-made bouquets", "custom bouquets", "wrappers", "accessories"], {
    required_error: "Please select a category.",
  }),
  description: z.string().min(10, "Description must be at least 10 characters."),
  keywords: z.string().min(3, "Please provide at least one keyword."),
  imageUrl: z.string().optional(), // Will be populated from upload
});


export type ProductSaveData = Omit<Product, 'id'>;

interface ProductFormProps {
  onSave: (data: ProductSaveData, imageFile: File | null) => Promise<void>;
  product: Product | null;
}

export function ProductForm({ onSave, product }: ProductFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(product?.imageUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: product?.name || "",
      price: product?.price || 0,
      category: product?.category || "fresh flowers",
      description: product?.description || "",
      keywords: product?.keywords || "",
      imageUrl: product?.imageUrl || "",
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

  const handleSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    await onSave(values, imageFile);
    setIsSubmitting(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 py-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Red Rose" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="price"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Price (₹)</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" placeholder="e.g., 5.00" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a product category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="fresh flowers">Fresh Flowers</SelectItem>
                  <SelectItem value="pre-made bouquets">Pre-made Bouquets</SelectItem>
                  <SelectItem value="custom bouquets">Custom Bouquets</SelectItem>
                  <SelectItem value="wrappers">Wrappers</SelectItem>
                  <SelectItem value="accessories">Accessories</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormItem>
          <FormLabel>Product Image</FormLabel>
          <FormControl>
            <Input type="file" accept="image/*" onChange={handleImageChange} ref={fileInputRef}/>
          </FormControl>
          {imagePreview && <img src={imagePreview} alt="Image preview" className="mt-4 w-32 h-32 object-cover rounded-md" />}
           <FormDescription>
            {product ? 'Upload a new image to replace the current one.' : 'An image is required for a new product.'}
          </FormDescription>
          <FormMessage />
        </FormItem>
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="Describe the product..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="keywords"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Keywords</FormLabel>
              <FormControl>
                <Input placeholder="e.g., red, classic, romantic" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
           {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {product ? 'Save Changes' : 'Create Product'}
        </Button>
      </form>
    </Form>
  );
}
