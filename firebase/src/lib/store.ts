// বরাটি কেবল নেটওয়ার্ক — Firestore ডেটা স্তর
// কালেকশন: customers, payments
// পড়া কম রাখতে: কাস্টমার তালিকা আর পেমেন্ট একবারই subscribe করা হয়
// (onSnapshot + অফলাইন ক্যাশ) — প্রত্যেক ক্লিকে নতুন করে পড়া হয় না।
//
// একজন কাস্টমারের বাড়িতে WiFi, ডিশ লাইন, বা দুটোই থাকতে পারে।
// ব্যক্তিগত তথ্য (নাম, মোবাইল, গ্রাম, পাড়া…) এক জায়গায় থাকে;
// প্রতিটা সার্ভিসের নিজের কার্ড: সংযোগের তারিখ, মাসিক বিল, সংযোগ ফি,
// লাইন চালু/বন্ধ, আর WiFi-র ক্ষেত্রে রাউটারের তথ্য।
//
// পুরনো ডকুমেন্টে সার্ভিসের তথ্য flat ঘরে ছিল (service/monthlyFee/…)।
// সেগুলো পড়ার সময় ঠিক সার্ভিসের ব্লকে বসিয়ে নেওয়া হয় — ডকুমেন্ট
// ছোঁয়া হয় না। তথ্য বদলে সেভ করলেই নতুন আকারে লেখা হয় এবং পুরনো
// flat ঘরগুলো মুছে দেওয়া হয়, যাতে পড়ার সময় দ্বিধা না থাকে।

import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { db } from "./firebase";
import { periodForCycle } from "./bangla";

export const MONTHLY_FEE = 500;

/** দুটো সার্ভিস: ওয়াইফাই লাইন আর ডিশ লাইন। একজন কাস্টমারের দুটোই থাকতে পারে। */
export type Service = "wifi" | "dish";

/** সার্ভিস অনুযায়ী স্বাভাবিক মাসিক বিল (ফর্মে বদলানো যায়)। */
export const SERVICE_FEES: Record<Service, number> = { wifi: 500, dish: 150 };

export interface WifiService {
  connectionDate: string; // লাইন দেওয়ার তারিখ — ১২ মাসের কার্ড এখান থেকে শুরু
  monthlyFee: number;
  /** অফেরত যোগ্য সংযোগ ফি (একবারের); 0 = নেই। */
  connectionFee: number;
  lineStatus: "on" | "off";
  packageName: string;
  routerBrand: string;
  routerModel: string;
  routerIp: string;
  wifiName: string;
  wifiPassword: string;
  pppoeUser: string;
  pppoePass: string;
  onuInfo: string;
}

export interface DishService {
  connectionDate: string;
  monthlyFee: number;
  connectionFee: number;
  lineStatus: "on" | "off";
}

export interface Customer {
  id: string;
  name: string;
  /** সদস্য কার্ডের ঘর: পিতা/স্বামী (ঐচ্ছিক)। */
  fatherOrHusband: string;
  mobile: string;
  address: string;
  gram: string;
  para: string;
  /** সদস্য কার্ডের ঘর: পরিচিতি (ঐচ্ছিক)। */
  reference: string;
  notes: string;
  createdAt: number; // মিলিসেকেন্ড
  /** বাড়িতে WiFi থাকলে এই ব্লকটা থাকবে। */
  wifi?: WifiService;
  /** বাড়িতে ডিশ লাইন থাকলে এই ব্লকটা থাকবে। অন্তত একটা ব্লক সবসময় থাকে। */
  dish?: DishService;
}

export interface Payment {
  id: string;
  customerId: string;
  /**
   * কোন সার্ভিসের বিল। নতুন পেমেন্টে ঘরটা লেখা থাকে; ডিশের পেমেন্ট
   * id-তেও বোঝা যায়। পুরনো পেমেন্টে ঘরটা নেই — তখন `legacy` true
   * থাকে এবং কোন সার্ভিসের টাকা তা কাস্টমার দেখে ঠিক করা হয়
   * (customerView-এর resolvePayments)।
   */
  service: Service;
  legacy: boolean;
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
  name: string;
  fatherOrHusband: string;
  mobile: string;
  address: string;
  gram: string;
  para: string;
  reference: string;
  notes: string;
  wifi?: WifiService;
  dish?: DishService;
}

const customersCol = collection(db, "customers");
const paymentsCol = collection(db, "payments");

/**
 * পেমেন্টের নির্দিষ্ট ডকুমেন্ট id।
 * WiFi-র id আগের মতোই `${customerId}_${cycleIndex}` — পুরনো সব
 * পেমেন্ট এই id-তেই আছে, বদলানো যাবে না। ডিশের id-তে `_dish_`
 * থাকে, যাতে একই কাস্টমারের দুই কার্ডের একই মাস গুলিয়ে না যায়।
 */
export function paymentIdFor(customerId: string, service: Service, cycleIndex: number): string {
  return service === "dish" ? `${customerId}_dish_${cycleIndex}` : `${customerId}_${cycleIndex}`;
}

type Raw = Record<string, unknown>;

function isRecord(v: unknown): v is Raw {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function feeOf(v: unknown, fallback: number): number {
  return typeof v === "number" && v > 0 ? v : fallback;
}

function connectionFeeOf(v: unknown): number {
  return typeof v === "number" && v > 0 ? v : 0;
}

function lineStatusOf(v: unknown): "on" | "off" {
  return v === "off" ? "off" : "on";
}

function createdAtOf(v: unknown): number {
  if (typeof v === "number") return v;
  if (v && typeof (v as { toMillis?: unknown }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return 0;
}

/**
 * WiFi ব্লক পড়া। ব্লকের ঘর না থাকলে পুরনো flat ঘর থেকে নেওয়া হয় —
 * পুরনো ডকুমেন্টে শুধু লাইন চালু/বন্ধ বদলালে ব্লকে একটা ঘরই থাকে,
 * বাকি তথ্য তখনো flat ঘরেই থাকে; দুটো মিলিয়েই পুরো ব্লক হয়।
 */
function parseWifi(data: Raw): WifiService {
  const b: Raw = isRecord(data.wifi) ? data.wifi : {};
  const pick = (key: string) => (b[key] !== undefined ? b[key] : data[key]);
  return {
    connectionDate: str(pick("connectionDate")),
    monthlyFee: feeOf(pick("monthlyFee"), SERVICE_FEES.wifi),
    connectionFee: connectionFeeOf(pick("connectionFee")),
    lineStatus: lineStatusOf(pick("lineStatus")),
    packageName: str(pick("packageName")),
    routerBrand: str(pick("routerBrand")),
    routerModel: str(pick("routerModel")),
    routerIp: str(pick("routerIp")),
    wifiName: str(pick("wifiName")),
    wifiPassword: str(pick("wifiPassword")),
    pppoeUser: str(pick("pppoeUser")),
    pppoePass: str(pick("pppoePass")),
    onuInfo: str(pick("onuInfo")),
  };
}

function parseDish(data: Raw): DishService {
  const b: Raw = isRecord(data.dish) ? data.dish : {};
  const pick = (key: string) => (b[key] !== undefined ? b[key] : data[key]);
  return {
    connectionDate: str(pick("connectionDate")),
    monthlyFee: feeOf(pick("monthlyFee"), SERVICE_FEES.dish),
    connectionFee: connectionFeeOf(pick("connectionFee")),
    lineStatus: lineStatusOf(pick("lineStatus")),
  };
}

export function toCustomer(id: string, data: Raw): Customer {
  const wifiBlock = isRecord(data.wifi);
  const dishBlock = isRecord(data.dish);
  // কোনো ব্লকই না থাকলে পুরনো flat ডকুমেন্ট: service ঘর দেখে ঠিক হয়
  // কোন সার্ভিসের কাস্টমার (ঘর না থাকলে WiFi, বিল ৫০০ টাকা)।
  const legacyService: Service = data.service === "dish" ? "dish" : "wifi";
  const hasWifi = wifiBlock || (!dishBlock && legacyService === "wifi");
  const hasDish = dishBlock || (!wifiBlock && legacyService === "dish");
  return {
    id,
    name: str(data.name),
    fatherOrHusband: str(data.fatherOrHusband),
    mobile: str(data.mobile),
    address: str(data.address),
    gram: str(data.gram),
    para: str(data.para),
    reference: str(data.reference),
    notes: str(data.notes),
    createdAt: createdAtOf(data.createdAt),
    ...(hasWifi ? { wifi: parseWifi(data) } : {}),
    ...(hasDish ? { dish: parseDish(data) } : {}),
  };
}

export function toPayment(id: string, data: Raw): Payment {
  const n = (v: unknown) => (typeof v === "number" ? v : 0);
  const dishId = /_dish_\d+$/.test(id);
  const storedService: Service | null =
    data.service === "dish" ? "dish" : data.service === "wifi" ? "wifi" : null;
  return {
    id,
    customerId: str(data.customerId),
    // ঘরে লেখা থাকলে সেটাই; না থাকলে id দেখে; তাও না বোঝা গেলে
    // আপাতত wifi ধরা হয়, আসল সার্ভিস resolvePayments ঠিক করে।
    service: storedService ?? (dishId ? "dish" : "wifi"),
    legacy: storedService === null && !dishId,
    cycleIndex: n(data.cycleIndex),
    periodStart: str(data.periodStart),
    periodEnd: str(data.periodEnd),
    amount: n(data.amount) || MONTHLY_FEE,
    paidDate: str(data.paidDate),
    method: str(data.method) || "নগদ",
    createdAt: createdAtOf(data.createdAt),
  };
}

/** একবার subscribe করলেই চলবে — এরপর সব ট্যাব এই একই লোকাল ডেটা থেকে হিসাব করবে। */
export function subscribeCustomers(cb: (list: Customer[]) => void): () => void {
  const q = query(customersCol, orderBy("name"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => toCustomer(d.id, d.data() as Raw)));
  });
}

export function subscribePayments(cb: (list: Payment[]) => void): () => void {
  const q = query(paymentsCol, orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => toPayment(d.id, d.data() as Raw)));
  });
}

function inputToDoc(input: CustomerInput): Raw {
  const docData: Raw = {
    name: input.name,
    fatherOrHusband: input.fatherOrHusband,
    mobile: input.mobile,
    address: input.address,
    gram: input.gram,
    para: input.para,
    reference: input.reference,
    notes: input.notes,
  };
  if (input.wifi) docData.wifi = { ...input.wifi };
  if (input.dish) docData.dish = { ...input.dish };
  return docData;
}

/** পুরনো flat আকারের ঘর — নতুন আকারে সেভ করার সময় মুছে ফেলা হয়। */
const LEGACY_FLAT_FIELDS = [
  "service",
  "monthlyFee",
  "connectionFee",
  "packageName",
  "connectionDate",
  "lineStatus",
  "routerBrand",
  "routerModel",
  "routerIp",
  "wifiName",
  "wifiPassword",
  "pppoeUser",
  "pppoePass",
  "onuInfo",
] as const;

export async function addCustomer(input: CustomerInput): Promise<string> {
  const ref = await addDoc(customersCol, {
    ...inputToDoc(input),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<void> {
  const patch: DocumentData = { ...inputToDoc(input) };
  // সরিয়ে ফেলা সার্ভিসের ব্লক মুছে যাবে; পুরনো flat ঘরও থাকবে না,
  // নইলে পড়ার সময় পুরনো তথ্য ফিরে আসতে পারে।
  if (!input.wifi) patch.wifi = deleteField();
  if (!input.dish) patch.dish = deleteField();
  for (const field of LEGACY_FLAT_FIELDS) patch[field] = deleteField();
  await updateDoc(doc(db, "customers", id), patch);
}

export async function deleteCustomer(id: string, payments: Payment[]): Promise<void> {
  // কাস্টমারের সব বিলের হিসাবও মুছে যাবে — দুই সার্ভিসেরই,
  // দুই রকম id-তেই (WiFi-র পুরনো id আর ডিশের id)।
  const ids = new Set(payments.filter((p) => p.customerId === id).map((p) => p.id));
  for (let cycle = 1; cycle <= 12; cycle++) {
    ids.add(paymentIdFor(id, "wifi", cycle));
    ids.add(paymentIdFor(id, "dish", cycle));
  }
  for (const paymentId of ids) {
    await deleteDoc(doc(db, "payments", paymentId));
  }
  await deleteDoc(doc(db, "customers", id));
}

/** একটা সার্ভিসের লাইন চালু/বন্ধ (খাতার হিসাব মাত্র)। */
export async function toggleLine(
  id: string,
  service: Service,
  status: "on" | "off",
): Promise<void> {
  await updateDoc(doc(db, "customers", id), { [`${service}.lineStatus`]: status });
}

/**
 * কার্ডের একটা মাসে টাকা নেওয়া — পুরোটা একবারে, কিংবা আংশিক।
 * পেমেন্টের ডকুমেন্ট id নির্দিষ্ট (paymentIdFor) — তাই একই মাসের সব
 * টাকা এক ডকুমেন্টেই জমা হয়, অফলাইনে দুইবার চাপলেও আলাদা হিসাব
 * তৈরি হয় না। আংশিক দেওয়া মাসে আবার টাকা দিলে আগের অঙ্কের সঙ্গে
 * যোগ হয় (top-up); মোট কখনো মাসিক বিলের বেশি হবে না।
 * তারিখ ও মাধ্যম শেষবারেরটাই থাকে।
 *
 * ডিশের পুরনো পেমেন্ট (section শুরুর পরের কয়েকদিন পুরনো id-তে
 * জমা হয়েছিল): কাস্টমারের WiFi না থাকলে ওই পুরনো id-র টাকাটাই
 * ডিশের টাকা — নতুন ডিশ id-তে মিলিয়ে লিখে পুরনোটা মুছে দেওয়া হয়,
 * যাতে টাকা হারিয়েও না যায়, দুইবারও না গোনা হয়। কাস্টমারের WiFi
 * থাকলে পুরনো id মানেই WiFi-র টাকা, ডিশের লেখায় সেটা ছোঁয়া হয় না।
 *
 * ফেরত দেয় ওই মাসে এখন পর্যন্ত মোট দেওয়া অঙ্ক।
 */
export async function recordPayment(
  customer: Customer,
  service: Service,
  cycleIndex: number,
  amount: number,
  method: string,
  paidDate: string,
): Promise<number> {
  const block = service === "wifi" ? customer.wifi : customer.dish;
  if (!block) throw new Error(`customer has no ${service} service`);
  const paymentId = paymentIdFor(customer.id, service, cycleIndex);
  const ref = doc(db, "payments", paymentId);
  const existing = await getDoc(ref);
  let alreadyPaid =
    existing.exists() && typeof existing.data().amount === "number" ? existing.data().amount : 0;

  // ডিশের পুরনো id-র পেমেন্ট সরিয়ে আনা (শুধু WiFi না থাকলে)।
  let legacyRef: ReturnType<typeof doc> | null = null;
  if (service === "dish" && !customer.wifi) {
    legacyRef = doc(db, "payments", paymentIdFor(customer.id, "wifi", cycleIndex));
    if (!existing.exists()) {
      const legacy = await getDoc(legacyRef);
      if (legacy.exists() && typeof legacy.data().amount === "number") {
        alreadyPaid = legacy.data().amount;
      }
    }
  }

  const total = Math.min(alreadyPaid + Math.max(0, amount), block.monthlyFee);
  const period = periodForCycle(block.connectionDate, cycleIndex);
  await setDoc(ref, {
    customerId: customer.id,
    service,
    cycleIndex,
    periodStart: period.start,
    periodEnd: period.end,
    amount: total,
    paidDate,
    method: method || "নগদ",
    // শেষ টাকা নেওয়ার সময় — খাতার "সাম্প্রতিক আদায়"-এ উপরে উঠবে।
    createdAt: serverTimestamp(),
  });
  // নতুন id-তে লেখা হয়ে গেলে পুরনো কপিটা আর রাখা যাবে না —
  // থাকলে একই টাকা দুইবার গোনা হতে পারে।
  if (legacyRef) await deleteDoc(legacyRef);
  return total;
}

/** একটা মাসের টিক পুরোপুরি তুলে দেওয়া (আংশিক দেওয়া থাকলেও)। */
export async function removePayment(
  customer: Customer,
  service: Service,
  cycleIndex: number,
): Promise<void> {
  await deleteDoc(doc(db, "payments", paymentIdFor(customer.id, service, cycleIndex)));
  // ডিশের পুরনো id-তে টাকা থাকলে সেটাও তুলতে হবে, নইলে টিক ফিরে আসবে।
  if (service === "dish" && !customer.wifi) {
    await deleteDoc(doc(db, "payments", paymentIdFor(customer.id, "wifi", cycleIndex)));
  }
}

/**
 * শুধু ডিশ থাকা কাস্টমারের সঙ্গে WiFi যোগ করার আগে ডিশের পুরনো
 * id-র পেমেন্টগুলো ডিশ id-তে সরিয়ে আনা। না সরালে WiFi যোগ হওয়ার
 * পর পুরনো id-র টাকা WiFi-র টাকা বলে গোনা হয়ে যেত।
 * `legacyPayments` = ওই কাস্টমারের legacy পেমেন্ট (resolvePayments-এর
 * আগের কাঁচা তালিকা থেকে)। সরানো পেমেন্টের সংখ্যা ফেরত দেয়।
 */
export async function migrateLegacyDishPayments(
  customerId: string,
  legacyPayments: Payment[],
): Promise<number> {
  let moved = 0;
  for (const p of legacyPayments) {
    if (p.customerId !== customerId || !p.legacy) continue;
    const targetId = paymentIdFor(customerId, "dish", p.cycleIndex);
    const targetRef = doc(db, "payments", targetId);
    const target = await getDoc(targetRef);
    if (!target.exists()) {
      await setDoc(targetRef, {
        customerId,
        service: "dish",
        cycleIndex: p.cycleIndex,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        amount: p.amount,
        paidDate: p.paidDate,
        method: p.method,
        createdAt: p.createdAt,
      });
      moved++;
    }
    await deleteDoc(doc(db, "payments", p.id));
  }
  return moved;
}
