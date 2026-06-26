
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getAllUsers, updateUserRoles, UserProfile } from "@/services/user-service";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";

type Role = 'customer' | 'vendor' | 'rider' | 'admin';
const allPossibleRoles: Role[] = ['customer', 'vendor', 'rider', 'admin'];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user: adminUser, userProfile: adminUserProfile } = useAuth();

  useEffect(() => {
    async function fetchUsers() {
      setIsLoading(true);
      const allUsers = await getAllUsers();
      setUsers(allUsers);
      setIsLoading(false);
    }
    fetchUsers();
  }, []);

  const handleRoleChange = async (targetUser: UserProfile, role: Role, checked: boolean) => {
    if (!adminUser || !adminUserProfile) {
        toast({ variant: "destructive", title: "Authentication Error", description: "Could not verify admin user."});
        return;
    }
    const currentRoles = targetUser.roles;
    let newRoles: Role[];

    if (checked) {
      // Logic for ADDING a role
      if (role === 'admin' && (currentRoles.includes('vendor') || currentRoles.includes('rider'))) {
        toast({ variant: "destructive", title: "Action Forbidden", description: "A vendor or rider cannot also be an admin." });
        return;
      }
      if ((role === 'vendor' || role === 'rider') && currentRoles.includes('admin')) {
        toast({ variant: "destructive", title: "Action Forbidden", description: "An admin cannot also be a vendor or rider." });
        return;
      }
      newRoles = [...currentRoles, role];
    } else {
      // Logic for REMOVING a role
      if (targetUser.uid === adminUser?.uid && role === 'admin') {
        toast({ variant: "destructive", title: "Action Forbidden", description: "You cannot remove your own admin role." });
        return;
      }
      const filteredRoles = currentRoles.filter(r => r !== role);
      newRoles = filteredRoles.length > 0 ? filteredRoles : ['customer'];
    }

    try {
      const adminName = `${adminUserProfile.firstName} ${adminUserProfile.lastName}`;
      await updateUserRoles(targetUser.uid, newRoles, adminUser.uid, adminName);
      setUsers(users.map(u => (u.uid === targetUser.uid ? { ...u, roles: newRoles } : u)));
      toast({
        title: "Roles Updated",
        description: "The user's roles have been successfully changed.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not update the user's roles.",
      });
    }
  };

  return (
      <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
        <header>
          <h1 className="text-3xl font-bold font-headline">User Management</h1>
          <p className="text-muted-foreground">View and manage all users on the platform.</p>
        </header>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>All Users</CardTitle>
            <CardDescription>A list of all registered users on BloomLocal.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Roles</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-10 w-40" /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  users.map(user => (
                    <TableRow key={user.uid}>
                      <TableCell className="font-medium">{user.firstName} {user.lastName}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="flex gap-2">
                              <span className="capitalize">{user.roles.join(', ')}</span>
                              <ChevronDown className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="w-56">
                            {allPossibleRoles.map(role => (
                              <DropdownMenuCheckboxItem
                                key={role}
                                checked={user.roles.includes(role)}
                                onCheckedChange={(checked) => {
                                  handleRoleChange(user, role, checked);
                                }}
                                className="capitalize"
                              >
                                {role}
                              </DropdownMenuCheckboxItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
  );
}
