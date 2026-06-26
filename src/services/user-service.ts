
'use server';

import { doc, setDoc, getDoc, getDocs, collection, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { createActivityLog } from './activity-log-service';

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: Array<'customer' | 'vendor' | 'rider' | 'admin'>;
  address?: string;
  contactNumber?: string;
  idProofUrl?: string;
  licenseUrl?: string;
  riderStatus?: 'pending' | 'approved' | 'rejected';
  riderDetailsComplete?: boolean;
}

/**
 * Creates a user profile document in Firestore.
 */
export async function createUserProfile(userProfile: UserProfile): Promise<void> {
  try {
    // This ensures the roles array is always present, defaulting to ['customer'] if not provided.
    const profileToSave: UserProfile = {
      ...userProfile,
      roles: userProfile.roles && userProfile.roles.length > 0 ? userProfile.roles : ['customer'],
    };
    if (profileToSave.roles.includes('rider')) {
        profileToSave.riderDetailsComplete = false;
        profileToSave.riderStatus = 'pending';
    }
    await setDoc(doc(db, 'users', userProfile.uid), profileToSave);
  } catch (error) {
    console.error('Error creating user profile in Firestore:', error);
    throw new Error('Could not create user profile.');
  }
}

/**
 * Retrieves a user's profile from Firestore.
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
        const userDocRef = doc(db, 'users', uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            return userDocSnap.data() as UserProfile;
        }
        return null;
    } catch (error) {
        console.error('Error getting user profile from Firestore:', error);
        return null;
    }
}

/**
 * Retrieves all user profiles from Firestore.
 * This is now robustly checking for both `role` (singular) and `roles` (plural).
 * @returns An array of user profiles.
 */
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const usersCollection = collection(db, 'users');
    const userSnapshot = await getDocs(usersCollection);
    const userList: UserProfile[] = userSnapshot.docs.map(doc => {
      const data = doc.data();
      
      let userRoles: UserProfile['roles'] = [];

      if (Array.isArray(data.roles) && data.roles.length > 0) {
        userRoles = data.roles;
      } else if (typeof data.role === 'string') {
        // Handle legacy case where a single role was stored as a string.
        userRoles = [data.role];
      } else {
        // Default to 'customer' if no role information is found.
        userRoles = ['customer'];
      }

      return {
        uid: data.uid || doc.id,
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        email: data.email || '',
        roles: userRoles,
        address: data.address || '',
        contactNumber: data.contactNumber || '',
        idProofUrl: data.idProofUrl || '',
        licenseUrl: data.licenseUrl || '',
        riderStatus: data.riderStatus || (userRoles.includes('rider') ? 'pending' : undefined),
        riderDetailsComplete: !!data.riderDetailsComplete,
      };
    });
    return userList;
  } catch (error) {
    console.error('Error getting all users from Firestore:', error);
    return [];
  }
}


/**
 * Retrieves a user's roles from their Firestore profile.
 * If a profile doesn't exist for a logged-in user, it creates one with a 'customer' role.
 * @param uid - The user's unique ID.
 * @returns The user's roles array or null if not found.
 */
export async function getUserRoles(uid: string, currentUser?: any): Promise<string[] | null> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const userDocSnap = await getDoc(userDocRef);

    if (userDocSnap.exists()) {
      const data = userDocSnap.data();
       if (Array.isArray(data.roles) && data.roles.length > 0) {
        return data.roles;
      }
      if (typeof data.role === 'string') {
        return [data.role];
      }
      return ['customer'];
    } else {
      console.log('No user profile found for UID:', uid, '. Creating a default profile.');
      
      if (currentUser && currentUser.uid === uid) {
         const newUserProfile: UserProfile = {
            uid: currentUser.uid,
            firstName: '',
            lastName: '',
            email: currentUser.email || '',
            roles: ['customer'], 
        };
        await createUserProfile(newUserProfile);
        return newUserProfile.roles;
      }
      
      return null;
    }
  } catch (error) {
    console.error('Error getting user role from Firestore:', error);
    return null;
  }
}


/**
 * Updates the roles of a specific user.
 * @param uid - The user's unique ID.
 * @param roles - The new array of roles to assign.
 */
export async function updateUserRoles(uid: string, roles: UserProfile['roles'], adminId: string, adminName: string): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  if(!userSnap.exists()) {
      throw new Error("User not found");
  }
  const userData = userSnap.data() as UserProfile;
  const oldRoles = userData.roles.join(', ');
  const newRoles = roles.join(', ');

  try {
    await updateDoc(userRef, { roles: roles });

    // Log the activity
    await createActivityLog({
        adminId: adminId,
        adminName: adminName,
        action: 'user_roles_updated',
        targetId: uid,
        targetDescription: `User: ${userData.email}. Roles changed from [${oldRoles}] to [${newRoles}].`,
    });

  } catch (error) {
    console.error("Error updating user roles in Firestore:", error);
    throw new Error('Could not update the user roles.');
  }
}

/**
 * Adds a new role to a user's profile.
 * @param uid - The user's unique ID.
 * @param role - The new role to add.
 */
export async function addUserRole(uid: string, role: UserProfile['roles'][0]): Promise<void> {
    try {
        const userRef = doc(db, 'users', uid);
        const updateData: any = { roles: arrayUnion(role) };
        if (role === 'rider') {
            updateData.riderStatus = 'pending';
            updateData.riderDetailsComplete = false;
        }
        await updateDoc(userRef, updateData);
    } catch (error) {
        console.error("Error adding user role in Firestore:", error);
        throw new Error('Could not add the user role.');
    }
}

/**
 * Updates the details for a rider profile.
 */
export async function updateRiderDetails(uid: string, details: { address: string; contactNumber: string; idProofUrl: string; licenseUrl: string; }): Promise<void> {
    try {
        const userRef = doc(db, 'users', uid);
        await updateDoc(userRef, {
            ...details,
            riderDetailsComplete: true,
            riderStatus: 'pending' // Set to pending for admin approval
        });
    } catch (error) {
        console.error("Error updating rider details in Firestore:", error);
        throw new Error('Could not update rider details.');
    }
}

/**
 * Updates the status of a rider by an admin.
 */
export async function updateRiderStatus(uid: string, status: 'approved' | 'rejected', adminId: string, adminName: string): Promise<void> {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
        throw new Error("Rider not found.");
    }
    const userData = userSnap.data() as UserProfile;

    try {
        await updateDoc(userRef, { riderStatus: status });

        // Log the activity
        await createActivityLog({
            adminId,
            adminName,
            action: `rider_status_${status}`,
            targetId: uid,
            targetDescription: `Rider: ${userData.email}`,
        });
    } catch (error) {
        console.error("Error updating rider status:", error);
        throw new Error('Could not update rider status.');
    }
}
