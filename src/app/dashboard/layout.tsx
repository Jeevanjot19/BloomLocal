
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, roles } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user || !roles) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  const requiredRole = pathname.split('/')[2];
  if (requiredRole && roles && !roles.includes(requiredRole as any)) {
       return (
         <div className="flex h-screen items-center justify-center text-center p-8">
            <div className="space-y-4">
                <h1 className="text-2xl font-bold font-headline">Access Denied</h1>
                <p className="text-lg text-muted-foreground">You do not have the required role to view this page.</p>
                <Button onClick={() => router.push('/')}>Go to Home</Button>
            </div>
         </div>
       )
  }

  return <>{children}</>;
}
