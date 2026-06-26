
'use server';

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase';

/**
 * Uploads a product image to Firebase Storage.
 * @param imageFile The image file to upload.
 * @param vendorId The ID of the vendor to create a folder for them.
 * @param productId The ID of the product the image is for.
 * @returns The public URL of the uploaded image.
 */
export async function uploadProductImage(imageFile: File, vendorId: string, productId: string): Promise<string> {
    if (!imageFile) {
        throw new Error('No image file provided.');
    }

    // Create a storage reference
    const storageRef = ref(storage, `products/${vendorId}/${productId}/${imageFile.name}`);

    try {
        // Upload the file
        const snapshot = await uploadBytes(storageRef, imageFile);
        
        // Get the download URL
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        return downloadURL;
    } catch (error) {
        console.error("Error uploading image to Firebase Storage:", error);
        throw new Error("Could not upload image.");
    }
}
