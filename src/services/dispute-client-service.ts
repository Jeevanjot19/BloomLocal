
'use client';

import {
  collection,
  query,
  where,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Dispute } from './dispute-service';

/**
 * Listens for real-time updates on disputes for a specific vendor.
 * @param vendorId The ID of the vendor whose disputes to fetch.
 * @param callback The function to call with the updated list of disputes.
 * @param onError The function to call when an error occurs.
 * @returns An unsubscribe function to stop listening for updates.
 */
export function onDisputesByVendorId(
  vendorId: string,
  callback: (disputes: Dispute[]) => void,
  onError: (error: Error) => void
): () => void {
  if (!vendorId) {
    // If there's no vendorId, return an empty array and a no-op unsubscribe function
    callback([]);
    return () => {};
  }
  
  const disputesCollection = collection(db, 'disputes');
  const q = query(
    disputesCollection,
    where("vendorId", "==", vendorId)
    // We remove the orderBy here to avoid needing a composite index.
    // Sorting will be done on the client.
  );

  const unsubscribe = onSnapshot(q, 
    (querySnapshot) => {
      const disputes = querySnapshot.docs.map(d => {
        const data = d.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
        return { 
          id: d.id, 
          ...data,
          createdAt 
        } as Dispute;
      });

      // Sort by most recent on the client-side
      disputes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      callback(disputes);
    },
    (error) => {
      console.error("Error fetching real-time disputes for vendor:", error);
      onError(error);
    }
  );

  return unsubscribe;
}
