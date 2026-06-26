
"use client";

import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Notification } from './notification-service';

/**
 * Listens for real-time notifications for a specific user.
 * This is a CLIENT-SIDE function.
 */
export function onNotifications(
  userId: string,
  callback: (notifications: Notification[]) => void,
  onError: (error: Error) => void
): () => void {
  if (!userId) {
    callback([]);
    return () => {};
  }
  
  const notificationsCollection = collection(db, 'notifications');
  const q = query(
    notificationsCollection,
    where('userId', '==', userId),
    // orderBy('createdAt', 'desc'), // This requires a composite index, removing it
    limit(50) // Limit to the 50 most recent notifications
  );

  const unsubscribe = onSnapshot(
    q,
    (querySnapshot) => {
      const notifications = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: (data.createdAt as Timestamp).toDate(),
        } as Notification;
      });
      
      // Sort on the client side
      notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      callback(notifications);
    },
    (error) => {
      console.error('Error fetching real-time notifications:', error);
      onError(error);
    }
  );

  return unsubscribe;
}
