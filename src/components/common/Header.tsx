
"use client";

import Link from "next/link";
import { Flower2, Menu, ShoppingCart, LogOut, LayoutDashboard, User, Briefcase, Bike, UserCog, ChevronDown, Check, Bell, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from 'next/navigation';
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import React from "react";
import { useCart } from "@/hooks/use-cart";
import { CartSheet } from "./CartSheet";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { NotificationPanel } from "./NotificationPanel";

const baseNavLinks = [
  { href: "/shops", label: "Find Shops" },
  { href: "/ai-assistant", label: "AI Assistant" },
  { href: "/my-orders", label: "My Orders" },
  { href: "/my-disputes", label: "My Disputes" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, userProfile, loading, roles, activeRole, switchRole, reload } = useAuth();
  const { cartItemCount } = useCart();
  const { toast } = useToast();
  const [isCartOpen, setIsCartOpen] = React.useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      await reload();
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      router.push('/');
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Logout Failed",
        description: "There was an error logging you out. Please try again.",
      });
    }
  };

  const handleSwitchRole = (newRole: 'customer' | 'vendor' | 'rider' | 'admin') => {
    switchRole(newRole);
    if (newRole === 'vendor' || newRole === 'rider' || newRole === 'admin') {
      router.push(`/dashboard/${newRole}`);
    } else {
      router.push('/');
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <UserCog className="h-4 w-4" />;
      case 'vendor': return <Briefcase className="h-4 w-4" />;
      case 'rider': return <Bike className="h-4 w-4" />;
      default: return <User className="h-4 w-4" />;
    }
  };
  
  const getUserInitials = (name: string) => {
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  const hasDashboardAccess = roles?.some(r => ['admin', 'vendor', 'rider'].includes(r));
  
  const navLinks = [...baseNavLinks];
  if (hasDashboardAccess && activeRole) {
    navLinks.push({ href: `/dashboard/${activeRole}`, label: "Dashboard" });
  }

  const RoleSwitcher = () => {
    if (loading || !roles || !activeRole || roles.length <= 1) {
      return null;
    }
    return (
       <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="capitalize">
            {getRoleIcon(activeRole)}
            <span className="mx-2 hidden sm:inline">{activeRole}</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Switch Role</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {roles.map(role => (
            <DropdownMenuItem key={role} onSelect={() => handleSwitchRole(role)} className="capitalize">
               <div className={cn("w-5", activeRole === role ? "opacity-100" : "opacity-0")}><Check className="h-4 w-4"/></div>
               {getRoleIcon(role)}
              <span className="ml-2">{role}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center">
        <div className="mr-4 hidden md:flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <Flower2 className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block font-headline text-lg">
              BloomLocal
            </span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            {navLinks.map((link) => (
              (user || (link.href !== '/my-orders' && link.href !== '/my-account' && link.href !== '/my-disputes')) &&
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "transition-colors hover:text-foreground/80",
                  pathname.startsWith(link.href) ? "text-foreground font-semibold" : "text-foreground/60"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        
        <div className="flex flex-1 items-center justify-start md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="pr-0 pt-12">
              <nav className="flex flex-col gap-6 text-lg">
                <SheetClose asChild>
                   <Link href="/" className="flex items-center space-x-2 mb-4">
                      <Flower2 className="h-6 w-6 text-primary" />
                      <span className="font-bold font-headline">BloomLocal</span>
                    </Link>
                </SheetClose>
                {navLinks.map((link) => (
                    (user || (link.href !== '/my-orders' && link.href !== `/dashboard/${activeRole}` && link.href !== '/my-disputes')) &&
                    <SheetClose asChild key={link.href}>
                        <Link
                            href={link.href}
                            className={cn(
                                "transition-colors hover:text-foreground/80",
                                pathname.startsWith(link.href) ? "text-foreground font-semibold" : "text-foreground/60"
                            )}
                        >
                            {link.label}
                        </Link>
                    </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        <div className="flex flex-1 items-center justify-center md:justify-end space-x-2">
            <Link href="/" className="flex items-center space-x-2 md:hidden">
                <Flower2 className="h-6 w-6 text-primary" />
                <span className="font-bold font-headline">BloomLocal</span>
            </Link>
        </div>

        <div className="flex items-center justify-end space-x-2 md:space-x-4">
          <nav className="flex items-center space-x-1">
            <RoleSwitcher />
            {user && <NotificationPanel />}
            <CartSheet open={isCartOpen} onOpenChange={setIsCartOpen} />
            <Button variant="ghost" size="icon" onClick={() => setIsCartOpen(true)} className="relative">
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">
                      {cartItemCount}
                    </Badge>
                )}
                <span className="sr-only">Cart</span>
            </Button>
            
            <div className="flex items-center">
              {!loading && user ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                         <Avatar className="h-8 w-8">
                           <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                           <AvatarFallback>{getUserInitials(userProfile?.firstName || user.email || 'U')}</AvatarFallback>
                         </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel className="font-normal">
                        <div className="flex flex-col space-y-1">
                           <p className="text-sm font-medium leading-none">{userProfile?.firstName ? `${userProfile.firstName} ${userProfile.lastName}` : (user.displayName || 'User')}</p>
                           <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                       <DropdownMenuItem onSelect={() => router.push('/my-account')}>
                        <User className="mr-2 h-4 w-4" />
                        <span>My Account</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={handleLogout} className="text-destructive focus:text-destructive">
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Logout</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
              ) : !loading ? (
                <div className="hidden md:flex items-center space-x-1">
                  <Button asChild size="sm" variant="ghost">
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href="/register">Register</Link>
                  </Button>
                </div>
              ) : null }
               {!loading && !user && (
                 <div className="md:hidden">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <User className="h-5 w-5"/>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                           <DropdownMenuItem onSelect={() => router.push('/login')}>Login</DropdownMenuItem>
                           <DropdownMenuItem onSelect={() => router.push('/register')}>Register</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
               )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
