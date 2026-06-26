

"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { Dispute } from "@/services/dispute-service";
import { onDisputesByVendorId } from "@/services/dispute-client-service";
import { resolveDisputeByUser } from "@/services/dispute-service";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, AlertCircle, User, ShoppingCart, MessageSquare, ExternalLink, Handshake, ShieldHalf } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";


export default function VendorDisputesPage() {
  const { user, loading: authLoading, userProfile } = useAuth();
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchDisputes = (disputesData: Dispute[]) => {
      setDisputes(disputesData);
      setIsLoading(false);
  }

  useEffect(() => {
    if (authLoading || !user) {
      setIsLoading(false);
      return;
    }
  
    setIsLoading(true);
    const unsubscribe = onDisputesByVendorId(user.uid, fetchDisputes, (error) => {
      console.error("Failed to fetch disputes:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch disputes. Please refresh the page.",
      });
      setIsLoading(false);
    });

    return () => unsubscribe(); // Cleanup subscription on component unmount
  
  }, [user, authLoading, toast]);
  
  const handleResolveDispute = async (disputeId: string) => {
      if (!user) return;
      try {
          await resolveDisputeByUser(disputeId, user.uid, 'Vendor');
          toast({
              title: "Dispute Resolved",
              description: "You have marked this dispute as resolved."
          });
          // Real-time listener will update the state automatically
      } catch (error) {
          toast({
              variant: "destructive",
              title: "Failed to Resolve",
              description: "Could not mark the dispute as resolved. Please try again."
          });
      }
  }


  const openDisputes = disputes.filter(d => d.status === 'open' || d.status === 'escalated');
  const closedDisputes = disputes.filter(d => d.status === 'resolved' || d.status === 'resolved_by_user');
  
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


  const DisputeCard = ({ dispute }: { dispute: Dispute }) => (
    <Card className={cn("shadow-md", (dispute.status === 'open' || dispute.status === 'escalated') && "border-destructive/50 ring-2 ring-destructive/20")}>
      <CardHeader>
        <div className="flex justify-between items-start gap-4">
            <div>
                <CardTitle>Dispute for Order #{dispute.orderId.substring(0, 7)}</CardTitle>
                <CardDescription>
                    Reported {formatDistanceToNow(dispute.createdAt, { addSuffix: true })}
                </CardDescription>
            </div>
             {getDisputeStatusBadge(dispute.status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
            <h4 className="font-semibold text-sm">Customer's Reason</h4>
            <p className="text-muted-foreground p-3 bg-muted/50 rounded-md border text-sm">"{dispute.reason}"</p>
        </div>
        
        {dispute.vendorResponse && (
             <div className="space-y-2">
                <h4 className="font-semibold text-sm flex items-center gap-2"><MessageSquare className="h-4 w-4"/> Your Response</h4>
                <p className="text-muted-foreground p-3 bg-blue-50/50 rounded-md border border-blue-200 text-sm">"{dispute.vendorResponse}"</p>
                {dispute.vendorAttachmentUrl && (
                     <Button asChild variant="link" size="sm" className="p-0 h-auto">
                        <Link href={dispute.vendorAttachmentUrl} target="_blank" className="flex items-center gap-2">
                           View Your Attachment <ExternalLink className="h-3 w-3" />
                        </Link>
                    </Button>
                )}
            </div>
        )}

        <Separator />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                    <p className="font-semibold">Customer</p>
                    <p className="text-muted-foreground">{dispute.customerName}</p>
                </div>
            </div>
             <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                 <div>
                    <p className="font-semibold">Order Date</p>
                    <p className="text-muted-foreground">{dispute.order ? format(new Date(dispute.order.createdAt), "PP") : 'N/A'}</p>
                </div>
            </div>
        </div>
        {dispute.status === 'resolved' && dispute.resolutionNotes && (
             <div className="space-y-1 pt-2">
                <h4 className="font-semibold text-sm">Admin Resolution Notes</h4>
                <p className="text-muted-foreground p-3 bg-green-50/50 rounded-md border border-green-200 text-sm">
                    "{dispute.resolutionNotes}"
                </p>
            </div>
        )}
      </CardContent>
       {(dispute.status === 'open' || dispute.status === 'escalated') && (
          <CardFooter className="justify-end gap-2">
             <Button asChild size="sm" variant="outline">
                <Link href={`/dashboard/vendor/disputes/${dispute.id}`}>
                    <MessageSquare className="mr-2 h-4 w-4" /> View Discussion
                </Link>
            </Button>
             <Button size="sm" onClick={() => handleResolveDispute(dispute.id)}>
                <Handshake className="mr-2 h-4 w-4" /> Mark as Resolved
            </Button>
          </CardFooter>
        )}
    </Card>
  );

  const DisputeSkeleton = () => (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-20 w-full" />
        <Separator className="my-4"/>
        <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
        </div>
      </CardContent>
    </Card>
  )

  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Customer Disputes</h1>
        <p className="text-muted-foreground">Review and respond to issues reported by customers.</p>
      </header>

      <div>
        <Accordion type="multiple" defaultValue={["open-disputes", "closed-disputes"]} className="w-full space-y-8">
          <AccordionItem value="open-disputes">
            <AccordionTrigger className="text-2xl font-headline font-bold">Awaiting Your Response ({openDisputes.length})</AccordionTrigger>
            <AccordionContent className="pt-6 space-y-6">
              {isLoading ? Array.from({length: 2}).map((_, i) => <DisputeSkeleton key={i}/>) :
                openDisputes.length > 0 ? openDisputes.map(d => <DisputeCard key={d.id} dispute={d} />) :
                <p className="text-muted-foreground text-center py-10">No new disputes requiring your attention.</p>
              }
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="closed-disputes">
            <AccordionTrigger className="text-2xl font-headline font-bold">Closed Disputes ({closedDisputes.length})</AccordionTrigger>
            <AccordionContent className="pt-6 space-y-6">
              {isLoading ? <DisputeSkeleton/> :
                closedDisputes.length > 0 ? closedDisputes.map(d => <DisputeCard key={d.id} dispute={d} />) :
                <p className="text-muted-foreground text-center py-10">No closed disputes.</p>
              }
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </main>
  );
}
