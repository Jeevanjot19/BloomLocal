
"use client";

import {
  collection,
  query,
  orderBy,
  Timestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Message } from './discussion-service';


/**
 * Listens for real-time updates on a dispute's messages.
 * This is a CLIENT-SIDE function.
 * @param disputeId The ID of the dispute.
 * @param callback The function to call with the updated list of messages.
 * @returns An unsubscribe function to stop listening.
 */
export function onMessages(
  disputeId: string,
  callback: (messages: Message[]) => void
): Unsubscribe {
  const messagesCollectionRef = collection(
    db,
    'disputes',
    disputeId,
    'messages'
  );
  const q = query(messagesCollectionRef, orderBy('timestamp', 'asc'));

  const unsubscribe = onSnapshot(
    q,
    (querySnapshot) => {
      const messages = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          timestamp: (data.timestamp as Timestamp).toDate(),
        } as Message;
      });
      callback(messages);
    },
    (error) => {
      console.error('Error fetching real-time messages:', error);
      // Handle error appropriately in the UI
    }
  );

  return unsubscribe;
}
