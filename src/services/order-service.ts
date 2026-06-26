
'use server';

import {
  collection,
  doc,
  getDocs,
  query,
  where,
  updateDoc,
  setDoc,
  getDoc,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CartItem } from '@/hooks/use-cart';
import { getShopById, Shop } from './shop-service';

export type Order = {
  id: string;
  userId: string;
  vendorId: string;
  shopId: string;
  items: CartItem[];
  totalAmount: number;
  status: 'pending' | 'accepted' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled';
  createdAt: number; 
  updatedAt?: number;
  paymentIntentId?: string;
  customerName: string;
  shippingAddress: string;
  shippingLat?: number;
  shippingLon?: number;
  riderId?: string | null;
  shopDetails?: {
    name: string;
    address: string;
    lat?: number;
    lon?: number;
  };
  isReviewed?: boolean;
  isDisputed?: boolean;
};

type OrderInput = Omit<Order, 'id' | 'createdAt'>;

/**
 * Sends a confirmation email (placeholder).
 * In a real application, this would use an email service.
 */
async function sendOrderConfirmationEmail(order: Order) {
  // TODO: Integrate a real email service like SendGrid, Mailgun, or Firebase Trigger Email extension.
  // This is a placeholder and will only log to the server console.
  console.log("--- Sending Order Confirmation ---");
  console.log("To:", order.customerName); // In a real app, you'd use the customer's email
  console.log("Order ID:", order.id);
  console.log("Total Amount:", order.totalAmount);
  console.log("---------------------------------");
  // This function would be a Cloud Function triggered by the creation of an order document.
}


/**
 * Creates a new order document in Firestore.
 */
export async function createOrder(orderInput: OrderInput): Promise<Omit<Order, 'createdAt'>> {
  try {
    const shop = await getShopById(orderInput.shopId);
    if (!shop) {
        throw new Error('Shop details could not be found for the order.');
    }

    const createdAtTimestamp = Timestamp.now();
    const orderCollection = collection(db, 'orders');
    
    const orderDocRef = doc(orderCollection);
    
    const newOrder: Omit<Order, 'id' | 'createdAt'> & { id: string; createdAt: Timestamp; updatedAt: Timestamp, vendorId: string } = {
        ...orderInput,
        id: orderDocRef.id,
        vendorId: shop.vendorId, 
        createdAt: createdAtTimestamp,
        updatedAt: createdAtTimestamp,
        riderId: null, // Ensure riderId is initialized
        shopDetails: {
          name: shop.name,
          address: `${shop.address}, ${shop.pincode}`,
          lat: shop.lat,
          lon: shop.lon
        },
        isReviewed: false, // Initialize review status
        isDisputed: false, // Initialize dispute status
    };

    await setDoc(orderDocRef, newOrder);

    // Call the email sending function after successful order creation
    // We pass a version with serializable dates
    await sendOrderConfirmationEmail({ ...newOrder, createdAt: newOrder.createdAt.toMillis() });

    return newOrder;
  } catch (error) {
    console.error("Error creating order in Firestore:", error);
    throw new Error('Could not create the order.');
  }
}

const processOrderDoc = (doc: any) => {
    const data = doc.data();
    const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : data.createdAt;
    const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : data.updatedAt;
    return { ...data, id: doc.id, createdAt, updatedAt } as Order;
};

/**
 * Fetches a single order by its ID.
 */
export async function getOrderById(orderId: string): Promise<Order | null> {
    try {
        const orderRef = doc(db, 'orders', orderId);
        const orderSnap = await getDoc(orderRef);

        if (!orderSnap.exists()) {
            return null;
        }

        return processOrderDoc(orderSnap);
    } catch (error) {
        console.error("Error fetching order by ID:", error);
        return null;
    }
}


/**
 * Fetches all orders from the Firestore database.
 */
export async function getAllOrders(): Promise<Order[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    const orderSnapshot = await getDocs(ordersCollection);
    
    const orderList = orderSnapshot.docs.map(processOrderDoc);

    return orderList.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error("Error fetching all orders from Firestore:", error);
    return [];
  }
}

/**
 * Fetches all orders for a specific vendor, sorted by creation date.
 */
export async function getOrdersByVendorId(vendorId: string): Promise<Order[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    const q = query(ordersCollection, where("vendorId", "==", vendorId));
    const orderSnapshot = await getDocs(q);
    
    const orderList = orderSnapshot.docs.map(processOrderDoc);

    return orderList.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error("Error fetching orders from Firestore:", error);
    return [];
  }
}


/**
 * Fetches all available orders for riders (status 'ready' and no rider assigned).
 */
export async function getAvailableOrders(): Promise<Order[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    const q = query(ordersCollection, where("status", "==", "ready"));
    const orderSnapshot = await getDocs(q);
    
    const orderList = orderSnapshot.docs.map(processOrderDoc);

    // Filter in code for orders without a rider
    const availableOrders = orderList.filter(order => order.riderId === null || order.riderId === undefined);

    // Sort by oldest first to prioritize orders that have been waiting longer
    return availableOrders.sort((a, b) => (a.createdAt as number) - (b.createdAt as number)); 
  } catch (error) {
    console.error("Error fetching available orders from Firestore:", error);
    return [];
  }
}

/**
 * Fetches all orders assigned to a specific rider.
 */
export async function getOrdersByRiderId(riderId: string): Promise<Order[]> {
    try {
        const ordersCollection = collection(db, 'orders');
        const q = query(ordersCollection, where("riderId", "==", riderId));
        const orderSnapshot = await getDocs(q);

        const orderList = orderSnapshot.docs.map(processOrderDoc);

        return orderList.sort((a, b) => (b.createdAt as number) - (a.createdAt as number));
    } catch (error) {
        console.error("Error fetching orders for rider from Firestore:", error);
        return [];
    }
}


/**
 * Fetches all orders for a specific user, sorted by creation date.
 */
export async function getOrdersByUserId(userId: string): Promise<Order[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    const q = query(ordersCollection, where("userId", "==", userId));
    const orderSnapshot = await getDocs(q);
    
    const orderList = orderSnapshot.docs.map(processOrderDoc);

    return orderList.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error("Error fetching orders for user from Firestore:", error);
    return [];
  }
}


/**
 * Updates the status of a specific order.
 */
export async function updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    try {
        const orderRef = doc(db, 'orders', orderId);
        const dataToUpdate: any = {
            status: status,
            updatedAt: Timestamp.now()
        };

        if (status === 'ready') {
            dataToUpdate.riderId = null;
        }

        await updateDoc(orderRef, dataToUpdate);

    } catch (error) {
        console.error("Error updating order status in Firestore:", error);
        throw new Error('Could not update the order status.');
    }
}

/**
 * Marks an order as having been reviewed.
 */
export async function updateOrderAsReviewed(orderId: string): Promise<void> {
  try {
    const orderRef = doc(db, 'orders', orderId);
    await updateDoc(orderRef, {
      isReviewed: true,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating order review status in Firestore:", error);
    throw new Error('Could not update the order review status.');
  }
}


/**
 * Assigns a rider to an order and updates its status.
 */
export async function updateOrderRider(orderId: string, riderId: string, status: Order['status']): Promise<void> {
    try {
        const orderRef = doc(db, 'orders', orderId);
        const orderSnap = await getDoc(orderRef);
        if (orderSnap.exists() && (orderSnap.data().riderId === null || orderSnap.data().riderId === undefined) && orderSnap.data().status === 'ready') {
            await updateDoc(orderRef, {
                riderId: riderId,
                status: status,
                updatedAt: Timestamp.now()
            });
        } else {
            throw new Error("Order is no longer available.");
        }
    } catch (error: any) {
        console.error("Error updating order rider in Firestore:", error);
        throw new Error(error.message || 'Could not assign rider to the order.');
    }
}
