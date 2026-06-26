
"use client";

import { doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { RiderLocation } from '@/services/tracking-service';


/**
 * Listens for real-time location updates for a specific rider.
 * @param riderId The ID of the rider to track.
 * @param callback The function to call with the new location data.
 * @returns An unsubscribe function to stop listening.
 */
export function getRiderLocation(riderId: string, callback: (location: RiderLocation | null) => void): () => void {
  const riderLocationRef = doc(db, 'riderLocations', riderId);

  const unsubscribe = onSnapshot(riderLocationRef, (docSnap) => {
    if (docSnap.exists()) {
      const data = docSnap.data();
      const location: RiderLocation = {
        lat: data.lat,
        lon: data.lon,
        updatedAt: (data.updatedAt as Timestamp).toMillis(),
        estimatedTime: data.estimatedTime,
      };
      callback(location);
    } else {
      // Rider location document doesn't exist
      callback(null);
    }
  }, (error) => {
    console.error("Error listening to rider location:", error);
    callback(null);
  });

  return unsubscribe;
}
