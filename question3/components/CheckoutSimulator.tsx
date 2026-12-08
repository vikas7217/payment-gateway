"use client";

import { FormEvent, useEffect, useState } from "react";

type Provider = "razorpay" | "stripe";

interface Order {
  id: string;
  provider: Provider;
  amountInPaise: number;
  feeInPaise: number;
  status: "PENDING" | "SUCCESS" | "FAILED";
}

const toRupees = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

export default function CheckoutSimulator() {
  const [amount, setAmount] = useState("");
  const [provider, setProvider] = useState<Provider>("razorpay");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadOrders() {
    try {
      const response = await fetch("/api/payments", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: { transactions: Order[] } = await response.json();
      setOrders(data.transactions);
    } catch {
      setError("Could not load transactions");
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, [amount, provider]);

  async function createPayment(event: FormEvent) {
    event.preventDefault();
    setError("");

    const amountInPaise = Math.round(Number(amount) * 100);
    if (!amountInPaise || amountInPaise <= 0) {
      setError("Enter a valid amount");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountInPaise, provider, idempotencyKey }),
      });
      if (!response.ok) {
        const data: { error?: string } = await response.json();
        throw new Error(data.error);
      }
      setAmount("");
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Payment failed");
    } finally {
      setLoading(false);
    }
  }

  async function simulateSuccess(orderId: string) {
    setError("");
    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      if (!response.ok) throw new Error();
      await loadOrders();
    } catch {
      setError("Could not update the status");
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1>Checkout Simulator</h1>

      <form onSubmit={createPayment} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label>
          Amount (₹){" "}
          <input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <label>
          Provider{" "}
          <select value={provider} onChange={(e) => setProvider(e.target.value as Provider)}>
            <option value="razorpay">razorpay</option>
            <option value="stripe">stripe</option>
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? "Processing..." : "Pay"}
        </button>
      </form>
      <p>Idempotency key: {idempotencyKey}</p>

      {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}

      <h2>Transactions</h2>
      <div style={{ overflowX: "auto" }}>
        <table border={1} cellPadding={8} style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Provider</th>
              <th>Amount</th>
              <th>Fee</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.id.slice(0, 8)}</td>
                <td>{order.provider}</td>
                <td>{toRupees(order.amountInPaise)}</td>
                <td>{toRupees(order.feeInPaise)}</td>
                <td>{order.status}</td>
                <td>
                  {order.status === "PENDING" && (
                    <button onClick={() => simulateSuccess(order.id)}>Simulate Success</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
