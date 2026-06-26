
'use server';

import {
  collection,
  doc,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  updateDoc,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type Notification = {
  id: string;
  userId: string; // The user who should receive the notification
  message: string;
  link: string;
  isRead: boolean;
  createdAt: Date;
};

export type NotificationInput = Omit<Notification, 'id' | 'createdAt' | 'isRead'>;

/**
 * Creates a new notification document in Firestore.
 */
export async function createNotification(
  notificationInput: NotificationInput
): Promise<void> {
  try {
    const notificationsCollection = collection(db, 'notifications');
    await addDoc(notificationsCollection, {
      ...notificationInput,
      isRead: false,
      createdAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    // Don't throw, as notification failure shouldn't block the primary action.
  }
}

/**
 * Fetches notifications for a specific user.
 * This is a server-side function, consider a client-side listener for real-time updates.
 */
export async function getNotificationsByUserId(
  userId: string
): Promise<Notification[]> {
  try {
    const notificationsCollection = collection(db, 'notifications');
    const q = query(
      notificationsCollection,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50) // Limit to the 50 most recent notifications
    );

    const notificationSnapshot = await getDocs(q);

    const notificationList = notificationSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp).toDate(),
      } as Notification;
    });

    return notificationList;
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

/**
 * Marks a single notification as read.
 */
export async function markNotificationAsRead(
  notificationId: string
): Promise<void> {
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, { isRead: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw new Error('Could not update notification.');
  }
}

/**
 * Marks all unread notifications for a user as read.
 */
export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const notificationsRef = collection(db, 'notifications');
  const q = query(notificationsRef, where('userId', '==', userId), where('isRead', '==', false));

  try {
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return;
    }

    const batch = writeBatch(db);
    querySnapshot.forEach(docSnap => {
      batch.update(docSnap.ref, { isRead: true });
    });

    await batch.commit();
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw new Error('Could not update notifications.');
  }
}

