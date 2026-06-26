
"use client";

import { Review } from "@/services/review-service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, UserCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface ReviewsListProps {
  reviews: Review[];
}

export function ReviewsList({ reviews }: ReviewsListProps) {
  if (reviews.length === 0) {
    return (
      <div className="text-center py-24 text-muted-foreground">
        <h3 className="text-2xl font-headline mb-2">No Reviews Yet</h3>
        <p>Be the first to share your experience!</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
        <h2 className="text-3xl font-headline font-bold">Customer Reviews</h2>
        {reviews.map((review) => (
            <Card key={review.id} className="shadow-md">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <UserCircle className="h-10 w-10 text-muted-foreground" />
                        <div>
                            <CardTitle className="text-lg">{review.userName}</CardTitle>
                            <p className="text-sm text-muted-foreground">
                                {formatDistanceToNow(review.createdAt, { addSuffix: true })}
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
                <p className="text-muted-foreground italic">"{review.comment}"</p>
            </CardContent>
            </Card>
        ))}
    </div>
  );
}
