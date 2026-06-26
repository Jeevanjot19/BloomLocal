
"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { getUserProfile, UserProfile } from "@/services/user-service";
import { usePathname, useRouter } from "next/navigation";

type Role = 'customer' | 'vendor' | 'rider' | 'admin';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  roles: Role[] | null;
  activeRole: Role | null;
  switchRole: (role: Role) => void;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getHighestPrivilegeRole = (roles: Role[]): Role => {
    if (roles.includes('admin')) return 'admin';
    if (roles.includes('vendor')) return 'vendor';
    if (roles.includes('rider')) return 'rider';
    return 'customer';
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [activeRole, setActiveRole] = useState<Role | null>(null);
  
  const router = useRouter();
  const pathname = usePathname();

  const loadData = useCallback(async (firebaseUser: User | null, isInitialLoad: boolean) => {
    if (firebaseUser) {
      const profile = await getUserProfile(firebaseUser.uid);
      const userRoles = profile?.roles as Role[] || ['customer'];

      setUser(firebaseUser);
      setUserProfile(profile);
      setRoles(userRoles);

      const storedRole = localStorage.getItem('activeRole') as Role;
      const highestRole = getHighestPrivilegeRole(userRoles);

      // On initial login (not a page refresh), always default to the highest role.
      // Otherwise, respect the role switcher's choice from localStorage.
      const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/register');
      const roleToSet = isAuthPage || !storedRole || !userRoles.includes(storedRole) 
        ? highestRole 
        : storedRole;

      setActiveRole(roleToSet);
      localStorage.setItem('activeRole', roleToSet);

    } else {
      setUser(null);
      setUserProfile(null);
      setRoles(null);
      setActiveRole(null);
      localStorage.removeItem('activeRole');
    }
    setLoading(false);
  }, [pathname]);

  const reload = useCallback(async () => {
    setLoading(true);
    const currentUser = auth.currentUser;
    if (currentUser) {
      await currentUser.reload(); 
    }
    await loadData(currentUser, false);
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setLoading(true);
      loadData(firebaseUser, true);
    });
    return () => unsubscribe();
  }, [loadData]);


  useEffect(() => {
    if (!loading) {
        const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/register');

        if (user && roles && isAuthPage) {
            const highestRole = getHighestPrivilegeRole(roles);
            if (highestRole === 'admin') router.push('/dashboard/admin');
            else if (highestRole === 'vendor') router.push('/dashboard/vendor');
            else if (highestRole === 'rider') router.push('/dashboard/rider');
            else router.push('/');
        }
    }
  }, [user, roles, loading, pathname, router]);

  const switchRole = (newRole: Role) => {
    if (roles?.includes(newRole)) {
      setActiveRole(newRole);
      localStorage.setItem("activeRole", newRole);
       if (newRole === 'vendor' || newRole === 'rider' || newRole === 'admin') {
        router.push(`/dashboard/${newRole}`);
      } else {
        router.push('/');
      }
    } else {
      console.error("User does not have role:", newRole);
    }
  };

  const value = { user, userProfile, loading, roles, activeRole, switchRole, reload };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
