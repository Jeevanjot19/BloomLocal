
// This file has been removed as part of the Stripe integration removal.

export async function POST(req: Request) {
  return new Response(JSON.stringify({ error: "Stripe functionality has been removed." }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' },
  });
}
