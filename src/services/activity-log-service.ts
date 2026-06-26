
'use server';

import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { auth } from '@/lib/firebase';


export type ActivityLog = {
  id: string;
  adminId: string;
  adminName: string;
  action: string; // e.g., 'shop_approved', 'review_deleted'
  targetId: string;
  targetDescription: string;
  createdAt: number;
};

export type ActivityLogInput = Omit<ActivityLog, 'id' | 'createdAt'>;

/**
 * Creates a new activity log document in Firestore.
 */
export async function createActivityLog(logInput: ActivityLogInput): Promise<void> {
  try {
    const logCollection = collection(db, 'activityLogs');
    
    await addDoc(logCollection, {
      ...logInput,
      createdAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error creating activity log:", error);
    // We don't throw an error here because logging failure should not
    // block the primary action (e.g., updating a shop).
  }
}

/**
 * Fetches all activity logs from Firestore, sorted by most recent.
 */
export async function getActivityLogs(): Promise<ActivityLog[]> {
  try {
    const logsCollection = collection(db, 'activityLogs');
    const q = query(logsCollection, orderBy('createdAt', 'desc'));
    const logSnapshot = await getDocs(q);

    const logList = logSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : new Date();
      return { id: doc.id, ...data, createdAt } as ActivityLog;
    });
    
    return logList;
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    return [];
  }
}
