import { currentCycleIndex, periodForCycle } from "./bangla";
import type { Customer, Payment } from "./store";

/**
 * A customer joined with their billing-cycle state for "today".
 * Every tab reads from this single derivation so the numbers can
 * never disagree between screens.
 *
 * Partial payments: a month's payment document holds the total paid
 * so far for that cycle. The month counts as paid only when that
 * total reaches the monthly fee; until then the remainder is due.
 */
export type CustomerFilter = "all" | "on" | "off" | "paid" | "due";

export interface CustomerView extends Customer {
  currentCycle: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  /** চলতি মাসে এখন পর্যন্ত দেওয়া অঙ্ক (কার্ডের বাইরে হলে ০)। */
  currentPaidAmount: number;
  /** চলতি মাসে বাকি অঙ্ক — পুরো দেওয়া বা কার্ডের বাইরে হলে ০। */
  currentDueAmount: number;
  /** চলতি মাসের বিল পুরোটা দেওয়া হয়েছে কিনা। */
  paidCurrentCycle: boolean;
  /** চলতি মাসে আংশিক দেওয়া হয়েছে, বাকি আছে। */
  partialCurrentCycle: boolean;
  /** পুরো দেওয়া মাসের সংখ্যা। */
  paidCyclesCount: number;
}

export function withCycle(
  customer: Customer,
  today: string,
  paidAmounts: Map<string, number>,
  paidCount: Map<string, number>,
): CustomerView {
  const currentCycle = currentCycleIndex(customer.connectionDate, today);
  const inCard = currentCycle >= 1 && currentCycle <= 12;
  const period = inCard ? periodForCycle(customer.connectionDate, currentCycle) : null;
  const currentPaidAmount = inCard ? (paidAmounts.get(`${customer.id}:${currentCycle}`) ?? 0) : 0;
  const paidCurrentCycle = inCard && currentPaidAmount >= customer.monthlyFee;
  return {
    ...customer,
    currentCycle,
    currentPeriodStart: period ? period.start : null,
    currentPeriodEnd: period ? period.end : null,
    currentPaidAmount,
    currentDueAmount: inCard ? Math.max(0, customer.monthlyFee - currentPaidAmount) : 0,
    paidCurrentCycle,
    partialCurrentCycle: inCard && currentPaidAmount > 0 && !paidCurrentCycle,
    paidCyclesCount: paidCount.get(customer.id) ?? 0,
  };
}

export function buildViews(customers: Customer[], payments: Payment[], today: string): CustomerView[] {
  const paidAmounts = new Map(payments.map((p) => [`${p.customerId}:${p.cycleIndex}`, p.amount]));
  const feeById = new Map(customers.map((c) => [c.id, c.monthlyFee]));
  const paidCount = new Map<string, number>();
  for (const p of payments) {
    // শুধু পুরো দেওয়া মাসই গোনা হয়; আংশিক মাস "দেওয়া" নয়।
    if (p.amount >= (feeById.get(p.customerId) ?? Number.POSITIVE_INFINITY)) {
      paidCount.set(p.customerId, (paidCount.get(p.customerId) ?? 0) + 1);
    }
  }
  return customers.map((c) => withCycle(c, today, paidAmounts, paidCount));
}

export interface NetworkSummary {
  totalCustomers: number;
  lineOn: number;
  lineOff: number;
  /** চলতি মাসের বিল পুরোটা দিয়েছেন যারা। */
  paidCurrentCount: number;
  /** চলতি মাসে আংশিক দিয়েছেন, বাকি আছে যাদের। */
  partialCurrentCount: number;
  /** চলতি মাসে কিছু না কিছু বাকি আছে যাদের (আংশিকসহ)। */
  dueViews: CustomerView[];
  /** চলতি মাসে আসলে আদায় হওয়া অঙ্ক (আংশিকসহ)। */
  collectedCurrentCycle: number;
  /** চলতি মাসে বাকি অঙ্ক — শুধু অবশিষ্টাংশ। */
  dueAmount: number;
  totalCollectedAll: number;
}

export function summarize(views: CustomerView[], payments: Payment[]): NetworkSummary {
  const inCurrentCycle = views.filter((c) => c.currentCycle >= 1 && c.currentCycle <= 12);
  const paidCurrentCount = inCurrentCycle.filter((c) => c.paidCurrentCycle).length;
  const partialCurrentCount = inCurrentCycle.filter((c) => c.partialCurrentCycle).length;
  const dueViews = inCurrentCycle.filter((c) => !c.paidCurrentCycle);
  return {
    totalCustomers: views.length,
    lineOn: views.filter((c) => c.lineStatus === "on").length,
    lineOff: views.filter((c) => c.lineStatus === "off").length,
    paidCurrentCount,
    partialCurrentCount,
    dueViews,
    // আসল আদায়ের অঙ্ক — আংশিক টাকাও সংগ্রহে ধরা হয়।
    collectedCurrentCycle: inCurrentCycle.reduce((sum, c) => sum + c.currentPaidAmount, 0),
    // বকেয়া মানে শুধু বাকি অংশটুকু।
    dueAmount: dueViews.reduce((sum, c) => sum + c.currentDueAmount, 0),
    totalCollectedAll: payments.reduce((sum, p) => sum + p.amount, 0),
  };
}
