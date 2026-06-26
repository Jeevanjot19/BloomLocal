
'use server';

import {
  collection,
  doc,
  addDoc,
  getDocs,
  Timestamp,
  updateDoc,
  runTransaction,
  getDoc,
  collectionGroup,
  query,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getShops } from './shop-service';
import { createActivityLog } from './activity-log-service';
import { getUserProfile } from './user-service';

export type Review = {
  id: string;
  shopId: string;
  orderId: string;
  userId: string;
  userName: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: Date;
};

export type ReviewWithShop = Review & { shopName: string };

export type ReviewInput = Omit<Review, 'id' | 'createdAt'>;

/**
 * Adds a new review for a shop and recalculates the shop's average rating.
 */
export async function addShopReview(reviewInput: ReviewInput): Promise<void> {
  try {
    const shopRef = doc(db, 'shops', reviewInput.shopId);
    const reviewsCollectionRef = collection(shopRef, 'reviews');
    
    await runTransaction(db, async (transaction) => {
      const shopDoc = await transaction.get(shopRef);
      if (!shopDoc.exists()) {
        throw new Error("Shop not found!");
      }

      // 1. Add the new review document - This is a write, happens after the read.
      const newReviewRef = doc(reviewsCollectionRef);
      transaction.set(newReviewRef, {
        ...reviewInput,
        createdAt: Timestamp.now(),
      });
      
      // 2. Recalculate the average rating
      const shopData = shopDoc.data();
      const currentRating = shopData.rating || 0;
      const currentReviewCount = shopData.reviewCount || 0;

      const newTotalRating = (currentRating * currentReviewCount) + reviewInput.rating;
      const newReviewCount = currentReviewCount + 1;
      const newAverageRating = newTotalRating / newReviewCount;
      
      // 3. Update the shop document with the new rating and review count
      transaction.update(shopRef, {
        rating: newAverageRating,
        reviewCount: newReviewCount,
      });
    });

  } catch (error) {
    console.error("Error adding shop review and updating rating:", error);
    throw new Error('Could not submit review.');
  }
}

/**
 * Deletes a review and recalculates the shop's average rating.
 */
export async function deleteReview(shopId: string, reviewId: string, deletedRating: number, adminId: string, adminName: string): Promise<void> {
  const reviewRef = doc(db, 'shops', shopId, 'reviews', reviewId);
  const reviewSnap = await getDoc(reviewRef);
  if (!reviewSnap.exists()) {
    throw new Error("Review not found to delete.");
  }
  const reviewData = reviewSnap.data() as Omit<Review, 'id' | 'createdAt'> & { createdAt: Timestamp };

  try {
    const shopRef = doc(db, 'shops', shopId);

    await runTransaction(db, async (transaction) => {
      const shopDoc = await transaction.get(shopRef);
      if (!shopDoc.exists()) {
        throw new Error("Shop not found!");
      }

      // 1. Delete the review document
      transaction.delete(reviewRef);

      // 2. Recalculate the average rating
      const shopData = shopDoc.data();
      const currentRating = shopData.rating || 0;
      const currentReviewCount = shopData.reviewCount || 0;

      const newReviewCount = currentReviewCount - 1;
      let newAverageRating = 0;

      if (newReviewCount > 0) {
        const newTotalRating = (currentRating * currentReviewCount) - deletedRating;
        newAverageRating = newTotalRating / newReviewCount;
      }

      // 3. Update the shop document
      transaction.update(shopRef, {
        rating: newAverageRating,
        reviewCount: newReviewCount,
      });
    });

    // 4. Log the activity after the transaction is successful
    await createActivityLog({
        adminId: adminId,
        adminName: adminName,
        action: 'review_deleted',
        targetId: reviewId,
        targetDescription: `Review by ${reviewData.userName}: "${reviewData.comment.substring(0, 50)}..."`,
    });

  } catch (error) {
    console.error("Error deleting review and updating rating:", error);
    throw new Error('Could not delete the review.');
  }
}

/**
 * Fetches all reviews for a specific shop.
 */
export async function getReviewsByShopId(shopId: string): Promise<Review[]> {
  try {
    const reviewsCollectionRef = collection(db, 'shops', shopId, 'reviews');
    const reviewSnapshot = await getDocs(reviewsCollectionRef);
    const reviewList = reviewSnapshot.docs.map(doc => {
      const data = doc.data();
      // Convert Firestore Timestamp to JS Date object
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      return { id: doc.id, ...data, createdAt } as Review;
    });
    return reviewList.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error("Error fetching reviews from Firestore:", error);
    return [];
  }
}


/**
 * Fetches all reviews from all shops.
 */
export async function getAllReviews(): Promise<ReviewWithShop[]> {
  try {
    // 1. Fetch all shops to get their names
    const shops = await getShops();
    const shopNameMap = new Map(shops.map(shop => [shop.id, shop.name]));

    // 2. Use a collection group query to get all reviews
    const reviewsQuery = query(collectionGroup(db, 'reviews'));
    const reviewSnapshot = await getDocs(reviewsQuery);
    
    const allReviews = reviewSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      const shopId = doc.ref.parent.parent?.id || '';
      
      return {
        id: doc.id,
        ...data,
        createdAt,
        shopId: shopId,
        shopName: shopNameMap.get(shopId) || 'Unknown Shop',
      } as ReviewWithShop;
    });

    // 3. Sort by most recent
    return allReviews.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error("Error fetching all reviews:", error);
    return [];
  }
}
