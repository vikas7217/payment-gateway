export type Provider = "razorpay" | "stripe";
export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED";

export interface Transaction {
  id: string;
  provider: Provider;
  amountInPaise: number;
  status: PaymentStatus;
}

export interface SettlementSummary {
  totalGrossPaise: number;
  totalFeePaise: number;
  netSettlementPaise: number;
  failedTransactionIds: string[];
}

export abstract class BasePaymentGateway {
  abstract calculateFee(amountInPaise: number): number;
}

export class RazorpayGateway extends BasePaymentGateway {
  calculateFee(amountInPaise: number): number {
    return Math.round((amountInPaise * 2) / 100);
  }
}

export class StripeGateway extends BasePaymentGateway {
  calculateFee(amountInPaise: number): number {
    return Math.round((amountInPaise * 29) / 1000) + 300;
  }
}

export class PaymentFactory {
  static getGateway(provider: Provider): BasePaymentGateway {
    switch (provider) {
      case "razorpay":
        return new RazorpayGateway();
      case "stripe":
        return new StripeGateway();
    }
  }
}

const MAX_FEE_PAISE = 50000;

export function summarizeSettlement(transactions: Transaction[]): SettlementSummary {
  let totalGrossPaise = 0;
  let totalFeePaise = 0;
  const failedTransactionIds: string[] = [];

  for (const transaction of transactions) {
    if (transaction.status === "SUCCESS") {
      const gateway = PaymentFactory.getGateway(transaction.provider);
      const fee = gateway.calculateFee(transaction.amountInPaise);
      totalGrossPaise += transaction.amountInPaise;
      totalFeePaise += Math.min(fee, MAX_FEE_PAISE);
    } else if (transaction.status === "FAILED") {
      failedTransactionIds.push(transaction.id);
    }
  }

  return {
    totalGrossPaise,
    totalFeePaise,
    netSettlementPaise: totalGrossPaise - totalFeePaise,
    failedTransactionIds,
  };
}
