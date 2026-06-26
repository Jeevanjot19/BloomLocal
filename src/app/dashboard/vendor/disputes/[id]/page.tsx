
"use client";

import { useState, useEffect, use } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getDisputeById, type Dispute } from "@/services/dispute-service";
import { notFound, useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, AlertCircle, User, ShoppingCart, Calendar, ArrowLeft, ShieldCheck, ShieldHalf, Handshake } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { DiscussionThread } from "@/components/common/DiscussionThread";
import type { Order } from "@/services/order-service";

const DisputeDetailSkeleton = () => (
    <div className="space-y-8 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-48 mb-12" />
        <Card>
            <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
            <CardContent className="space-y-4">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-5/6" />
            </CardContent>
        </Card>
        <Card>
            <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
            <CardContent className="space-y-4">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-5/6" />
            </CardContent>
        </Card>
        <Card>
             <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
             <CardContent><Skeleton className="h-96 w-full" /></CardContent>
        </Card>
    </div>
)

const getDisputeStatusBadge = (status: Dispute['status']) => {
    switch (status) {
        case 'open':
            return <Badge variant='destructive'><AlertCircle className="mr-2 h-4 w-4" />Under Review</Badge>
        case 'escalated':
            return <Badge variant='destructive' className="bg-purple-600 hover:bg-purple-700 text-white"><ShieldHalf className="mr-2 h-4 w-4" />Escalated to Admin</Badge>
        case 'resolved':
            return <Badge variant='default'><CheckCircle2 className="mr-2 h-4 w-4" />Resolved by Admin</Badge>
        case 'resolved_by_user':
            return <Badge variant='default' className="bg-blue-600 hover:bg-blue-700"><Handshake className="mr-2 h-4 w-4" />Resolved</Badge>
        default:
             return <Badge variant='secondary'>{status}</Badge>
    }
}


export default function DisputeDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const { user, loading: authLoading, activeRole } = useAuth();
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
        router.push('/login');
        return;
    }

    async function fetchDispute() {
      setIsLoading(true);
      const disputeData = await getDisputeById(params.id);

      if (!disputeData) {
        return notFound();
      }
      
      // Security Check: Ensure the logged-in user is an admin or the vendor for this dispute.
      const isVendor = user.uid === disputeData.vendorId;
      const isAdmin = activeRole === 'admin';
      
      if (!isVendor && !isAdmin) {
          router.push('/'); // Redirect unauthorized users
          return;
      }

      setDispute(disputeData);
      setIsLoading(false);
    }

    fetchDispute();
  }, [params.id, user, authLoading, router, activeRole]);

  if (isLoading || !dispute) {
    return (
        <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
            <DisputeDetailSkeleton />
        </main>
    );
  }
  
  const backLink = activeRole === 'admin' ? '/dashboard/admin/disputes' : '/dashboard/vendor/disputes';

  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
       <div className="max-w-4xl mx-auto w-full space-y-8">
            <div>
                <Button variant="ghost" asChild className="mb-6">
                    <Link href={backLink}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to All Disputes
                    </Link>
                </Button>
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold font-headline">Dispute Details</h1>
                        <p className="text-muted-foreground">Reviewing complaint for Order #{dispute.orderId.substring(0,7)}</p>
                    </div>
                    {getDisputeStatusBadge(dispute.status)}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                 <Card className="shadow-md">
                    <CardHeader>
                        <CardTitle>Complaint Info</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-1">
                            <h4 className="font-semibold text-sm">Customer's Reason</h4>
                            <p className="text-muted-foreground p-3 bg-muted/50 rounded-md border text-sm">"{dispute.reason}"</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">Filed on {format(dispute.createdAt, "PP")}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="shadow-md">
                    <CardHeader>
                        <CardTitle>Order Information</CardTitle>
                        <CardDescription>Order ID: {dispute.orderId}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                        <div className="flex items-start justify-between">
                            <span className="font-semibold">Customer</span>
                            <span className="text-muted-foreground text-right">{dispute.customerName}</span>
                        </div>
                         {activeRole === 'admin' && (
                             <div className="flex items-start justify-between">
                                <span className="font-semibold">Vendor</span>
                                <span className="text-muted-foreground text-right">{dispute.shopName}</span>
                            </div>
                         )}
                        <div className="flex items-start justify-between">
                            <span className="font-semibold">Order Date</span>
                            <span className="text-muted-foreground text-right">{dispute.order ? format(new Date(dispute.order.createdAt), "PP") : 'N/A'}</span>
                        </div>
                        <div className="flex items-start justify-between">
                            <span className="font-semibold">Total Amount</span>
                            <span className="text-muted-foreground text-right">₹{dispute.order?.totalAmount.toFixed(2) || 'N/A'}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
           

            <Card className="shadow-md">
                <CardHeader>
                    <CardTitle>Discussion Thread</CardTitle>
                    <CardDescription>
                        {activeRole === 'admin' 
                            ? 'Mediate the discussion between customer and vendor.'
                            : 'Direct chat with the customer to resolve this issue.'
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <DiscussionThread
                        disputeId={dispute.id}
                        disputeOwnerId={dispute.userId}
                        vendorId={dispute.vendorId}
                        disputeReason={dispute.reason}
                        customerName={dispute.customerName}
                        disputeCreatedAt={dispute.createdAt}
                        order={dispute.order}
                    />
                </CardContent>
            </Card>
        </div>
    </main>
  );
}
