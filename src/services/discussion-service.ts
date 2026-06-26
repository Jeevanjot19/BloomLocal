
'use server';

import {
  collection,
  addDoc,
  Timestamp,
  doc,
  writeBatch,
  getDocs,
  query,
  where,
  updateDoc,
  getDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { resolveDisputeByUser } from './dispute-service';
import { createNotification } from './notification-service';

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'Customer' | 'Vendor' | 'Admin';
  messageText: string;
  timestamp: Date;
  seen: boolean;
  attachmentUrl?: string;
  // New fields for refund functionality
  messageType?: 'text' | 'refund_offer' | 'refund_status';
  refundAmount?: number;
  refundStatus?: 'offered' | 'accepted' | 'declined';
};

export type MessageInput = Omit<Message, 'id' | 'timestamp' | 'seen'>;

/**
 * Adds a new message to a dispute's discussion thread.
 */
export async function addMessageToDiscussion(
  disputeId: string,
  messageInput: MessageInput
): Promise<void> {
  try {
    const disputeRef = doc(db, 'disputes', disputeId);
    const disputeSnap = await getDoc(disputeRef);
    if (!disputeSnap.exists()) {
      throw new Error("Dispute not found.");
    }
    const disputeData = disputeSnap.data();

    const messagesCollectionRef = collection(db, 'disputes', disputeId, 'messages');
    const messageData = {
      ...messageInput,
      messageType: messageInput.messageType || 'text',
      timestamp: Timestamp.now(),
      seen: false,
    };
    await addDoc(messagesCollectionRef, messageData);
    
    // Create notifications for other participants
    const senderId = messageInput.senderId;
    const allParticipantIds = [disputeData.userId, disputeData.vendorId];
    
    // Find admins to notify if escalated
    if (disputeData.status === 'escalated') {
        const usersRef = collection(db, 'users');
        const adminQuery = query(usersRef, where('roles', 'array-contains', 'admin'));
        const adminSnapshot = await getDocs(adminQuery);
        adminSnapshot.forEach(adminDoc => {
            if (!allParticipantIds.includes(adminDoc.id)) {
                allParticipantIds.push(adminDoc.id);
            }
        });
    }

    const recipients = allParticipantIds.filter(id => id && id !== senderId);

    for (const recipientId of recipients) {
        await createNotification({
            userId: recipientId,
            message: `New message from ${messageInput.senderName} regarding order #${disputeData.orderId.substring(0, 7)}.`,
            link: messageInput.senderRole === 'Customer' ? `/dashboard/vendor/disputes/${disputeId}` : `/my-orders`
        });
    }
    
  } catch (error) {
    console.error('Error adding message to discussion:', error);
    throw new Error('Could not send message.');
  }
}

/**
 * Updates the status of a refund offer message.
 */
export async function updateRefundStatus(disputeId: string, messageId: string, status: 'accepted' | 'declined', customerId: string, customerName: string): Promise<void> {
  const messageRef = doc(db, 'disputes', disputeId, 'messages', messageId);
  const disputeRef = doc(db, 'disputes', disputeId);
  const disputeSnap = await getDoc(disputeRef);
  if (!disputeSnap.exists()) {
    throw new Error("Dispute not found.");
  }
  const disputeData = disputeSnap.data();


  try {
    await updateDoc(messageRef, {
        refundStatus: status,
    });
    
    // Add a system message to confirm the action
    await addMessageToDiscussion(disputeId, {
        senderId: 'system',
        senderName: 'System',
        senderRole: 'Admin',
        messageText: `${customerName} ${status} the refund offer.`,
        messageType: 'refund_status',
    });

    // If accepted, also resolve the dispute
    if (status === 'accepted') {
        await resolveDisputeByUser(disputeId, customerId, 'Customer');
    }

    // Notify vendor
    await createNotification({
        userId: disputeData.vendorId,
        message: `${customerName} has ${status} your refund offer for order #${disputeData.orderId.substring(0,7)}.`,
        link: `/dashboard/vendor/disputes/${disputeId}`
    });

  } catch(error) {
      console.error('Error updating refund status:', error);
      throw new Error('Could not update the refund status.');
  }
}


/**
 * Marks messages as seen in a discussion thread.
 */
export async function markMessagesAsSeen(disputeId: string, currentUserId: string): Promise<void> {
    const messagesRef = collection(db, 'disputes', disputeId, 'messages');
    const q = query(messagesRef, where('senderId', '!=', currentUserId), where('seen', '==', false));
    
    try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return; // No messages to mark as seen
        }

        const batch = writeBatch(db);
        querySnapshot.forEach(docSnap => {
            batch.update(docSnap.ref, { seen: true });
        });

        await batch.commit();
    } catch (error) {
        console.error('Error marking messages as seen:', error);
        // We don't throw here to avoid interrupting the user's view
    }
}
