
import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import shortid from 'shortid';
import { CartItem } from '@/hooks/use-cart';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

const calculateOrderAmount = (items: CartItem[]) => {
  const total = items.reduce((acc, item) => {
    return acc + item.price * item.quantity;
  }, 0);
  return Math.round(total * 100);
};

export async function POST(req: Request) {
  try {
    const { items } = await req.json();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Invalid cart items" }, { status: 400 });
    }

    const amount = calculateOrderAmount(items);
    const currency = 'INR';

    const options = {
      amount: amount.toString(),
      currency,
      receipt: shortid.generate(),
      payment_capture: 1
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json({
      id: order.id,
      currency: order.currency,
      amount: order.amount,
    });

  } catch (error: any) {
    console.error("Error creating Razorpay order:", error.message);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
