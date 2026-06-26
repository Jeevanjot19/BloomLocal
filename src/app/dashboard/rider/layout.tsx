
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Clock } from "lucide-react";

export default function RiderDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, roles, userProfile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (roles && !roles.includes('rider')) {
        router.push("/"); // Redirect non-riders
      }
    }
  }, [user, loading, roles, router]);

  // This effect handles redirection for incomplete profiles, avoiding render-time redirects.
  useEffect(() => {
    if (!loading && userProfile && roles?.includes('rider')) {
      // Prevents redirect loop if already on the details page.
      if (!userProfile.riderDetailsComplete && pathname !== '/dashboard/rider/details') {
           router.push('/dashboard/rider/details');
      }
    }
  }, [loading, userProfile, roles, router, pathname]);
  

  if (loading || !roles || !userProfile) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!roles.includes('rider')) {
    return (
       <div className="flex h-screen items-center justify-center">
        <p>Redirecting...</p>
      </div>
    )
  }

  // If details are not complete, show a loading message while redirecting.
  if (!userProfile.riderDetailsComplete) {
       // Only show the full details page if we are on the correct path
       if (pathname === '/dashboard/rider/details') {
           return <>{children}</>;
       }
       return (
           <div className="flex h-screen items-center justify-center">
            <p>Redirecting to complete your profile...</p>
           </div>
       );
  }
  
  if (userProfile.riderStatus !== 'approved') {
       return (
         <div className="container mx-auto px-4 py-8 md:px-6 md:py-16">
            <div className="max-w-2xl mx-auto">
                 <Alert variant="default" className="bg-yellow-100/80 border-yellow-300 text-yellow-800 [&>svg]:text-yellow-600">
                    <Clock className="h-4 w-4" />
                    <AlertTitle className="font-semibold">Application Pending</AlertTitle>
                    <AlertDescription>
                        Your rider application is currently under review by an administrator. You will be notified once it's approved.
                    </AlertDescription>
                </Alert>
            </div>
         </div>
       )
  }
  
  return <>{children}</>;
}
