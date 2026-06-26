
'use server';

import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type RiderLocation = {
  lat: number;
  lon: number;
  updatedAt: number;
  estimatedTime?: string; // e.g., "5 mins"
};

/**
 * Updates the rider's location in Firestore.
 * This function would be called by the rider's device periodically.
 */
export async function updateRiderLocation(riderId: string, location: Omit<RiderLocation, 'updatedAt' | 'estimatedTime'>): Promise<void> {
  try {
    const riderLocationRef = doc(db, 'riderLocations', riderId);
    // Use setDoc with merge to create the document if it doesn't exist, or update it if it does.
    await setDoc(riderLocationRef, {
      ...location,
      updatedAt: Timestamp.now(),
    }, { merge: true });
  } catch (error) {
    console.error("Error updating rider location:", error);
    // In a real app, you might want to handle this more gracefully
    throw new Error("Could not update location.");
  }
}
