import { currentCycleIndex, periodForCycle } from "./bangla";
import type { Customer, Payment } from "./store";

/**
 * A customer joined with their billing-cycle state for "today".
 * Every tab reads from this single derivation so the numbers can
 * never disagree between screens.
 */
export type CustomerFilter = "all" | "on" | "off" | "paid" | "due";

export interface CustomerView extends Customer {
  currentCycle: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  paidCurrentCycle: boolean;
  paidCyclesCount: number;
}

export function withCycle(
  customer: Customer,
  today: string,
  paidSet: Set<string>,
  paidCount: Map<string, number>,
): CustomerView {
  const currentCycle = currentCycleIndex(customer.connectionDate, today);
  const inCard = currentCycle >= 1 && currentCycle <= 12;
  const period = inCard ? periodForCycle(customer.connectionDate, currentCycle) : null;
  return {
    ...customer,
    currentCycle,
    currentPeriodStart: period ? period.start : null,
    currentPeriodEnd: period ? period.end : null,
    paidCurrentCycle: inCard ? paidSet.has(`${customer.id}:${currentCycle}`) : false,
    paidCyclesCount: paidCount.get(customer.id) ?? 0,
  };
}

export function buildViews(customers: Customer[], payments: Payment[], today: string): CustomerView[] {
  const paidSet = new Set(payments.map((p) => `${p.customerId}:${p.cycleIndex}`));
  const paidCount = new Map<string, number>();
  for (const p of payments) paidCount.set(p.customerId, (paidCount.get(p.customerId) ?? 0) + 1);
  return customers.map((c) => withCycle(c, today, paidSet, paidCount));
}

export interface NetworkSummary {
  totalCustomers: number;
  lineOn: number;
  lineOff: number;
  paidCurrentCount: number;
  dueViews: CustomerView[];
  collectedCurrentCycle: number;
  dueAmount: number;
  totalCollectedAll: number;
}

export function summarize(views: CustomerView[], payments: Payment[]): NetworkSummary {
  const inCurrentCycle = views.filter((c) => c.currentCycle >= 1 && c.currentCycle <= 12);
  const paidCurrentCount = inCurrentCycle.filter((c) => c.paidCurrentCycle).length;
  const dueViews = inCurrentCycle.filter((c) => !c.paidCurrentCycle);
  return {
    totalCustomers: views.length,
    lineOn: views.filter((c) => c.lineStatus === "on").length,
    lineOff: views.filter((c) => c.lineStatus === "off").length,
    paidCurrentCount,
    dueViews,
    // প্রত্যেকের নিজের মাসিক বিল ধরে হিসাব (ওয়াইফাই ৫০০, ডিশ ১৫০)।
    collectedCurrentCycle: inCurrentCycle
      .filter((c) => c.paidCurrentCycle)
      .reduce((sum, c) => sum + c.monthlyFee, 0),
    dueAmount: dueViews.reduce((sum, c) => sum + c.monthlyFee, 0),
    totalCollectedAll: payments.reduce((sum, p) => sum + p.amount, 0),
  };
}
