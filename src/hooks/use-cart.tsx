
"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { Product } from "@/services/shop-service";

export type CartItem = Product & {
  quantity: number;
  type?: 'flower' | 'wrapping' | 'extra' | 'custom_bouquet';
  // for custom bouquets
  items?: Product[], 
  bouquetName?: string;
};

interface CartContextType {
  cart: CartItem[];
  cartShopId: string | null;
  addToCart: (item: Product, shopId: string) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  cartItemCount: number;
  removeProductCompletely: (itemId: string) => void;
  addCustomBouquetToCart: (bouquet: Omit<CartItem, 'id' | 'price'>, shopId: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Helper function to map product category to cart item type
function mapProductToBuilderType(product: Product): 'flower' | 'wrapping' | 'extra' {
    if (product.category === 'fresh flowers') return 'flower';
    if (product.category === 'wrappers') return 'wrapping';
    if (product.category === 'accessories') return 'extra';
    // for premade and custom bouquets, we can treat them as flowers for quantity purposes
    if (product.category === 'pre-made bouquets' || product.category === 'custom bouquets') return 'flower';
    return 'flower'; // Default fallback
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartShopId, setCartShopId] = useState<string | null>(null);

  // Load cart from localStorage on initial render
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("bloomlocal-cart");
      const savedShopId = localStorage.getItem("bloomlocal-cart-shop-id");
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
      if (savedShopId) {
        setCartShopId(savedShopId);
      }
    } catch (error) {
        console.error("Failed to parse cart from localStorage", error);
        // If parsing fails, clear the corrupted data
        localStorage.removeItem("bloomlocal-cart");
        localStorage.removeItem("bloomlocal-cart-shop-id");
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("bloomlocal-cart", JSON.stringify(cart));
    if (cartShopId) {
        localStorage.setItem("bloomlocal-cart-shop-id", cartShopId);
    } else {
        localStorage.removeItem("bloomlocal-cart-shop-id");
    }
  }, [cart, cartShopId]);

  const addCustomBouquetToCart = (bouquet: Omit<CartItem, 'id' | 'price'>, shopId: string) => {
    if (cart.length > 0 && cartShopId !== shopId) {
      console.error("Cannot add items from a different shop.");
      // In a real app, you'd want to prompt the user to clear their cart.
      return;
    }

    if (cart.length === 0) {
      setCartShopId(shopId);
    }

    const bouquetPrice = bouquet.items?.reduce((total, item) => total + item.price, 0) || 0;
    const newBouquet: CartItem = {
      ...bouquet,
      id: `custom-${new Date().getTime()}`,
      price: bouquetPrice,
      type: 'custom_bouquet',
      name: bouquet.bouquetName || 'Custom Bouquet',
    }
    setCart(prev => [...prev, newBouquet]);
  };


  const addToCart = (item: Product, shopId: string) => {
    
    // If cart is from a different shop, this should be handled by the component
    // Here we just set the new shop ID if the cart is empty
    if (cart.length === 0) {
      setCartShopId(shopId);
    } else if (cartShopId !== shopId) {
      // This case should ideally be prevented by UI, but as a fallback:
      console.error("Cannot add items from a different shop.");
      return; 
    }


    setCart(prev => {
      const itemType = mapProductToBuilderType(item);
      const builderItem: CartItem = { ...item, quantity: 1, type: itemType };
      
      const existingItem = prev.find(i => i.id === builderItem.id);
      
      if (existingItem) {
        // If it's a flower or a bouquet, increase quantity
        return prev.map(i => i.id === builderItem.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      
      // If it's a new item, add it to the cart
      return [...prev, builderItem];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const existingItem = prev.find(i => i.id === itemId);
      if (existingItem && existingItem.quantity > 1) {
        return prev.map(i => i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i);
      }
      const newCart = prev.filter(i => i.id !== itemId);
       if (newCart.length === 0) {
        setCartShopId(null);
      }
      return newCart;
    });
  };

  const removeProductCompletely = (itemId: string) => {
    setCart(prev => {
      const newCart = prev.filter(i => i.id !== itemId);
      if (newCart.length === 0) {
        setCartShopId(null);
      }
      return newCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    setCartShopId(null);
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, cartShopId, addToCart, removeFromCart, clearCart, getCartTotal, cartItemCount, removeProductCompletely, addCustomBouquetToCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
