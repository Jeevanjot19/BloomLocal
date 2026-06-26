
"use client";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// This page has been removed as part of the Stripe integration removal.

function PaymentSuccessContent() {
 return (
    <div className="container flex items-center justify-center min-h-[calc(100vh-10rem)] py-16">
      <Card className="w-full max-w-lg shadow-lg text-center">
        <CardHeader>
          <CardTitle className="text-3xl font-headline">Payment Section Removed</CardTitle>
          <CardDescription>The payment functionality has been temporarily removed.</CardDescription>
        </CardHeader>
        <CardContent>
            <Button asChild>
                <Link href="/shops">Continue Shopping</Link>
            </Button>
        </CardContent>
      </Card>
    </div>
  );
}


export default function PaymentSuccessPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <PaymentSuccessContent />
        </Suspense>
    )
}
