

"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { Dispute } from "@/services/dispute-service";
import { getAllDisputes, resolveDispute } from "@/services/dispute-service";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, AlertCircle, User, Store, ShoppingCart, MessageSquare, Paperclip, ExternalLink, ShieldHalf, Handshake } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// A new component to manage the state of the resolution dialog internally
const ResolveDisputeDialog = ({ dispute, onResolved }: { dispute: Dispute, onResolved: () => void}) => {
  const [resolutionNotes, setResolutionNotes] = useState("");
  const { user, userProfile } = useAuth();
  const { toast } = useToast();

  const handleResolveDispute = async () => {
    if (!user || !userProfile || !resolutionNotes) return;
    
    try {
      await resolveDispute(dispute.id, resolutionNotes, user.uid, `${userProfile.firstName} ${userProfile.lastName}`);
      toast({ title: "Dispute Resolved", description: "The dispute has been marked as resolved." });
      onResolved(); // Call the passed-in refresh function
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Could not resolve dispute." });
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>Resolve Dispute</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Resolve Dispute</AlertDialogTitle>
          <AlertDialogDescription>
            Add your resolution notes below. This action will mark the dispute as 'resolved'.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid w-full gap-2">
            <Label htmlFor="resolution-notes">Resolution Notes</Label>
            <Textarea 
                id="resolution-notes"
                placeholder="e.g., 'Contacted vendor and issued a partial refund for the damaged items.'" 
                value={resolutionNotes}
                onChange={e => setResolutionNotes(e.target.value)}
                className="min-h-32"
            />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleResolveDispute} disabled={!resolutionNotes}>Confirm Resolution</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const getStatusBadge = (status: Dispute['status']) => {
    switch (status) {
        case 'open':
            return <Badge variant='destructive'><AlertCircle className="mr-2 h-4 w-4" />Under Vendor Review</Badge>
        case 'escalated':
            return <Badge variant='destructive' className="bg-purple-600 hover:bg-purple-700 text-white"><ShieldHalf className="mr-2 h-4 w-4" />Escalated to Admin</Badge>
        case 'resolved':
            return <Badge variant='default'><CheckCircle2 className="mr-2 h-4 w-4" />Resolved by Admin</Badge>
        case 'resolved_by_user':
             return <Badge variant='default' className="bg-blue-600 hover:bg-blue-700"><Handshake className="mr-2 h-4 w-4" />Resolved by User</Badge>
        default:
             return <Badge variant='secondary'>{status}</Badge>
    }
}


export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDisputes = async () => {
    setIsLoading(true);
    const disputesData = await getAllDisputes();
    // Admins only see escalated or resolved disputes
    setDisputes(disputesData.filter(d => d.status === 'escalated' || d.status === 'resolved' || d.status === 'resolved_by_user'));
    setIsLoading(false);
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const escalatedDisputes = disputes.filter(d => d.status === 'escalated');
  const resolvedDisputes = disputes.filter(d => d.status === 'resolved' || d.status === 'resolved_by_user');

  const DisputeCard = ({ dispute, isEscalated }: { dispute: Dispute, isEscalated?: boolean }) => (
    <Card className={cn("shadow-lg", isEscalated && "border-purple-500 ring-2 ring-purple-500/50")}>
      <CardHeader>
        <div className="flex justify-between items-start gap-4">
            <div>
                <CardTitle>Dispute for Order #{dispute.orderId.substring(0, 7)}</CardTitle>
                <CardDescription>
                    Reported {formatDistanceToNow(dispute.createdAt, { addSuffix: true })}
                </CardDescription>
            </div>
            {getStatusBadge(dispute.status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
            <h4 className="font-semibold text-sm">Customer's Reason</h4>
            <p className="text-muted-foreground p-3 bg-muted/50 rounded-md border text-sm">"{dispute.reason}"</p>
        </div>

        {dispute.vendorResponse && (
            <div className="space-y-2">
                <h4 className="font-semibold text-sm flex items-center gap-2"><MessageSquare className="h-4 w-4"/> Vendor's Response</h4>
                <p className="text-muted-foreground p-3 bg-blue-50/50 rounded-md border border-blue-200 text-sm">"{dispute.vendorResponse}"</p>
                {dispute.vendorAttachmentUrl && (
                     <Button asChild variant="link" size="sm" className="p-0 h-auto">
                        <Link href={dispute.vendorAttachmentUrl} target="_blank" className="flex items-center gap-2">
                            <Paperclip className="h-4 w-4" /> View Vendor Attachment <ExternalLink className="h-3 w-3" />
                        </Link>
                    </Button>
                )}
            </div>
        )}

        <Separator />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                    <p className="font-semibold">Customer</p>
                    <p className="text-muted-foreground">{dispute.customerName || 'Anonymous'}</p>
                </div>
            </div>
             <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-muted-foreground" />
                 <div>
                    <p className="font-semibold">Vendor</p>
                    <p className="text-muted-foreground">{dispute.shopName || 'N/A'}</p>
                </div>
            </div>
             <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                 <div>
                    <p className="font-semibold">Order Date</p>
                    <p className="text-muted-foreground">{dispute.order ? format(dispute.order.createdAt, "PP") : 'N/A'}</p>
                </div>
            </div>
        </div>
        {dispute.status === 'resolved' && dispute.resolutionNotes && (
             <div className="space-y-1 pt-2">
                <h4 className="font-semibold text-sm">Resolution Notes</h4>
                <p className="text-muted-foreground p-3 bg-green-50/50 rounded-md border border-green-200 text-sm">
                    "{dispute.resolutionNotes}"
                </p>
            </div>
        )}
      </CardContent>
      <CardFooter className="justify-end gap-2">
         <Button asChild size="sm" variant="outline">
            <Link href={`/dashboard/vendor/disputes/${dispute.id}`}>
                <MessageSquare className="mr-2 h-4 w-4" /> View Discussion
            </Link>
        </Button>
        {dispute.status === 'escalated' && (
             <ResolveDisputeDialog dispute={dispute} onResolved={fetchDisputes} />
        )}
      </CardFooter>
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
        <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
        </div>
      </CardContent>
       <CardFooter className="justify-end">
           <Skeleton className="h-10 w-28" />
       </CardFooter>
    </Card>
  )

  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Dispute Management</h1>
        <p className="text-muted-foreground">Mediate and resolve issues between customers and vendors.</p>
      </header>

      <div>
        <Accordion type="multiple" defaultValue={["escalated-disputes", "resolved-disputes"]} className="w-full space-y-8">
          <AccordionItem value="escalated-disputes">
            <AccordionTrigger className="text-2xl font-headline font-bold text-purple-600">Escalated to Admin ({escalatedDisputes.length})</AccordionTrigger>
            <AccordionContent className="pt-6 space-y-6">
              {isLoading ? Array.from({length: 1}).map((_, i) => <DisputeSkeleton key={i}/>) :
                escalatedDisputes.length > 0 ? escalatedDisputes.map(d => <DisputeCard key={d.id} dispute={d} isEscalated={true}/>) :
                <p className="text-muted-foreground text-center py-10">No disputes have been escalated.</p>
              }
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="resolved-disputes">
            <AccordionTrigger className="text-2xl font-headline font-bold">Resolved Disputes ({resolvedDisputes.length})</AccordionTrigger>
            <AccordionContent className="pt-6 space-y-6">
              {isLoading ? <DisputeSkeleton/> :
                resolvedDisputes.length > 0 ? resolvedDisputes.map(d => <DisputeCard key={d.id} dispute={d} />) :
                <p className="text-muted-foreground text-center py-10">No resolved disputes.</p>
              }
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </main>
  );
}
