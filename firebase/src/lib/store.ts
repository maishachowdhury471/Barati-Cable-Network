// বরাটি কেবল নেটওয়ার্ক — Firestore ডেটা স্তর
// কালেকশন: customers, payments
// পড়া কম রাখতে: কাস্টমার তালিকা আর পেমেন্ট একবারই subscribe করা হয়
// (onSnapshot + অফলাইন ক্যাশ) — প্রত্যেক ক্লিকে নতুন করে পড়া হয় না।

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { periodForCycle } from "./bangla";

export const MONTHLY_FEE = 500;

/** দুটো আলাদা section: ওয়াইফাই লাইন আর ডিশ লাইন। */
export type Service = "wifi" | "dish";

/** section অনুযায়ী স্বাভাবিক মাসিক বিল (ফর্মে বদলানো যায়)। */
export const SERVICE_FEES: Record<Service, number> = { wifi: 500, dish: 150 };

export interface Customer {
  id: string;
  service: Service;
  monthlyFee: number;
  name: string;
  /** সদস্য কার্ডের ঘর: পিতা/স্বামী (ঐচ্ছিক)। */
  fatherOrHusband: string;
  mobile: string;
  address: string;
  gram: string;
  para: string;
  /** সদস্য কার্ডের ঘর: পরিচিতি (ঐচ্ছিক)। */
  reference: string;
  /** অফেরত যোগ্য সংযোগ ফি (একবারের); 0 = নেই। */
  connectionFee: number;
  packageName: string;
  connectionDate: string; // লাইন দেওয়ার তারিখ — ১২ মাসের কার্ড এখান থেকে শুরু
  lineStatus: "on" | "off";
  routerBrand: string;
  routerModel: string;
  routerIp: string;
  wifiName: string;
  wifiPassword: string;
  pppoeUser: string;
  pppoePass: string;
  onuInfo: string;
  notes: string;
  createdAt: number; // মিলিসেকেন্ড
}

export interface Payment {
  id: string;
  customerId: string;
  cycleIndex: number;
  periodStart: string;
  periodEnd: string;
  /**
   * ওই মাসে এখন পর্যন্ত মোট কত টাকা দেওয়া হয়েছে।
   * মাসিক বিলের সমান হলেই মাসটা পুরো দেওয়া; কম হলে আংশিক,
   * বাকিটা বকেয়া। পরে আবার টাকা দিলে এই অঙ্কেই যোগ হয়।
   */
  amount: number;
  paidDate: string;
  method: string;
  createdAt: number;
}

export interface CustomerInput {
  service: Service;
  monthlyFee: number;
  name: string;
  fatherOrHusband: string;
  mobile: string;
  address: string;
  gram: string;
  para: string;
  reference: string;
  connectionFee: number;
  packageName: string;
  connectionDate: string;
  routerBrand: string;
  routerModel: string;
  routerIp: string;
  wifiName: string;
  wifiPassword: string;
  pppoeUser: string;
  pppoePass: string;
  onuInfo: string;
  notes: string;
}

const customersCol = collection(db, "customers");
const paymentsCol = collection(db, "payments");

function toCustomer(id: string, data: Record<string, unknown>): Customer {
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  // পুরনো ডকুমেন্টে service/monthlyFee নেই — সেগুলো সব ওয়াইফাই, বিল ৫০০ টাকা।
  const service: Service = data.service === "dish" ? "dish" : "wifi";
  const storedFee = typeof data.monthlyFee === "number" && data.monthlyFee > 0 ? data.monthlyFee : null;
  // সদস্য কার্ডের নতুন ঘর পুরনো ডকুমেন্টে নেই — খালি/০ ধরা হয়, ডকুমেন্ট ছোঁয়া হয় না।
  const storedConnectionFee =
    typeof data.connectionFee === "number" && data.connectionFee > 0 ? data.connectionFee : 0;
  return {
    id,
    service,
    monthlyFee: storedFee ?? SERVICE_FEES[service],
    name: s(data.name),
    fatherOrHusband: s(data.fatherOrHusband),
    mobile: s(data.mobile),
    address: s(data.address),
    gram: s(data.gram),
    para: s(data.para),
    reference: s(data.reference),
    connectionFee: storedConnectionFee,
    packageName: s(data.packageName),
    connectionDate: s(data.connectionDate),
    lineStatus: data.lineStatus === "off" ? "off" : "on",
    routerBrand: s(data.routerBrand),
    routerModel: s(data.routerModel),
    routerIp: s(data.routerIp),
    wifiName: s(data.wifiName),
    wifiPassword: s(data.wifiPassword),
    pppoeUser: s(data.pppoeUser),
    pppoePass: s(data.pppoePass),
    onuInfo: s(data.onuInfo),
    notes: s(data.notes),
    createdAt:
      typeof data.createdAt === "number"
        ? data.createdAt
        : data.createdAt && typeof (data.createdAt as { toMillis?: unknown }).toMillis === "function"
          ? (data.createdAt as { toMillis: () => number }).toMillis()
          : 0,
  };
}

function toPayment(id: string, data: Record<string, unknown>): Payment {
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  const n = (v: unknown) => (typeof v === "number" ? v : 0);
  return {
    id,
    customerId: s(data.customerId),
    cycleIndex: n(data.cycleIndex),
    periodStart: s(data.periodStart),
    periodEnd: s(data.periodEnd),
    amount: n(data.amount) || MONTHLY_FEE,
    paidDate: s(data.paidDate),
    method: s(data.method) || "নগদ",
    createdAt:
      typeof data.createdAt === "number"
        ? data.createdAt
        : data.createdAt && typeof (data.createdAt as { toMillis?: unknown }).toMillis === "function"
          ? (data.createdAt as { toMillis: () => number }).toMillis()
          : 0,
  };
}

/** একবার subscribe করলেই চলবে — এরপর সব ট্যাব এই একই লোকাল ডেটা থেকে হিসাব করবে। */
export function subscribeCustomers(cb: (list: Customer[]) => void): () => void {
  const q = query(customersCol, orderBy("name"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => toCustomer(d.id, d.data() as Record<string, unknown>)));
  });
}

export function subscribePayments(cb: (list: Payment[]) => void): () => void {
  const q = query(paymentsCol, orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => toPayment(d.id, d.data() as Record<string, unknown>)));
  });
}

export async function addCustomer(input: CustomerInput): Promise<string> {
  const ref = await addDoc(customersCol, {
    ...input,
    lineStatus: "on",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<void> {
  await updateDoc(doc(db, "customers", id), { ...input });
}

export async function deleteCustomer(id: string, payments: Payment[]): Promise<void> {
  // কাস্টমারের সব বিলের হিসাবও মুছে যাবে
  for (const p of payments.filter((x) => x.customerId === id)) {
    await deleteDoc(doc(db, "payments", p.id));
  }
  await deleteDoc(doc(db, "customers", id));
}

export async function toggleLine(id: string, status: "on" | "off"): Promise<void> {
  await updateDoc(doc(db, "customers", id), { lineStatus: status });
}

/**
 * কার্ডের একটা মাসে টাকা নেওয়া — পুরোটা একবারে, কিংবা আংশিক।
 * পেমেন্টের ডকুমেন্ট id নির্দিষ্ট: `${customerId}_${cycleIndex}` —
 * তাই একই মাসের সব টাকা এক ডকুমেন্টেই জমা হয়, অফলাইনে দুইবার
 * চাপলেও আলাদা হিসাব তৈরি হয় না।
 * আংশিক দেওয়া মাসে আবার টাকা দিলে আগের অঙ্কের সঙ্গে যোগ হয় (top-up);
 * মোট কখনো মাসিক বিলের বেশি হবে না। তারিখ ও মাধ্যম শেষবারেরটাই থাকে।
 * ফেরত দেয় ওই মাসে এখন পর্যন্ত মোট দেওয়া অঙ্ক।
 */
export async function recordPayment(
  customer: Customer,
  cycleIndex: number,
  amount: number,
  method: string,
  paidDate: string,
): Promise<number> {
  const paymentId = `${customer.id}_${cycleIndex}`;
  const ref = doc(db, "payments", paymentId);
  const existing = await getDoc(ref);
  const alreadyPaid =
    existing.exists() && typeof existing.data().amount === "number" ? existing.data().amount : 0;
  const total = Math.min(alreadyPaid + Math.max(0, amount), customer.monthlyFee);
  const period = periodForCycle(customer.connectionDate, cycleIndex);
  await setDoc(ref, {
    customerId: customer.id,
    cycleIndex,
    periodStart: period.start,
    periodEnd: period.end,
    amount: total,
    paidDate,
    method: method || "নগদ",
    // শেষ টাকা নেওয়ার সময় — খাতার "সাম্প্রতিক আদায়"-এ উপরে উঠবে।
    createdAt: serverTimestamp(),
  });
  return total;
}

/** একটা মাসের টিক পুরোপুরি তুলে দেওয়া (আংশিক দেওয়া থাকলেও)। */
export async function removePayment(customerId: string, cycleIndex: number): Promise<void> {
  await deleteDoc(doc(db, "payments", `${customerId}_${cycleIndex}`));
}
