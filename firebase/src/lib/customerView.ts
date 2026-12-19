import { currentCycleIndex, periodForCycle } from "./bangla";
import type { Customer, Payment, Service } from "./store";

/**
 * A customer joined with one service's billing-cycle state for "today".
 * A customer with both WiFi and dish produces two views — one per
 * service — so every section, summary and the bell count lines, and
 * the numbers can never disagree between screens.
 *
 * Partial payments: a month's payment document holds the total paid
 * so far for that cycle. The month counts as paid only when that
 * total reaches the monthly fee; until then the remainder is due.
 */
export type CustomerFilter = "all" | "on" | "off" | "paid" | "due";

/** কাস্টমারের বাড়িতে কোন কোন সার্ভিস আছে। */
export function servicesOf(customer: Customer): Service[] {
  const out: Service[] = [];
  if (customer.wifi) out.push("wifi");
  if (customer.dish) out.push("dish");
  return out;
}

/**
 * পেমেন্ট কোন সার্ভিসের টাকা তা ঠিক করা, আর একই মাসের দুই কপি
 * থাকলে একটা রাখা।
 *
 * পুরনো পেমেন্টে service ঘর নেই, id-ও পুরনো ধরনের। WiFi থাকলে ওই
 * টাকা WiFi-রই (WiFi-র id কখনো বদলায়নি)। WiFi না থাকলে ওটা ডিশের
 * টাকা — ডিশ section শুরুর পরের কয়েকদিন পুরনো id-তেই জমা হয়েছিল।
 * ডিশের টাকা নতুন id-তে সরিয়ে আনার মাঝপথে থামলে একই মাসের দুই
 * কপি থাকতে পারে; তখন স্পষ্ট (legacy নয়) কপিটাই থাকে, যাতে একই
 * টাকা দুইবার না গোনা হয়। ফেরত আসা পেমেন্টে legacy false থাকে,
 * তাই এই ফাংশন বারবার চালালেও ফল একই।
 */
export function resolvePayments(customers: Customer[], payments: Payment[]): Payment[] {
  const byId = new Map(customers.map((c) => [c.id, c]));
  const byKey = new Map<string, Payment>();
  // legacy কপি আগে বসে, স্পষ্ট কপি পরে এসে তার জায়গা নেয়।
  const ordered = [...payments].sort((a, b) => Number(b.legacy) - Number(a.legacy));
  for (const p of ordered) {
    let resolved = p;
    if (p.legacy) {
      const owner = byId.get(p.customerId);
      const service: Service = owner?.wifi ? "wifi" : owner?.dish ? "dish" : "wifi";
      resolved = { ...p, service, legacy: false };
    }
    byKey.set(`${resolved.customerId}:${resolved.service}:${resolved.cycleIndex}`, resolved);
  }
  return [...byKey.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export interface CustomerView extends Customer {
  /** এই view যে সার্ভিসের — কাস্টমারের দুটো সার্ভিস থাকলে দুটো view হয়। */
  service: Service;
  monthlyFee: number;
  connectionFee: number;
  connectionDate: string;
  lineStatus: "on" | "off";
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

function withCycle(
  customer: Customer,
  service: Service,
  today: string,
  paidAmounts: Map<string, number>,
  paidCount: Map<string, number>,
): CustomerView {
  const block = service === "wifi" ? customer.wifi! : customer.dish!;
  const currentCycle = currentCycleIndex(block.connectionDate, today);
  const inCard = currentCycle >= 1 && currentCycle <= 12;
  const period = inCard ? periodForCycle(block.connectionDate, currentCycle) : null;
  const currentPaidAmount = inCard
    ? (paidAmounts.get(`${customer.id}:${service}:${currentCycle}`) ?? 0)
    : 0;
  const paidCurrentCycle = inCard && currentPaidAmount >= block.monthlyFee;
  return {
    ...customer,
    service,
    monthlyFee: block.monthlyFee,
    connectionFee: block.connectionFee,
    connectionDate: block.connectionDate,
    lineStatus: block.lineStatus,
    currentCycle,
    currentPeriodStart: period ? period.start : null,
    currentPeriodEnd: period ? period.end : null,
    currentPaidAmount,
    currentDueAmount: inCard ? Math.max(0, block.monthlyFee - currentPaidAmount) : 0,
    paidCurrentCycle,
    partialCurrentCycle: inCard && currentPaidAmount > 0 && !paidCurrentCycle,
    paidCyclesCount: paidCount.get(`${customer.id}:${service}`) ?? 0,
  };
}

export function buildViews(customers: Customer[], payments: Payment[], today: string): CustomerView[] {
  const resolved = resolvePayments(customers, payments);
  const paidAmounts = new Map(
    resolved.map((p) => [`${p.customerId}:${p.service}:${p.cycleIndex}`, p.amount]),
  );
  const feeByKey = new Map<string, number>();
  for (const c of customers) {
    if (c.wifi) feeByKey.set(`${c.id}:wifi`, c.wifi.monthlyFee);
    if (c.dish) feeByKey.set(`${c.id}:dish`, c.dish.monthlyFee);
  }
  const paidCount = new Map<string, number>();
  for (const p of resolved) {
    // শুধু পুরো দেওয়া মাসই গোনা হয়; আংশিক মাস "দেওয়া" নয়।
    if (p.amount >= (feeByKey.get(`${p.customerId}:${p.service}`) ?? Number.POSITIVE_INFINITY)) {
      const key = `${p.customerId}:${p.service}`;
      paidCount.set(key, (paidCount.get(key) ?? 0) + 1);
    }
  }
  const views: CustomerView[] = [];
  for (const c of customers) {
    for (const service of servicesOf(c)) {
      views.push(withCycle(c, service, today, paidAmounts, paidCount));
    }
  }
  return views;
}

export interface NetworkSummary {
  /** এই হিসাবের মধ্যে লাইনের সংখ্যা (দুটো সার্ভিস থাকলে দুই লাইন)। */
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

/** ওই কাস্টমারের ওই সার্ভিসে কোনো বিলের হিসাব আছে কিনা (resolved পেমেন্ট ধরে)। */
export function hasPaymentsFor(payments: Payment[], customerId: string, service: Service): boolean {
  return payments.some((p) => p.customerId === customerId && p.service === service);
}

/**
 * সার্ভিস সরানোর বাধা: বিলের হিসাব থাকা সার্ভিস সরানো যাবে না —
 * টাকার হিসাব হারিয়ে যেত। সরাতে চাওয়া সার্ভিসগুলোর মধ্যে যেটার
 * হিসাব আছে সেটা ফেরত দেয়, না থাকলে null।
 */
export function serviceRemovalBlock(
  customer: Customer,
  resolvedPayments: Payment[],
  next: { wifi: boolean; dish: boolean },
): Service | null {
  for (const service of servicesOf(customer)) {
    if (!next[service] && hasPaymentsFor(resolvedPayments, customer.id, service)) {
      return service;
    }
  }
  return null;
}
