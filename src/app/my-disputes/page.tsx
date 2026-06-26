
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import type { Dispute } from "@/services/dispute-service";
import { getDisputesByUserId, escalateDispute, resolveDisputeByUser } from "@/services/dispute-service";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { format, formatDistanceToNow } from "date-fns";
import { ShieldAlert, MessageSquare, ShieldHalf, Handshake, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { DiscussionThread } from "@/components/common/DiscussionThread";


const getDisputeStatusBadge = (status: Dispute['status']) => {
    switch (status) {
        case 'open':
            return <Badge variant='destructive'><MessageSquare className="mr-2 h-4 w-4" />Vendor Reviewing</Badge>
        case 'escalated':
            return <Badge variant='destructive' className="bg-purple-600 hover:bg-purple-700 text-white"><ShieldHalf className="mr-2 h-4 w-4" />Admin Review</Badge>
        case 'resolved':
            return <Badge variant='default'><CheckCircle2 className="mr-2 h-4 w-4" />Resolved</Badge>;
        case 'resolved_by_user':
             return <Badge variant='default' className="bg-blue-600 hover:bg-blue-700"><CheckCircle2 className="mr-2 h-4 w-4" />You Resolved</Badge>;
        default:
             return <Badge variant='secondary'>{status}</Badge>;
    }
}


export default function MyDisputesPage() {
  const { user, loading: authLoading } = useAuth();
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const fetchDisputes = async () => {
    if (user) {
      setIsLoading(true);
      const userDisputes = await getDisputesByUserId(user.uid);
      setDisputes(userDisputes);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!authLoading && user) {
        fetchDisputes();
    }
  }, [user, authLoading]);
  
  const handleEscalateDispute = async (disputeId: string) => {
    try {
      await escalateDispute(disputeId);
      toast({
        title: "Dispute Escalated",
        description: "Your dispute has been escalated to an administrator for review.",
      });
      fetchDisputes(); // Refresh the data
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Escalation Failed",
        description: "Could not escalate the dispute. Please try again later.",
      });
    }
  };

  const handleResolveDispute = async (disputeId: string) => {
    if (!user) return;
    try {
        await resolveDisputeByUser(disputeId, user.uid, 'Customer');
        toast({
            title: "Dispute Resolved",
            description: "You have marked this dispute as resolved.",
        });
        fetchDisputes();
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Resolution Failed",
            description: "Could not resolve the dispute. Please try again.",
        });
    }
  };

  const DisputeSkeleton = () => (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex justify-between">
          <Skeleton className="h-6 w-3/5" />
          <Skeleton className="h-6 w-1/4" />
        </div>
        <Skeleton className="h-4 w-2/5 mt-2" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-10 w-full" />
      </CardContent>
      <CardFooter>
        <Skeleton className="h-10 w-full" />
      </CardFooter>
    </Card>
  );

  const openDisputes = disputes.filter(d => d.status === 'open' || d.status === 'escalated');
  const resolvedDisputes = disputes.filter(d => d.status === 'resolved' || d.status === 'resolved_by_user');

  return (
    <div className="container mx-auto px-4 py-8 md:px-6 md:py-16">
      <div className="space-y-4 mb-12">
        <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">My Disputes</h1>
        <p className="text-lg text-muted-foreground max-w-3xl">
          Manage and track issues with your orders.
        </p>
      </div>

      <Accordion type="multiple" defaultValue={["open-disputes"]} className="w-full space-y-8">
          <AccordionItem value="open-disputes">
            <AccordionTrigger className="text-2xl font-headline font-bold">Open Disputes ({openDisputes.length})</AccordionTrigger>
            <AccordionContent className="pt-6 space-y-6">
                {isLoading ? <DisputeSkeleton /> : openDisputes.length > 0 ? (
                    openDisputes.map(dispute => (
                        <Card key={dispute.id} className="shadow-lg animate-in fade-in duration-500 overflow-hidden">
                             <CardHeader>
                                <div className="flex justify-between items-start gap-4">
                                    <div>
                                        <CardTitle className="font-headline">Dispute for Order #{dispute.orderId.substring(0, 7)}</CardTitle>
                                        <CardDescription>Filed {formatDistanceToNow(dispute.createdAt, { addSuffix: true })}</CardDescription>
                                    </div>
                                    {getDisputeStatusBadge(dispute.status)}
                                </div>
                             </CardHeader>
                             <CardContent>
                                 <Accordion type="single" collapsible>
                                    <AccordionItem value="discussion">
                                        <AccordionTrigger className="py-2 px-4 rounded-md border text-sm font-semibold">
                                            <MessageSquare className="mr-2 h-4 w-4"/> View Discussion
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-4">
                                            <DiscussionThread
                                                disputeId={dispute.id}
                                                disputeOwnerId={dispute.userId}
                                                vendorId={dispute.vendorId}
                                                disputeReason={dispute.reason}
                                                customerName={dispute.customerName}
                                                disputeCreatedAt={dispute.createdAt}
                                                order={dispute.order}
                                            />
                                        </AccordionContent>
                                    </AccordionItem>
                                 </Accordion>
                             </CardContent>
                             <CardFooter className="flex flex-col sm:flex-row gap-2 justify-end">
                                <Button size="sm" variant="outline" onClick={() => handleResolveDispute(dispute.id)}>
                                    <Handshake className="mr-2 h-4 w-4" /> Mark as Resolved
                                </Button>
                                {dispute.status === 'open' && (
                                    <Button size="sm" variant="secondary" onClick={() => handleEscalateDispute(dispute.id)}>
                                        <ShieldHalf className="mr-2 h-4 w-4" /> Escalate to Admin
                                    </Button>
                                )}
                             </CardFooter>
                        </Card>
                    ))
                ) : (
                    <div className="text-center py-16 text-muted-foreground border rounded-lg bg-muted/20">
                        <p>You have no open disputes.</p>
                    </div>
                )}
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="resolved-disputes">
            <AccordionTrigger className="text-2xl font-headline font-bold">Resolved Disputes ({resolvedDisputes.length})</AccordionTrigger>
            <AccordionContent className="pt-6 space-y-6">
                 {isLoading ? <DisputeSkeleton /> : resolvedDisputes.length > 0 ? (
                    resolvedDisputes.map(dispute => (
                        <Card key={dispute.id} className="shadow-md animate-in fade-in duration-500">
                             <CardHeader>
                                <div className="flex justify-between items-start gap-4">
                                    <div>
                                        <CardTitle className="font-headline">Dispute for Order #{dispute.orderId.substring(0, 7)}</CardTitle>
                                        <CardDescription>Resolved {formatDistanceToNow(dispute.resolvedAt || dispute.createdAt, { addSuffix: true })}</CardDescription>
                                    </div>
                                    {getDisputeStatusBadge(dispute.status)}
                                </div>
                             </CardHeader>
                             <CardContent>
                                <p className="text-sm text-muted-foreground italic">This dispute has been closed.</p>
                             </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="text-center py-16 text-muted-foreground border rounded-lg bg-muted/20">
                        <p>You have no resolved disputes.</p>
                    </div>
                )}
            </AccordionContent>
          </AccordionItem>
      </Accordion>
    </div>
  );
}
