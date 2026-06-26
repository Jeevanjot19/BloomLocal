
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { UserProfile, getAllUsers, updateRiderStatus } from "@/services/user-service";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, CheckCircle, XCircle, Clock, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import Link from "next/link";

const getStatusAppearance = (status?: UserProfile['riderStatus']) => {
  switch (status) {
    case 'approved':
      return { variant: "default", className: "bg-green-600 hover:bg-green-700", text: "Approved", icon: <CheckCircle className="mr-2 h-4 w-4" /> };
    case 'pending':
      return { variant: "secondary", className: "bg-yellow-500 hover:bg-yellow-600 text-white", text: "Pending", icon: <Clock className="mr-2 h-4 w-4" /> };
    case 'rejected':
      return { variant: "destructive", text: "Rejected", icon: <XCircle className="mr-2 h-4 w-4" /> };
    default:
      return { variant: "secondary", text: "N/A", icon: <Clock className="mr-2 h-4 w-4" /> };
  }
};

export default function AdminRidersPage() {
  const [riders, setRiders] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user, userProfile } = useAuth();

  const fetchRiders = async () => {
    setIsLoading(true);
    const allUsers = await getAllUsers();
    setRiders(allUsers.filter(u => u.roles.includes('rider')));
    setIsLoading(false);
  };

  useEffect(() => {
    fetchRiders();
  }, []);

  const handleStatusChange = async (riderId: string, status: 'approved' | 'rejected') => {
    if (!user || !userProfile) {
      toast({ variant: "destructive", title: "Authentication Error", description: "Could not verify admin user." });
      return;
    }
    
    try {
      const adminName = `${userProfile.firstName} ${userProfile.lastName}`;
      await updateRiderStatus(riderId, status, user.uid, adminName);
      toast({
        title: "Rider Status Updated",
        description: `The rider has been set to ${status}.`,
      });
      fetchRiders(); // Refresh the list
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not update the rider's status.",
      });
    }
  };

  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Rider Management</h1>
        <p className="text-muted-foreground">Approve and manage riders on the platform.</p>
      </header>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Rider Applications</CardTitle>
          <CardDescription>A list of all users who have registered as riders.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : (
                riders.map(rider => {
                  const status = getStatusAppearance(rider.riderStatus);
                  return (
                    <TableRow key={rider.uid}>
                      <TableCell className="font-medium">{rider.firstName} {rider.lastName}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                            <span>{rider.email}</span>
                            <span className="text-muted-foreground">{rider.contactNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{rider.address}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-2">
                            {rider.idProofUrl ? <Button asChild variant="link" size="sm" className="p-0 h-auto justify-start"><Link href={rider.idProofUrl} target="_blank">ID Proof <ExternalLink className="ml-2 h-3 w-3"/></Link></Button> : <span className="text-muted-foreground text-xs">N/A</span>}
                            {rider.licenseUrl ? <Button asChild variant="link" size="sm" className="p-0 h-auto justify-start"><Link href={rider.licenseUrl} target="_blank">License <ExternalLink className="ml-2 h-3 w-3"/></Link></Button> : <span className="text-muted-foreground text-xs">N/A</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant} className={cn("capitalize", status.className)}>
                          {status.icon}
                          {status.text}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {rider.riderDetailsComplete && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-5 w-5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Manage Rider</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onSelect={() => handleStatusChange(rider.uid, 'approved')} disabled={rider.riderStatus === 'approved'}>
                                <CheckCircle className="mr-2 h-4 w-4" /> Approve
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleStatusChange(rider.uid, 'rejected')} disabled={rider.riderStatus === 'rejected'} className="text-destructive focus:text-destructive">
                                <XCircle className="mr-2 h-4 w-4" /> Reject
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
