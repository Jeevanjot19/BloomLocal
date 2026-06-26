
"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { addMessageToDiscussion, updateRefundStatus, markMessagesAsSeen, type Message } from "@/services/discussion-service";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Loader2, Send, User, Briefcase, UserCog, ShieldQuestion, CheckCheck, Paperclip, Image as ImageIcon, X, CircleDollarSign, Check, XCircle } from "lucide-react";
import { ScrollArea } from "../ui/scroll-area";
import { Avatar, AvatarFallback } from "../ui/avatar";
import Image from 'next/image';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import type { Order } from "@/services/order-service";
import { onMessages } from "@/services/discussion-client";

interface DiscussionThreadProps {
  disputeId: string;
  disputeOwnerId: string;
  vendorId: string;
  disputeReason: string;
  customerName: string;
  disputeCreatedAt: Date;
  order?: Order;
}

const messageSchema = z.object({
  messageText: z.string().min(1, "Message cannot be empty."),
});

type MessageFormValues = z.infer<typeof messageSchema>;

export function DiscussionThread({ disputeId, disputeOwnerId, vendorId, disputeReason, customerName, disputeCreatedAt, order }: DiscussionThreadProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const { user, userProfile, roles } = useAuth();
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [isRefundDialogOpen, setIsRefundDialogOpen] = useState(false);

  const form = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: { messageText: "" },
  });

  useEffect(() => {
    if (!disputeId || !user) return;

    const unsubscribe = onMessages(disputeId, (fetchedMessages) => {
      setMessages(fetchedMessages);
      markMessagesAsSeen(disputeId, user.uid);
    });

    return () => unsubscribe();
  }, [disputeId, user]);


  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
        }
    }
  }, [messages]);

  const handleAttachmentUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
        });
        const result = await response.json();
        if (!result.success) {
            throw new Error(result.message || 'File upload failed');
        }
        setAttachmentUrl(result.url);
    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "Upload Failed",
            description: error.message,
        });
    } finally {
        setIsUploading(false);
    }
  }

  const onSubmit = async (values: MessageFormValues) => {
    if (!user || !userProfile || !roles || (!values.messageText && !attachmentUrl)) return;

    let senderRole: Message['senderRole'];
    
    if (user.uid === vendorId) {
      senderRole = 'Vendor';
    } else if (user.uid === disputeOwnerId) {
      senderRole = 'Customer';
    } else if (roles.includes('admin')) {
      senderRole = 'Admin';
    } else {
        toast({ variant: "destructive", title: "Error", description: "You are not authorized to participate in this dispute."});
        return;
    }
    
    try {
      await addMessageToDiscussion(disputeId, {
        senderId: user.uid,
        senderName: `${userProfile.firstName} ${userProfile.lastName}`,
        senderRole: senderRole,
        messageText: values.messageText,
        attachmentUrl: attachmentUrl || undefined,
      });
      form.reset({ messageText: "" });
      setAttachmentUrl(null);
      if(fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error Sending Message",
        description: "Could not send your message. Please try again.",
      });
    }
  };

  const handleRefundStatusUpdate = async (messageId: string, status: 'accepted' | 'declined') => {
    if (!user || !userProfile) return;
    try {
        await updateRefundStatus(disputeId, messageId, status, `${userProfile.firstName} ${userProfile.lastName}`);
        toast({
            title: `Refund ${status}`,
            description: `You have ${status} the refund offer.`
        });
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Action Failed',
            description: 'Could not update the refund status.'
        });
    }
  }
  
  const isVendor = user?.uid === vendorId;
  const isCustomer = user?.uid === disputeOwnerId;
  const isAdmin = roles?.includes('admin');
  const isParticipant = isVendor || isCustomer || isAdmin;


  const getRoleIcon = (role: Message['senderRole']) => {
    switch(role) {
        case 'Customer': return <User className="h-5 w-5" />;
        case 'Vendor': return <Briefcase className="h-5 w-5" />;
        case 'Admin': return <UserCog className="h-5 w-5" />;
        default: return <User className="h-5 w-5" />;
    }
  }

  const initialDisputeMessage: Message = {
    id: 'initial-dispute-message',
    senderId: disputeOwnerId,
    senderName: customerName,
    senderRole: 'Customer',
    messageText: disputeReason,
    timestamp: disputeCreatedAt,
    seen: true,
    messageType: 'text',
  };
  
  const allMessages = [initialDisputeMessage, ...messages];

  return (
    <>
      <div className="flex flex-col h-full">
        <ScrollArea className="flex-grow h-96 p-4 border rounded-md bg-muted/20" ref={scrollAreaRef}>
          <div className="space-y-8">
            {allMessages.map((msg) => {
              const isSender = user?.uid === msg.senderId;

              if (msg.messageType === 'refund_offer') {
                return (
                  <div key={msg.id} className="text-center my-4">
                      <div className="inline-block bg-yellow-100 border border-yellow-300 text-yellow-800 rounded-lg p-4 max-w-sm mx-auto shadow-sm">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <CircleDollarSign className="h-5 w-5" />
                            <h4 className="font-bold">Refund Offer</h4>
                          </div>
                          <p className="text-sm">
                              {msg.senderName} offered a refund of <span className="font-bold">₹{msg.refundAmount?.toFixed(2)}</span>.
                          </p>
                          {msg.refundStatus === 'offered' && isCustomer && (
                            <div className="mt-4 flex justify-center gap-2">
                                <Button size="sm" variant="destructive" onClick={() => handleRefundStatusUpdate(msg.id, 'declined')}>
                                    <XCircle className="mr-2 h-4 w-4"/> Decline
                                </Button>
                                <Button size="sm" onClick={() => handleRefundStatusUpdate(msg.id, 'accepted')}>
                                    <Check className="mr-2 h-4 w-4"/> Accept
                                </Button>
                            </div>
                          )}
                           {msg.refundStatus !== 'offered' && (
                              <p className={cn("mt-2 text-sm font-semibold capitalize", msg.refundStatus === 'accepted' ? 'text-green-600' : 'text-red-600')}>
                                  Offer {msg.refundStatus}
                              </p>
                           )}
                      </div>
                  </div>
                )
              }

              if (msg.messageType === 'refund_status') {
                   return (
                      <div key={msg.id} className="text-center my-2">
                        <p className="text-xs text-muted-foreground italic">{msg.messageText}</p>
                      </div>
                   )
              }


              return (
                msg.id === 'initial-dispute-message' ? (
                   <div key={msg.id} className="flex items-start gap-4">
                      <Avatar className="h-10 w-10 border bg-destructive/10">
                          <AvatarFallback className="bg-transparent text-destructive"><ShieldQuestion className="h-5 w-5"/></AvatarFallback>
                      </Avatar>
                       <div className="max-w-xs md:max-w-md rounded-lg p-3 border-destructive/50 bg-destructive/10 border">
                          <p className="font-bold text-sm mb-1 text-destructive">Dispute Reason from {msg.senderName}</p>
                          <p className="text-sm whitespace-pre-wrap text-destructive/90">"{msg.messageText}"</p>
                          <p className="text-xs mt-2 text-muted-foreground">
                            {format(new Date(msg.timestamp), "p, MMM d")}
                          </p>
                      </div>
                  </div>
                ) : (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex items-end gap-3",
                      isSender ? "justify-end" : "justify-start"
                    )}
                  >
                    {!isSender && (
                       <Avatar className="h-10 w-10 border">
                          <AvatarFallback>{getRoleIcon(msg.senderRole)}</AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={cn(
                        "max-w-xs md:max-w-md rounded-lg flex flex-col",
                        isSender
                          ? "bg-primary text-primary-foreground rounded-br-none"
                          : "bg-background border rounded-bl-none"
                      )}
                    >
                       <div className="p-3">
                          <p className="font-bold text-sm mb-1">{msg.senderName} <span className="font-normal opacity-70">({msg.senderRole})</span></p>
                          {msg.messageText && <p className="text-sm whitespace-pre-wrap">{msg.messageText}</p>}
                      </div>
                      {msg.attachmentUrl && (
                          <div className="p-1">
                              <Image src={msg.attachmentUrl} alt="Attachment" width={300} height={300} className="rounded-md object-cover"/>
                          </div>
                      )}
                      <p className={cn("text-xs mt-1 self-end px-3 pb-1", isSender ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                        {format(new Date(msg.timestamp), "p")}
                      </p>
                    </div>
                     {isSender && (
                       <Avatar className="h-10 w-10 border">
                          <AvatarFallback>{getRoleIcon(msg.senderRole)}</AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                )
              );
            })}
            {messages.length > 0 && messages[messages.length - 1].seen && user?.uid === messages[messages.length - 1].senderId && (
                  <div className="flex justify-end pr-14">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <CheckCheck className="h-4 w-4 text-blue-500" />
                          Seen
                      </p>
                  </div>
             )}
          </div>
        </ScrollArea>
        
        {isParticipant && (
          <>
              {attachmentUrl && (
                  <div className="mt-2 p-2 border rounded-md flex items-center justify-between bg-muted/50">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <ImageIcon className="h-4 w-4" />
                          <span>Image attached</span>
                      </div>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {setAttachmentUrl(null); if(fileInputRef.current) fileInputRef.current.value = "";}}>
                          <X className="h-4 w-4"/>
                      </Button>
                  </div>
              )}
              <div className="mt-4 flex items-start gap-4">
                  {isVendor && (
                     <Button variant="outline" size="icon" type="button" onClick={() => setIsRefundDialogOpen(true)}>
                        <CircleDollarSign className="h-4 w-4" />
                    </Button>
                  )}
                  <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-grow flex items-start gap-2">
                        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleAttachmentUpload} className="hidden" />
                        <Button variant="outline" size="icon" type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                            {isUploading ? <Loader2 className="h-4 w-4 animate-spin"/> : <Paperclip className="h-4 w-4" />}
                        </Button>
                        <FormField
                        control={form.control}
                        name="messageText"
                        render={({ field }) => (
                            <FormItem className="flex-grow">
                            <FormControl>
                                <Textarea
                                placeholder={isAdmin ? "Add an admin note to the discussion..." : "Type your message..."}
                                className="min-h-[50px] resize-none"
                                onKeyDown={(e) => {
                                    if(e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        form.handleSubmit(onSubmit)();
                                    }
                                }}
                                {...field}
                                />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <Button type="submit" disabled={form.formState.isSubmitting || (!form.getValues("messageText") && !attachmentUrl)} size="icon">
                        {form.formState.isSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                        </Button>
                    </form>
                  </Form>
              </div>
          </>
        )}
      </div>

      <RefundDialog 
        isOpen={isRefundDialogOpen} 
        onOpenChange={setIsRefundDialogOpen}
        disputeId={disputeId}
        orderTotal={order?.totalAmount || 0}
        userProfile={userProfile}
      />
    </>
  );
}


interface RefundDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    disputeId: string;
    orderTotal: number;
    userProfile: any;
}

function RefundDialog({ isOpen, onOpenChange, disputeId, orderTotal, userProfile }: RefundDialogProps) {
    const [refundType, setRefundType] = useState<'full' | 'partial'>('full');
    const [partialAmount, setPartialAmount] = useState<number | string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    const handleProposeRefund = async () => {
        setIsSubmitting(true);
        const amount = refundType === 'full' ? orderTotal : Number(partialAmount);
        
        if (refundType === 'partial' && (isNaN(amount) || amount <= 0 || amount > orderTotal)) {
            toast({
                variant: 'destructive',
                title: 'Invalid Amount',
                description: `Please enter a valid amount between ₹0.01 and ₹${orderTotal.toFixed(2)}.`
            });
            setIsSubmitting(false);
            return;
        }

        try {
            await addMessageToDiscussion(disputeId, {
                senderId: userProfile.uid,
                senderName: `${userProfile.firstName} ${userProfile.lastName}`,
                senderRole: 'Vendor',
                messageText: `Offered a refund of ₹${amount.toFixed(2)}.`,
                messageType: 'refund_offer',
                refundAmount: amount,
                refundStatus: 'offered',
            });
            toast({
                title: 'Refund Proposed',
                description: 'The customer has been notified of your offer.'
            });
            onOpenChange(false);
            setPartialAmount('');
            setRefundType('full');
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Failed to Propose Refund',
                description: 'There was an error sending the refund offer.'
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Propose a Refund</DialogTitle>
                    <DialogDescription>
                        Offer a full or partial refund to resolve this dispute. The customer will need to accept it.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <RadioGroup value={refundType} onValueChange={(value: 'full' | 'partial') => setRefundType(value)}>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="full" id="r-full" />
                            <Label htmlFor="r-full" className="flex-1 cursor-pointer">Full Refund ({`₹${orderTotal.toFixed(2)}`})</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="partial" id="r-partial" />
                             <Label htmlFor="r-partial" className="flex-1 cursor-pointer">Partial Refund</Label>
                        </div>
                    </RadioGroup>
                    {refundType === 'partial' && (
                        <div className="pl-6 pt-2">
                            <Label htmlFor="partial-amount">Refund Amount</Label>
                            <Input
                                id="partial-amount"
                                type="number"
                                placeholder="e.g., 150.00"
                                value={partialAmount}
                                onChange={e => setPartialAmount(e.target.value)}
                                className="mt-1"
                            />
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleProposeRefund} disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Propose Refund
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

    