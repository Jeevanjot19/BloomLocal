
'use server';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { createActivityLog } from './activity-log-service';
import { getUserProfile } from './user-service';

export type Product = {
  id: string;
  name: string;
  price: number;
  category: 'fresh flowers' | 'pre-made bouquets' | 'custom bouquets' | 'wrappers' | 'accessories';
  description: string;
  keywords: string; // Storing as a comma-separated string
  imageUrl: string;
};

export type Shop = {
  id: string;
  vendorId: string;
  name: string;
  description: string;
  address: string;
  distance: string | null;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  lat: number;
  lon: number;
  pincode: string;
  inventory: Product[];
  status: 'active' | 'pending' | 'disabled';
};

/**
 * Fetches all shops from the Firestore database.
 */
export async function getShops(): Promise<Shop[]> {
  try {
    const shopsCollection = collection(db, 'shops');
    const shopSnapshot = await getDocs(shopsCollection);
    const shopList = shopSnapshot.docs.map(doc => doc.data() as Shop);
    return shopList;
  } catch (error) {
    console.error("Error fetching shops from Firestore:", error);
    return [];
  }
}

/**
 * Fetches a single shop by its document ID from Firestore.
 */
export async function getShopById(id: string): Promise<Shop | undefined> {
  try {
    const shopDocRef = doc(db, 'shops', id);
    const shopDocSnap = await getDoc(shopDocRef);
    if (shopDocSnap.exists()) {
      return shopDocSnap.data() as Shop;
    }
    return undefined;
  } catch (error) {
    console.error("Error fetching shop by ID from Firestore:", error);
    return undefined;
  }
}

/**
 * Fetches all shops for a specific vendor from Firestore.
 */
export async function getShopsByVendorId(vendorId: string): Promise<Shop[]> {
  if (!vendorId) return [];
  try {
    const q = query(collection(db, "shops"), where("vendorId", "==", vendorId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Shop));
  } catch (error) {
    console.error("Error fetching shops by vendor ID from Firestore:", error);
    return [];
  }
}


/**
 * Adds or updates a shop document in Firestore.
 * The document ID is the same as the shop's ID property.
 */
export async function addShop(shopData: Shop): Promise<Shop> {
  try {
    const shopDocRef = doc(db, 'shops', shopData.id);
    await setDoc(shopDocRef, shopData, { merge: true });
    return shopData;
  } catch (error) {
    console.error("Error saving shop to Firestore:", error);
    throw new Error('Could not save shop data.');
  }
}

/**
 * Updates the status of a specific shop.
 */
export async function updateShopStatus(shopId: string, status: Shop['status'], adminId: string, adminName: string): Promise<void> {
    const shopRef = doc(db, 'shops', shopId);
    const shopSnap = await getDoc(shopRef);

    if (!shopSnap.exists()) {
      throw new Error('Shop not found.');
    }
    
    const shopData = shopSnap.data() as Shop;

    try {
        await updateDoc(shopRef, { status: status });

        // Log the activity
        await createActivityLog({
            adminId: adminId,
            adminName: adminName,
            action: `shop_status_${status}`,
            targetId: shopId,
            targetDescription: `Shop: ${shopData.name}`,
        });
    } catch (error) {
        console.error("Error updating shop status in Firestore:", error);
        throw new Error('Could not update the shop status.');
    }
}


/**
 * Adds a new product to a shop's inventory.
 */
export async function addProductToShop(shopId: string, product: Product): Promise<void> {
  try {
    const shopRef = doc(db, 'shops', shopId);
    await updateDoc(shopRef, {
      inventory: arrayUnion(product)
    });
  } catch (error) {
    console.error('Error adding product to shop:', error);
    throw new Error('Could not add product.');
  }
}

/**
 * Updates an existing product in a shop's inventory.
 * This function removes the old product and adds the updated one.
 */
export async function updateProductInShop(shopId: string, updatedProduct: Product): Promise<void> {
  try {
    const shopRef = doc(db, 'shops', shopId);
    const shopSnap = await getDoc(shopRef);
    if (shopSnap.exists()) {
      const shopData = shopSnap.data() as Shop;
      const inventory = shopData.inventory.map(p => 
        p.id === updatedProduct.id ? updatedProduct : p
      );
      await updateDoc(shopRef, { inventory });
    } else {
        throw new Error(`Shop with id ${shopId} not found.`);
    }
  } catch (error) {
    console.error('Error updating product in shop:', error);
    throw new Error('Could not update product.');
  }
}


/**
 * Deletes a product from a shop's inventory.
 */
export async function deleteProductFromShop(shopId: string, productId: string): Promise<void> {
  try {
    const shopRef = doc(db, 'shops', shopId);
    const shopSnap = await getDoc(shopRef);
    if (shopSnap.exists()) {
      const shopData = shopSnap.data() as Shop;
      const productToDelete = shopData.inventory.find(p => p.id === productId);
      if (productToDelete) {
        await updateDoc(shopRef, {
          inventory: arrayRemove(productToDelete)
        });
      }
    }
  } catch (error) {
    console.error('Error deleting product from shop:', error);
    throw new Error('Could not delete product.');
  }
}
