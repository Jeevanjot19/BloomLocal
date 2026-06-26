
'use server';

import {
  collection,
  doc,
  addDoc,
  getDocs,
  Timestamp,
  updateDoc,
  query,
  orderBy,
  where,
  getDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Order } from './order-service';
import { createActivityLog } from './activity-log-service';
import { getShopById, getShops } from './shop-service';
import { createNotification } from './notification-service';

export type Dispute = {
  id: string;
  orderId: string;
  shopId: string;
  vendorId: string;
  userId: string;
  customerName: string;
  reason: string;
  status: 'open' | 'resolved' | 'escalated' | 'resolved_by_user';
  createdAt: Date;
  resolvedAt?: Date;
  resolutionNotes?: string;
  order?: Order;
  shopName?: string;
  vendorResponse?: string;
  vendorAttachmentUrl?: string;
};

export type DisputeInput = Omit<Dispute, 'id' | 'createdAt' | 'status' | 'order' | 'shopName' | 'vendorResponse' | 'vendorAttachmentUrl'>;

/**
 * Creates a new dispute document in Firestore.
 */
export async function createDispute(disputeInput: DisputeInput): Promise<void> {
  try {
    const shop = await getShopById(disputeInput.shopId);
    if (!shop) {
      throw new Error("Could not find the vendor for this order.");
    }
    
    const disputesCollection = collection(db, 'disputes');
    
    const newDoc = await addDoc(disputesCollection, {
      ...disputeInput,
      vendorId: shop.vendorId, // Assign vendorId from the shop
      status: 'open', // Status is 'open' for vendor review
      createdAt: Timestamp.now(),
    });

    // Notify Vendor
    await createNotification({
        userId: shop.vendorId,
        message: `A new dispute has been raised for order #${disputeInput.orderId.substring(0, 7)} by ${disputeInput.customerName}.`,
        link: `/dashboard/vendor/disputes/${newDoc.id}`
    });

  } catch (error) {
    console.error("Error creating dispute:", error);
    throw new Error('Could not create the dispute.');
  }
}

/**
 * Fetches all disputes for a specific user by their userId.
 */
export async function getDisputesByUserId(userId: string): Promise<Dispute[]> {
  try {
    if (!userId) {
      return [];
    }
    
    const disputesCollection = collection(db, 'disputes');
    const q = query(
      disputesCollection,
      where("userId", "==", userId),
      orderBy("createdAt", "desc")
    );

    const disputeSnapshot = await getDocs(q);

    if (disputeSnapshot.empty) {
      return [];
    }
    
    const disputes = disputeSnapshot.docs.map(d => {
      const data = d.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      const resolvedAt = data.resolvedAt ? (data.resolvedAt as Timestamp).toDate() : undefined;
      return { 
        id: d.id, 
        ...data,
        createdAt,
        resolvedAt
      } as Dispute;
    });
    return disputes;

  } catch (error) {
    console.error("Error fetching disputes for user:", error);
    return [];
  }
}

/**
 * Marks an order as disputed.
 */
export async function updateOrderAsDisputed(orderId: string): Promise<void> {
  try {
    const orderRef = doc(db, 'orders', orderId);
    await updateDoc(orderRef, {
      isDisputed: true,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating order dispute status:", error);
    throw new Error('Could not update the order dispute status.');
  }
}


/**
 * Fetches all disputes from Firestore, enriched with order and shop details.
 */
export async function getAllDisputes(): Promise<Dispute[]> {
  try {
    const disputesCollection = collection(db, 'disputes');
    const q = query(disputesCollection, orderBy('createdAt', 'desc'));
    
    const [disputeSnapshot, shops] = await Promise.all([
        getDocs(q),
        getShops() // Fetch all shops once for efficient lookup
    ]);

    const shopNameMap = new Map(shops.map(shop => [shop.id, shop.name]));

    const disputeList = await Promise.all(disputeSnapshot.docs.map(async (d) => {
      const data = d.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      
      const dispute: Dispute = { 
          id: d.id, 
          ...data, 
          createdAt 
      } as Dispute;

      // Fetch and attach order details
      if (dispute.orderId) {
        const orderRef = doc(db, 'orders', dispute.orderId);
        const orderSnap = await getDoc(orderRef);
        if (orderSnap.exists()) {
            const orderData = orderSnap.data();
            const orderCreatedAt = orderData.createdAt instanceof Timestamp ? orderData.createdAt.toMillis() : orderData.createdAt;
            dispute.order = { ...orderData, id: orderSnap.id, createdAt: orderCreatedAt } as Order;
        }
      }
      
      // Get shop name
      if (dispute.order?.shopDetails?.name) {
          dispute.shopName = dispute.order.shopDetails.name;
      } else {
          dispute.shopName = shopNameMap.get(dispute.shopId) || 'N/A';
      }

      return dispute;
    }));
    
    return disputeList;
  } catch (error) {
    console.error("Error fetching disputes:", error);
    return [];
  }
}

/**
 * Fetches all disputes for a specific vendor by their vendorId.
 * This is the direct query method.
 */
export async function getDisputesByVendorId(vendorId: string): Promise<Dispute[]> {
  try {
    if (!vendorId) {
      return [];
    }
    
    const disputesCollection = collection(db, 'disputes');
    const q = query(
      disputesCollection,
      where("vendorId", "==", vendorId),
      orderBy("createdAt", "desc")
    );

    const disputeSnapshot = await getDocs(q);

    if (disputeSnapshot.empty) {
      return [];
    }
    
    // Enrich with shop names
    const shopIds = [...new Set(disputeSnapshot.docs.map(d => d.data().shopId))];
    const shopNameMap = new Map<string, string>();
    if (shopIds.length > 0) {
        for (const shopId of shopIds) {
            const shop = await getShopById(shopId);
            if(shop) shopNameMap.set(shopId, shop.name);
        }
    }

    const disputes = disputeSnapshot.docs.map(d => {
      const data = d.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      return { 
        id: d.id, 
        ...data,
        shopName: shopNameMap.get(data.shopId) || 'Unknown Shop',
        createdAt 
      } as Dispute;
    });
    return disputes;

  } catch (error) {
    console.error("Error fetching disputes for vendor:", error);
    return [];
  }
}


/**
 * Fetches a single dispute by its associated order ID.
 */
export async function getDisputeByOrderId(orderId: string): Promise<Dispute | null> {
  try {
    const disputesCollection = collection(db, 'disputes');
    const q = query(disputesCollection, where("orderId", "==", orderId));
    const disputeSnapshot = await getDocs(q);

    if (disputeSnapshot.empty) {
      return null;
    }

    const doc = disputeSnapshot.docs[0];
    const data = doc.data();
    const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
    
    const dispute: Dispute = { 
        id: doc.id, 
        ...data, 
        createdAt 
    } as Dispute;
    
    return dispute;

  } catch (error) {
    console.error("Error fetching dispute by order ID:", error);
    return null;
  }
}


/**
 * Fetches a single dispute by its ID.
 */
export async function getDisputeById(disputeId: string): Promise<Dispute | null> {
    try {
        const disputeRef = doc(db, 'disputes', disputeId);
        const disputeSnap = await getDoc(disputeRef);

        if (!disputeSnap.exists()) {
            return null;
        }

        const data = disputeSnap.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
        
        const dispute: Dispute = { 
            id: disputeSnap.id, 
            ...data, 
            createdAt 
        } as Dispute;

        // Optionally, enrich with order details if needed on this page
        if (dispute.orderId) {
            const orderRef = doc(db, 'orders', dispute.orderId);
            const orderSnap = await getDoc(orderRef);
            if (orderSnap.exists()) {
                const orderData = orderSnap.data();
                const orderCreatedAt = orderData.createdAt instanceof Timestamp ? orderData.createdAt.toMillis() : orderData.createdAt;
                dispute.order = { ...orderData, id: orderSnap.id, createdAt: orderCreatedAt } as Order;
            }
        }
        
        // Enrich with shop name
        if (dispute.shopId) {
            const shop = await getShopById(dispute.shopId);
            dispute.shopName = shop?.name || 'N/A';
        }
        
        return dispute;
    } catch (error) {
        console.error("Error fetching dispute by ID:", error);
        return null;
    }
}

/**
 * Resolves a dispute by an admin, updating its status and adding resolution notes.
 */
export async function resolveDispute(disputeId: string, resolutionNotes: string, adminId: string, adminName: string): Promise<void> {
  const disputeRef = doc(db, 'disputes', disputeId);
  const disputeSnap = await getDoc(disputeRef);

  if (!disputeSnap.exists()) {
    throw new Error('Dispute not found.');
  }
  const disputeData = disputeSnap.data() as Dispute;

  try {
    await updateDoc(disputeRef, {
      status: 'resolved',
      resolutionNotes: resolutionNotes,
      resolvedAt: Timestamp.now(),
    });

    // Notify Customer
    await createNotification({
        userId: disputeData.userId,
        message: `An admin has resolved your dispute for order #${disputeData.orderId.substring(0, 7)}.`,
        link: `/my-orders`
    });

    // Notify Vendor
     await createNotification({
        userId: disputeData.vendorId,
        message: `An admin has resolved the dispute for order #${disputeData.orderId.substring(0, 7)}.`,
        link: `/dashboard/vendor/disputes/${disputeId}`
    });


    await createActivityLog({
      adminId,
      adminName,
      action: 'dispute_resolved',
      targetId: disputeId,
      targetDescription: `Dispute for Order ID: ${disputeSnap.data().orderId}`,
    });
  } catch (error) {
    console.error("Error resolving dispute:", error);
    throw new Error('Could not resolve the dispute.');
  }
}

/**
 * Resolves a dispute by a user (customer or vendor).
 */
export async function resolveDisputeByUser(disputeId: string, resolverId: string, resolverRole: 'Customer' | 'Vendor'): Promise<void> {
  const disputeRef = doc(db, 'disputes', disputeId);
  const disputeSnap = await getDoc(disputeRef);
  if (!disputeSnap.exists()) {
    throw new Error("Dispute not found.");
  }
  const disputeData = disputeSnap.data() as Dispute;

  try {
    await updateDoc(disputeRef, {
      status: 'resolved_by_user',
      resolvedAt: Timestamp.now(),
    });
    
    // Notify the other party
    if (resolverRole === 'Customer') {
      await createNotification({
        userId: disputeData.vendorId,
        message: `The customer has marked dispute for order #${disputeData.orderId.substring(0, 7)} as resolved.`,
        link: `/dashboard/vendor/disputes/${disputeId}`
      });
    } else { // Vendor resolved
      await createNotification({
        userId: disputeData.userId,
        message: `The vendor has marked your dispute for order #${disputeData.orderId.substring(0, 7)} as resolved.`,
        link: `/my-orders`
      });
    }

  } catch (error) {
    console.error("Error resolving dispute by user:", error);
    throw new Error('Could not resolve the dispute.');
  }
}


/**
 * Adds a vendor's response to a dispute document.
 */
export async function addVendorResponseToDispute(disputeId: string, response: string, attachmentUrl?: string): Promise<void> {
  const disputeRef = doc(db, 'disputes', disputeId);
  try {
    const dataToUpdate: { vendorResponse: string; vendorAttachmentUrl?: string } = {
      vendorResponse: response,
    };
    if (attachmentUrl) {
      dataToUpdate.vendorAttachmentUrl = attachmentUrl;
    }
    await updateDoc(disputeRef, dataToUpdate);
  } catch (error) {
    console.error("Error adding vendor response:", error);
    throw new Error("Could not save the vendor's response.");
  }
}

/**
 * Escalates a dispute to admin review.
 * @param disputeId The ID of the dispute to escalate.
 */
export async function escalateDispute(disputeId: string): Promise<void> {
    const disputeRef = doc(db, 'disputes', disputeId);
    const disputeSnap = await getDoc(disputeRef);
    if (!disputeSnap.exists()) {
        throw new Error("Dispute not found.");
    }
    const disputeData = disputeSnap.data() as Dispute;

    try {
        await updateDoc(disputeRef, {
            status: 'escalated',
        });

         // Notify Vendor
        await createNotification({
            userId: disputeData.vendorId,
            message: `Dispute for order #${disputeData.orderId.substring(0,7)} has been escalated to an admin.`,
            link: `/dashboard/vendor/disputes/${disputeId}`
        });

    } catch (error) {
        console.error("Error escalating dispute:", error);
        throw new Error("Could not escalate the dispute.");
    }
}
