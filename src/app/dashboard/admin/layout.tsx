
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, roles } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (roles && !roles.includes('admin')) {
        router.push("/"); // Redirect non-admins
      }
    }
  }, [user, loading, roles, router]);

  if (loading || !roles) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!roles.includes('admin')) {
    return (
       <div className="flex h-screen items-center justify-center">
        <p>Redirecting...</p>
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    )
  }
  
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <AdminSidebar />
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
             {children}
        </div>
    </div>
  )
}
