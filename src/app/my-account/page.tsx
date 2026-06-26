
"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { addUserRole } from "@/services/user-service";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Loader2, PlusCircle, CheckCircle, Briefcase, Bike } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Terminal } from "lucide-react";

type Role = 'customer' | 'vendor' | 'rider' | 'admin';

export default function MyAccountPage() {
  const { user, userProfile, loading, roles, reload } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  if (!loading && !user) {
    router.push("/login");
  }

  const handleBecomeRole = async (newRole: Role) => {
    if (!user || !userProfile) return;

    setIsSubmitting(true);
    try {
      await addUserRole(user.uid, newRole);
      toast({
        title: "Role Added!",
        description: `You now have access to the ${newRole} dashboard.`,
      });
      await reload(); // This will refetch roles and update the auth context
      router.push(`/dashboard/${newRole}`);

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: error.message || "Could not update your role. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };


  if (loading || !user || !userProfile) {
    return (
      <div className="container mx-auto px-4 py-8 md:px-6 md:py-16">
        <div className="max-w-2xl mx-auto">
            <Card>
                <CardHeader><Skeleton className="h-8 w-48" /></CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-2/3" />
                </CardContent>
            </Card>
        </div>
      </div>
    );
  }

  const displayName = userProfile.firstName && userProfile.lastName 
    ? `${userProfile.firstName} ${userProfile.lastName}` 
    : user.displayName || "Not set";
    
  const isAdmin = roles?.includes('admin');

  return (
    <div className="container mx-auto px-4 py-8 md:px-6 md:py-16">
      <div className="max-w-2xl mx-auto">
        <div className="space-y-4 mb-12">
            <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">My Account</h1>
            <p className="text-lg text-muted-foreground">Manage your account details and roles.</p>
        </div>

        <Card className="shadow-lg mb-8">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-semibold">Name</p>
              <p className="text-muted-foreground">{displayName}</p>
            </div>
            <div>
              <p className="font-semibold">Email</p>
              <p className="text-muted-foreground">{user.email}</p>
            </div>
             <div>
              <p className="font-semibold">Your Roles</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {roles?.map(r => (
                  <div key={r} className="bg-muted text-muted-foreground px-3 py-1 text-sm font-medium rounded-full capitalize">{r}</div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {!isAdmin && (
            <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Become a Vendor or Rider</CardTitle>
                <CardDescription>
                Expand your capabilities on BloomLocal by adding new roles to your account.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!roles?.includes('vendor') && (
                <Button onClick={() => handleBecomeRole('vendor')} disabled={isSubmitting} className="w-full justify-between h-14" size="lg">
                    <span className="flex items-center gap-2"><Briefcase /> Become a Vendor</span>
                    {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlusCircle className="h-5 w-5"/>}
                </Button>
                )}
                {roles?.includes('vendor') && (
                <div className="flex items-center justify-between h-14 px-6 bg-green-50 text-green-800 border border-green-200 rounded-lg font-medium">
                    <span className="flex items-center gap-2"><CheckCircle /> You are a Vendor</span>
                </div>
                )}

                {!roles?.includes('rider') && (
                <Button onClick={() => handleBecomeRole('rider')} disabled={isSubmitting} className="w-full justify-between h-14" size="lg">
                    <span className="flex items-center gap-2"><Bike /> Become a Rider</span>
                    {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlusCircle className="h-5 w-5"/>}
                </Button>
                )}
                {roles?.includes('rider') && (
                <div className="flex items-center justify-between h-14 px-6 bg-green-50 text-green-800 border border-green-200 rounded-lg font-medium">
                    <span className="flex items-center gap-2"><CheckCircle /> You are a Rider</span>
                </div>
                )}
                <Alert>
                    <Terminal className="h-4 w-4" />
                    <AlertTitle>Heads up!</AlertTitle>
                    <AlertDescription>
                        Adding a new role will give you access to a new dashboard. You can switch between your roles at any time from the header menu.
                    </AlertDescription>
                </Alert>
            </CardContent>
            </Card>
        )}
      </div>
    </div>
  );
}
