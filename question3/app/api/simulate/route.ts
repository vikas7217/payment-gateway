import crypto from "node:crypto";

export async function POST(request: Request) {
  const { orderId }: { orderId: string } = await request.json();
  const secret = process.env.WEBHOOK_SECRET;
  const apiUrl = process.env.API_URL ?? "http://localhost:4000";

  if (!secret) {
    return Response.json({ error: "WEBHOOK_SECRET is missing" }, { status: 500 });
  }

  const body = JSON.stringify({ orderId, status: "SUCCESS" });
  const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");

  const response = await fetch(`${apiUrl}/api/payments/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-webhook-signature": signature },
    body,
  });

  return Response.json(await response.json(), { status: response.status });
}
