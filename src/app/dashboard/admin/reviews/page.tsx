
"use client";

import { useState, useEffect } from "react";
import { getAllReviews, deleteReview, ReviewWithShop } from "@/services/review-service";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, Trash2, UserCircle, Store } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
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
import { useAuth } from "@/hooks/use-auth";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewWithShop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user, userProfile } = useAuth();

  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const allReviews = await getAllReviews();
      setReviews(allReviews);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch reviews.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDeleteReview = async (review: ReviewWithShop) => {
    if (!user || !userProfile) {
        toast({ variant: "destructive", title: "Authentication Error", description: "Could not verify admin user."});
        return;
    }

    try {
      const adminName = `${userProfile.firstName} ${userProfile.lastName}`;
      await deleteReview(review.shopId, review.id, review.rating, user.uid, adminName);
      toast({
        title: "Review Deleted",
        description: "The review has been permanently removed.",
      });
      fetchReviews(); // Refresh the list
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Deletion Failed",
        description: "Could not delete the review. Please try again.",
      });
    }
  };

  return (
    <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Review Moderation</h1>
        <p className="text-muted-foreground">Oversee and manage all customer reviews.</p>
      </header>
      
      <div className="space-y-8">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="shadow-md">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-28" />
                  </div>
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3 mt-2" />
                </CardContent>
                 <CardFooter className="flex justify-between">
                   <Skeleton className="h-4 w-40" />
                   <Skeleton className="h-9 w-24" />
                 </CardFooter>
              </Card>
            ))
          : reviews.map((review) => (
            <Card key={review.id} className="shadow-lg">
              <CardHeader>
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-3">
                    <UserCircle className="h-10 w-10 text-muted-foreground" />
                    <div>
                      <CardTitle className="text-lg">{review.userName}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          "h-5 w-5",
                          review.rating >= star
                            ? "text-yellow-400 fill-yellow-400"
                            : "text-muted-foreground/30"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-foreground italic">"{review.comment}"</p>
              </CardContent>
              <CardFooter className="flex justify-between items-center bg-muted/50 py-3 px-6">
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                    <Store className="h-4 w-4"/>
                    <span>For: <strong>{review.shopName}</strong></span>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete this review and recalculate the shop's average rating.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDeleteReview(review)}>
                        Delete Review
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
        ))}
        {!isLoading && reviews.length === 0 && (
            <div className="text-center py-24 text-muted-foreground border rounded-lg bg-background">
                <h3 className="text-2xl font-headline mb-2">No Reviews Found</h3>
                <p>There are no customer reviews on the platform yet.</p>
            </div>
        )}
      </div>
    </main>
  );
}
