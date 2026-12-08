import crypto from "node:crypto";
import express, { NextFunction, Request, Response } from "express";
import { PaymentFactory, PaymentStatus, Provider, Transaction, summarizeSettlement } from "../question1/settlement";

interface Order extends Transaction {
  feeInPaise: number;
  idempotencyKey: string;
}

const PORT = Number(process.env.PORT) || 4000;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? "";

if (!WEBHOOK_SECRET) {
  throw new Error("WEBHOOK_SECRET is missing in .env");
}

const app = express();
const orders = new Map<string, Order>();

function isProvider(value: unknown): value is Provider {
  return value === "razorpay" || value === "stripe";
}

function isValidSignature(body: Buffer, signature: string): boolean {
  const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(body).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

app.post("/api/payments/create", express.json(), (req: Request, res: Response) => {
  const { amountInPaise, provider, idempotencyKey } = req.body ?? {};

  if (typeof amountInPaise !== "number" || !Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
    return res.status(400).json({ error: "amountInPaise must be a positive integer" });
  }
  if (!isProvider(provider)) {
    return res.status(400).json({ error: "provider must be razorpay or stripe" });
  }
  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
    return res.status(400).json({ error: "idempotencyKey is required" });
  }

  const existing = [...orders.values()].find((order) => order.idempotencyKey === idempotencyKey);
  if (existing) {
    return res.status(200).json(existing);
  }

  const order: Order = {
    id: crypto.randomUUID(),
    provider,
    amountInPaise,
    feeInPaise: PaymentFactory.getGateway(provider).calculateFee(amountInPaise),
    status: "PENDING",
    idempotencyKey,
  };
  orders.set(order.id, order);
  return res.status(201).json(order);
});

app.post("/api/payments/webhook", express.raw({ type: "application/json" }), (req: Request, res: Response) => {
  const signature = req.header("x-webhook-signature");

  if (!signature || !Buffer.isBuffer(req.body) || !isValidSignature(req.body, signature)) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  const { orderId, status } = JSON.parse(req.body.toString()) ?? {};

  if (typeof orderId !== "string" || (status !== "SUCCESS" && status !== "FAILED")) {
    return res.status(400).json({ error: "Invalid orderId or status" });
  }

  const order = orders.get(orderId);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  if (order.status !== "PENDING") {
    return res.status(409).json({ error: "Order is already finalized" });
  }

  order.status = status;
  return res.status(200).json(order);
});

app.get("/api/payments", (req: Request, res: Response) => {
  const { status } = req.query;
  const allowed: PaymentStatus[] = ["PENDING", "SUCCESS", "FAILED"];

  if (status !== undefined && !allowed.includes(status as PaymentStatus)) {
    return res.status(400).json({ error: "Invalid status filter" });
  }

  const transactions = [...orders.values()].filter((order) => !status || order.status === status);
  return res.json({ transactions, summary: summarizeSettlement(transactions) });
});

app.use((_error: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ error: "Invalid request body" });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
