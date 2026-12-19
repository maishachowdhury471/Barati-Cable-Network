import { useEffect, useMemo, useState } from "react";
import {
  bnDate,
  bnDateShort,
  bnMoney,
  bnNum,
  currentCycleIndex,
  cycleLabel,
  parseBnAmount,
  periodForCycle,
  routerUrl,
} from "../lib/bangla";
import type { CustomerView } from "../lib/customerView";
import {
  deleteCustomer,
  recordPayment,
  removePayment,
  type Customer,
  type Payment,
} from "../lib/store";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CardIcon,
  CheckCircleIcon,
  CircleIcon,
  ClockIcon,
  DishIcon,
  ExternalIcon,
  HalfCircleIcon,
  MapPinIcon,
  PencilIcon,
  PhoneIcon,
  RouterIcon,
  TrashIcon,
  WifiIcon,
  XIcon,
} from "./icons";
import { Avatar, LineToggle, ServiceBadge, Spinner } from "./ui";

/** ছাপানো সদস্য কার্ডের মাথার তথ্য। */
const PROPRIETOR = "মোঃ নজরুল ইসলাম";
const OWNER_MOBILES = ["01679-543188", "01317-089126"];

export function CustomerCardPage({
  customer,
  payments,
  today,
  onBack,
  onEdit,
  onPaySheetOpenChange,
  paySheetCloseSignal,
}: {
  customer: CustomerView | null;
  payments: Payment[];
  today: string;
  onBack: () => void;
  onEdit: (c: Customer) => void;
  /** বিল নেওয়ার শিট খোলা থাকলে ফোনের back বোতাম আগে শিটটাই বন্ধ করবে। */
  onPaySheetOpenChange: (open: boolean) => void;
  paySheetCloseSignal: number;
}) {
  const [method, setMethod] = useState("নগদ");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // বিল নেওয়ার শিট — কোন মাসের জন্য খোলা আছে।
  const [payCycle, setPayCycle] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payError, setPayError] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const c = customer;
  const currentCycle = c ? currentCycleIndex(c.connectionDate, today) : 0;
  const paidMap = useMemo(() => new Map(payments.map((p) => [p.cycleIndex, p])), [payments]);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const fullyPaidCount = c
    ? payments.filter((p) => p.amount >= c.monthlyFee).length
    : 0;
  // শুরু হয়ে যাওয়া মাসগুলোর বাকি অঙ্ক (সামনের মাস ধরা হয় না)।
  const dueStarted = c
    ? Array.from({ length: Math.min(Math.max(currentCycle, 0), 12) }, (_, i) => i + 1).reduce(
        (sum, idx) => sum + Math.max(0, c.monthlyFee - (paidMap.get(idx)?.amount ?? 0)),
        0,
      )
    : 0;

  function openPaySheet(cycleIndex: number) {
    if (!c) return;
    const remaining = Math.max(0, c.monthlyFee - (paidMap.get(cycleIndex)?.amount ?? 0));
    setPayCycle(cycleIndex);
    setPayAmount(remaining > 0 ? String(remaining) : "");
    setPayError("");
    setConfirmRemove(false);
    onPaySheetOpenChange(true);
  }

  function closePaySheet() {
    setPayCycle(null);
    setPayError("");
    setConfirmRemove(false);
    onPaySheetOpenChange(false);
  }

  // ফোনের back বোতাম: অ্যাপ শিট বন্ধের সংকেত পাঠালে শিট বন্ধ হবে।
  useEffect(() => {
    if (paySheetCloseSignal > 0) {
      setPayCycle(null);
      setPayError("");
      setConfirmRemove(false);
      onPaySheetOpenChange(false);
    }
    // শুধু সংকেত বদলালেই চলবে
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paySheetCloseSignal]);

  // পেজ ছেড়ে গেলে শিট খোলা আছে বলে ধরা হবে না।
  useEffect(() => () => onPaySheetOpenChange(false), [onPaySheetOpenChange]);

  const sheetPayment = payCycle != null ? paidMap.get(payCycle) : undefined;
  const sheetPaid = sheetPayment?.amount ?? 0;
  const sheetRemaining = c ? Math.max(0, c.monthlyFee - sheetPaid) : 0;

  async function confirmPay() {
    if (!c || payCycle == null || payBusy) return;
    const amount = parseBnAmount(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPayError("কত টাকা নিলেন, অঙ্কটা লিখুন");
      return;
    }
    if (!Number.isInteger(amount)) {
      setPayError("পুরো টাকার অঙ্ক লিখুন");
      return;
    }
    if (amount > sheetRemaining) {
      setPayError(`বাকি আছে ${bnMoney(sheetRemaining)} — এর বেশি নেওয়া যাবে না`);
      return;
    }
    setPayError("");
    setPayBusy(true);
    try {
      await recordPayment(c, payCycle, amount, method, today);
      closePaySheet();
    } catch {
      setPayError("আবার চেষ্টা করুন");
    } finally {
      setPayBusy(false);
    }
  }

  async function confirmRemovePayment() {
    if (!c || payCycle == null || payBusy) return;
    setPayError("");
    setPayBusy(true);
    try {
      await removePayment(c.id, payCycle);
      closePaySheet();
    } catch {
      setPayError("আবার চেষ্টা করুন");
    } finally {
      setPayBusy(false);
    }
  }

  async function onDelete() {
    if (!c || deleting) return;
    setDeleting(true);
    try {
      await deleteCustomer(c.id, payments);
      onBack();
    } finally {
      setDeleting(false);
    }
  }

  const WatermarkIcon = c?.service === "dish" ? DishIcon : WifiIcon;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-10 page-in">
      <header className="sticky top-0 z-20 bg-[var(--bg)]/90 backdrop-blur border-b border-[var(--border)]">
        <div className="px-4 py-3 max-w-3xl mx-auto flex items-center gap-2.5">
          <button
            onClick={onBack}
            aria-label="পেছনে যান"
            className="w-11 h-11 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-card flex items-center justify-center shrink-0 active:scale-[0.97] transition"
          >
            <ArrowLeftIcon className="w-5.5 h-5.5" />
          </button>
          <h1 className="text-lg font-bold leading-tight flex-1 truncate">{c ? c.name : "কাস্টমারের কার্ড"}</h1>
          {c && (
            <button
              onClick={() => onEdit(c)}
              aria-label="কাস্টমারের তথ্য বদলান"
              className="btn-soft shrink-0"
            >
              <PencilIcon className="w-4.5 h-4.5 text-[var(--accent)]" />
              বদলান
            </button>
          )}
        </div>
      </header>

      <main className="px-4 max-w-3xl mx-auto pt-4 space-y-5">
        {!c && <p className="text-[var(--red)]">কার্ড লোড করা যায়নি।</p>}
        {c && (
          <>
            {/* সদস্য কার্ড — ছাপানো কার্ডের মাথা + কাস্টমারের তথ্য */}
            <section className="card !rounded-3xl overflow-hidden" aria-label="সদস্য কার্ড">
              <div className="hero-gradient relative overflow-hidden text-white px-5 py-5">
                <WatermarkIcon className="w-44 h-44 absolute -right-6 -top-6 text-white/10" />
                <div className="relative">
                  <p className="text-xs text-white/80">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার কর্তৃক অনুমোদিত</p>
                  <div className="flex items-center gap-2.5 flex-wrap mt-1">
                    <h2 className="text-2xl font-bold leading-tight">বরাটি কেবল নেটওয়ার্ক</h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-[var(--accent-strong)] text-sm font-bold px-3 py-1">
                      <CardIcon className="w-4 h-4" />
                      সদস্য কার্ড
                    </span>
                  </div>
                  <p className="mt-1.5 font-semibold">প্রোঃ {PROPRIETOR}</p>
                  <p className="flex items-center gap-1.5 text-white/85 mt-0.5">
                    <PhoneIcon className="w-4 h-4 shrink-0" />
                    মোবাইল: {OWNER_MOBILES.map((m) => bnNum(m)).join(", ")}
                  </p>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start gap-3.5">
                  <Avatar name={c.name} className="w-14 h-14 text-2xl" />
                  <div className="flex-1 min-w-0">
                    <p className="flex items-center gap-2 flex-wrap">
                      <span className="text-2xl font-bold leading-tight">{c.name}</span>
                      <ServiceBadge service={c.service} />
                    </p>
                    {(c.gram || c.para) && (
                      <p className="flex items-center gap-1.5 text-[var(--dim)] mt-1">
                        <MapPinIcon className="w-4.5 h-4.5 shrink-0" />
                        {[c.gram ? `গ্রাম: ${c.gram}` : "", c.para ? `পাড়া: ${c.para}` : ""].filter(Boolean).join(" • ")}
                      </p>
                    )}
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 mt-5 text-base">
                  <div>
                    <dt className="text-sm text-[var(--dim)]">মোবাইল</dt>
                    <dd className="font-semibold">{bnNum(c.mobile)}</dd>
                  </div>
                  {c.fatherOrHusband && (
                    <div>
                      <dt className="text-sm text-[var(--dim)]">পিতা/স্বামী</dt>
                      <dd className="font-semibold">{c.fatherOrHusband}</dd>
                    </div>
                  )}
                  {c.address && (
                    <div className="col-span-2">
                      <dt className="text-sm text-[var(--dim)]">ঠিকানা</dt>
                      <dd className="font-semibold">{c.address}</dd>
                    </div>
                  )}
                  {c.reference && (
                    <div>
                      <dt className="text-sm text-[var(--dim)]">পরিচিতি</dt>
                      <dd className="font-semibold">{c.reference}</dd>
                    </div>
                  )}
                  {c.connectionFee > 0 && (
                    <div>
                      <dt className="text-sm text-[var(--dim)]">সংযোগ ফি (অফেরত যোগ্য)</dt>
                      <dd className="font-semibold">{bnMoney(c.connectionFee)}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-sm text-[var(--dim)]">মাসিক বিল</dt>
                    <dd className="font-semibold">{bnMoney(c.monthlyFee)}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[var(--dim)]">লাইন দেওয়া</dt>
                    <dd className="font-semibold">{bnDate(c.connectionDate)}</dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-[var(--border)]">
                  <p className="text-sm leading-relaxed">
                    {currentCycle >= 1 && currentCycle <= 12
                      ? `এখন ${cycleLabel(currentCycle)} চলছে`
                      : currentCycle === 0
                        ? "লাইন এখনো শুরু হয়নি"
                        : "১২ মাসের কার্ড শেষ হয়ে গেছে"}
                    <span className="block">
                      পুরো দেওয়া: {bnNum(fullyPaidCount)}/১২ মাস (মোট {bnMoney(totalPaid)})
                    </span>
                  </p>
                  <LineToggle status={c.lineStatus} customerId={c.id} large />
                </div>

                {c.service === "wifi" && (c.routerBrand || c.wifiName || c.routerIp) && (
                  <div className="mt-4 pt-4 border-t border-[var(--border)] text-base space-y-1.5">
                    <p className="font-bold flex items-center gap-2">
                      <RouterIcon className="w-5.5 h-5.5 text-[var(--accent)]" />
                      রাউটারের তথ্য
                    </p>
                    {c.wifiName && (
                      <p>WiFi নাম: <strong>{c.wifiName}</strong>{c.wifiPassword ? ` • পাসওয়ার্ড: ${c.wifiPassword}` : ""}</p>
                    )}
                    {(c.routerBrand || c.routerModel) && (
                      <p>রাউটার: {[c.routerBrand, c.routerModel].filter(Boolean).join(" ")}</p>
                    )}
                    {c.routerIp && <p>রাউটার IP: {c.routerIp}</p>}
                    {c.pppoeUser && (
                      <p>PPPoE ইউজার: {c.pppoeUser}{c.pppoePass ? ` • পাসওয়ার্ড: ${c.pppoePass}` : ""}</p>
                    )}
                    {c.onuInfo && <p>ONU: {c.onuInfo}</p>}
                    {routerUrl(c.routerIp) && (
                      <p className="pt-2">
                        <a
                          href={routerUrl(c.routerIp) ?? undefined}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="রাউটারে ঢুকুন"
                          className="btn-soft"
                        >
                          <ExternalIcon className="w-5 h-5 text-[var(--accent)]" />
                          রাউটারে ঢুকুন — IP লিখতে হবে না
                        </a>
                        <span className="block text-xs text-[var(--dim)] mt-1.5">
                          শুধু ওই বাড়ির ওয়াইফাইয়ে যুক্ত থাকলে খুলবে।
                        </span>
                      </p>
                    )}
                    {c.notes && <p className="text-[var(--dim)]">নোট: {c.notes}</p>}
                  </div>
                )}
                {c.service === "dish" && c.notes && (
                  <p className="text-[var(--dim)] mt-4 pt-4 border-t border-[var(--border)]">নোট: {c.notes}</p>
                )}
              </div>
            </section>

            {/* ১২ মাসের টেবিল — ছাপানো কার্ডের কলাম ধরে */}
            <section aria-label="১২ মাসের কার্ড">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <CalendarIcon className="w-5.5 h-5.5 text-[var(--accent)]" />
                ১২ মাসের কার্ড
              </h2>
              <p className="text-sm text-[var(--dim)] mt-1.5 leading-relaxed">
                যে মাসের বিল পেয়েছেন সেই সারিতে চাপ দিন — পুরোটা ({bnMoney(c.monthlyFee)}) বা আংশিক, অঙ্ক বসিয়ে নিতে পারবেন। আংশিক দিলে বাকিটা বকেয়া কলামে থেকে যাবে, পরে আবার দিলে যোগ হবে।
              </p>

              <div className="card !rounded-3xl overflow-hidden mt-3">
                <div
                  className="grid grid-cols-[1.55fr_1fr_0.8fr_0.8fr_0.85fr] gap-2 px-4 py-3 bg-[var(--surface2)] text-sm font-bold text-[var(--dim)]"
                  aria-hidden="true"
                >
                  <span>মাস</span>
                  <span>তারিখ</span>
                  <span className="text-right">ভাড়া</span>
                  <span className="text-right">নগদ</span>
                  <span className="text-right">বকেয়া</span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((idx) => {
                    const period = periodForCycle(c.connectionDate, idx);
                    const p = paidMap.get(idx);
                    const paidAmount = p?.amount ?? 0;
                    const remaining = Math.max(0, c.monthlyFee - paidAmount);
                    const full = paidAmount >= c.monthlyFee;
                    const partial = paidAmount > 0 && !full;
                    const isCurrent = currentCycle === idx;
                    const started = currentCycle >= idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => openPaySheet(idx)}
                        aria-label={`${cycleLabel(idx)} ${bnDate(period.start)} থেকে ${bnDate(period.end)} — ${
                          full
                            ? `পুরো বিল দেওয়া হয়েছে ${bnMoney(paidAmount)}`
                            : partial
                              ? `আংশিক দেওয়া ${bnNum(paidAmount)}/${bnNum(c.monthlyFee)}, বাকি ${bnMoney(remaining)} — বাকি টাকা নিতে চাপ দিন`
                              : `বিল বাকি ${bnMoney(remaining)} — টাকা নিতে চাপ দিন`
                        }`}
                        className={`grid grid-cols-[1.55fr_1fr_0.8fr_0.8fr_0.85fr] gap-2 items-center w-full px-4 py-3 text-left transition active:scale-[0.995] ${
                          full
                            ? "bg-[var(--accent-light)]/60"
                            : partial
                              ? "bg-[var(--amber-light)]/70"
                              : isCurrent
                                ? "bg-[var(--amber-light)]/40"
                                : "bg-[var(--surface)]"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-bold leading-tight">
                            {full ? (
                              <CheckCircleIcon className="w-5 h-5 shrink-0 text-[var(--accent)]" />
                            ) : partial ? (
                              <HalfCircleIcon className="w-5 h-5 shrink-0 text-[var(--amber)]" />
                            ) : isCurrent ? (
                              <ClockIcon className="w-5 h-5 shrink-0 text-[var(--amber)]" />
                            ) : (
                              <CircleIcon className="w-5 h-5 shrink-0 text-[var(--border)]" />
                            )}
                            {cycleLabel(idx)}
                            {isCurrent && (
                              <span className="rounded-full bg-[var(--amber)] text-white text-xs font-bold px-2 py-0.5 shrink-0">
                                চলতি
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-[var(--dim)] mt-0.5 leading-snug">
                            {bnDateShort(period.start)} – {bnDateShort(period.end)}
                          </span>
                          {partial && (
                            <span className="block text-xs font-bold text-[var(--amber)] mt-0.5">
                              আংশিক — {bnNum(paidAmount)}/{bnNum(c.monthlyFee)}, বাকি {bnNum(remaining)}
                            </span>
                          )}
                        </span>
                        <span className="text-sm">
                          {p ? (
                            <>
                              {bnDateShort(p.paidDate)}
                              <span className="block text-xs text-[var(--dim)]">{p.method}</span>
                            </>
                          ) : (
                            <span className="text-[var(--dim)]">—</span>
                          )}
                        </span>
                        <span className="text-right font-semibold">{bnNum(c.monthlyFee)}</span>
                        <span className={`text-right font-semibold ${paidAmount > 0 ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
                          {paidAmount > 0 ? bnNum(paidAmount) : "—"}
                        </span>
                        <span
                          className={`text-right font-bold ${
                            remaining === 0
                              ? "text-[var(--dim)]"
                              : started
                                ? "text-[var(--amber)]"
                                : "text-[var(--dim)]"
                          }`}
                        >
                          {remaining === 0 ? "—" : bnNum(remaining)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-[1.55fr_1fr_0.8fr_0.8fr_0.85fr] gap-2 items-center px-4 py-3 bg-[var(--surface2)] font-bold">
                  <span>মোট</span>
                  <span className="text-[var(--dim)]">—</span>
                  <span className="text-right">{bnNum(c.monthlyFee * 12)}</span>
                  <span className="text-right text-[var(--accent)]">{bnNum(totalPaid)}</span>
                  <span className={`text-right ${dueStarted > 0 ? "text-[var(--amber)]" : "text-[var(--dim)]"}`}>
                    {dueStarted > 0 ? bnNum(dueStarted) : "—"}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[var(--dim)] mt-2">
                বকেয়ার মোট শুধু শুরু হয়ে যাওয়া মাসগুলোর — সামনের মাস ধরা হয়নি।
              </p>
            </section>

            <section className="rounded-3xl bg-[var(--surface2)] p-5 text-sm leading-relaxed">
              <p>
                এই সদস্য কার্ডটাই আগে কাগজে থাকত — কাস্টমারের কাছেও একটা, মালিকের কাছেও একটা। এখন দুটোই এই এক ডিজিটাল কার্ডে: এখানে টাকা নিলেই হিসাব থেকে যাবে, আলাদা খাতায় লিখতে হবে না। আংশিক টাকা দিলে বাকিটা বকেয়া কলামে থাকবে।
              </p>
            </section>

            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                aria-label="কাস্টমার মুছে ফেলুন"
                className="w-full rounded-full border border-[var(--red)] text-[var(--red)] font-bold py-3.5 bg-[var(--surface)] inline-flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <TrashIcon className="w-5 h-5" />
                কাস্টমার মুছে ফেলুন
              </button>
            ) : (
              <div className="rounded-3xl border-2 border-[var(--red)] bg-[var(--surface)] p-5 shadow-card">
                <p className="font-bold">সত্যিই {c.name}-কে মুছে ফেলবেন? তার সব বিলের হিসাবও মুছে যাবে।</p>
                <div className="flex gap-2.5 mt-4">
                  <button
                    onClick={() => void onDelete()}
                    disabled={deleting}
                    aria-label="হ্যাঁ, মুছে ফেলুন"
                    className="flex-1 rounded-full bg-[#dc2626] text-white font-bold py-3.5 inline-flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.98] transition"
                  >
                    {deleting && <Spinner />}
                    হ্যাঁ, মুছুন
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                    aria-label="না, থাক"
                    className="flex-1 btn-soft !py-3.5"
                  >
                    না, থাক
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* বিল নেওয়ার শিট — পুরোটা বা আংশিক */}
      {c && payCycle != null && (
        <div
          className="fixed inset-0 z-30 bg-black/50 overflow-y-auto fade-in"
          role="dialog"
          aria-modal="true"
          aria-label={`${cycleLabel(payCycle)}ের বিল নিন`}
        >
          <div className="min-h-full flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="sheet-up w-full max-w-lg bg-[var(--bg)] rounded-t-3xl sm:rounded-3xl p-5 shadow-lift">
              <div className="w-12 h-1.5 rounded-full bg-[var(--border)] mx-auto sm:hidden" />
              <div className="flex items-center justify-between mt-2 sm:mt-0">
                <h2 className="text-xl font-bold">{cycleLabel(payCycle)}ের বিল</h2>
                <button
                  onClick={closePaySheet}
                  aria-label="বন্ধ করুন"
                  className="w-11 h-11 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-card flex items-center justify-center active:scale-[0.97] transition"
                >
                  <XIcon className="w-5.5 h-5.5" />
                </button>
              </div>
              <p className="text-sm text-[var(--dim)] mt-1">
                {c.name} • {bnDateShort(periodForCycle(c.connectionDate, payCycle).start)} –{" "}
                {bnDateShort(periodForCycle(c.connectionDate, payCycle).end)}
              </p>

              <div className="rounded-2xl bg-[var(--surface2)] px-4 py-3 mt-4 text-base leading-relaxed">
                ভাড়া <strong>{bnMoney(c.monthlyFee)}</strong>
                {sheetPaid > 0 && (
                  <>
                    {" • "}দেওয়া <strong className="text-[var(--accent)]">{bnMoney(sheetPaid)}</strong>
                  </>
                )}
                {sheetRemaining > 0 ? (
                  <>
                    {" • "}বাকি <strong className="text-[var(--amber)]">{bnMoney(sheetRemaining)}</strong>
                  </>
                ) : (
                  <span className="block text-[var(--accent)] font-bold mt-0.5">
                    পুরো বিল দেওয়া হয়েছে
                    {sheetPayment ? ` — ${bnDate(sheetPayment.paidDate)} • ${sheetPayment.method}` : ""}
                  </span>
                )}
              </div>

              {sheetRemaining > 0 && (
                <div className="space-y-4 mt-4">
                  <div>
                    <label htmlFor="pay-amount" className="font-semibold block mb-1.5">
                      কত টাকা নিলেন? (টাকা)
                    </label>
                    <input
                      id="pay-amount"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      inputMode="numeric"
                      aria-label="নেওয়া টাকার অঙ্ক"
                      className="field text-lg font-bold"
                    />
                    <p className="text-xs text-[var(--dim)] mt-1">
                      বাকি আছে {bnMoney(sheetRemaining)} — এর বেশি নেওয়া যাবে না। আংশিক নিলে বাকিটা বকেয়া থাকবে, পরে আবার দিলে যোগ হবে।
                    </p>
                  </div>
                  <div>
                    <label htmlFor="pay-method" className="font-semibold block mb-1.5">
                      টাকা নেওয়ার মাধ্যম
                    </label>
                    <select
                      id="pay-method"
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                      aria-label="টাকা নেওয়ার মাধ্যম"
                      className="field font-semibold"
                    >
                      <option value="নগদ">নগদ</option>
                      <option value="বিকাশ">বিকাশ</option>
                      <option value="ব্যাংক">ব্যাংক</option>
                    </select>
                  </div>
                </div>
              )}

              {payError && (
                <p className="text-[var(--red)] font-semibold mt-3" role="alert">{payError}</p>
              )}

              <div className="mt-5 space-y-2.5">
                {sheetRemaining > 0 && (
                  <button
                    onClick={() => void confirmPay()}
                    disabled={payBusy}
                    aria-label="টাকা নেওয়া সেভ করুন"
                    className="btn-primary w-full !py-4 text-lg"
                  >
                    {payBusy ? <Spinner /> : <CheckCircleIcon className="w-5.5 h-5.5" />}
                    {payBusy ? "সেভ হচ্ছে…" : "টাকা নিলাম"}
                  </button>
                )}
                {sheetPayment && !confirmRemove && (
                  <button
                    onClick={() => setConfirmRemove(true)}
                    disabled={payBusy}
                    aria-label="এই মাসের টিক তুলে দিন"
                    className="w-full rounded-full border border-[var(--red)] text-[var(--red)] font-bold py-3 bg-[var(--surface)] disabled:opacity-60 active:scale-[0.99] transition"
                  >
                    টিক তুলে দিন
                  </button>
                )}
                {sheetPayment && confirmRemove && (
                  <div className="rounded-2xl border-2 border-[var(--red)] bg-[var(--surface)] p-4">
                    <p className="font-bold text-sm leading-relaxed">
                      সত্যিই টিক তুলবেন? {cycleLabel(payCycle)}ে দেওয়া {bnMoney(sheetPaid)} হিসাব থেকে মুছে যাবে।
                    </p>
                    <div className="flex gap-2.5 mt-3">
                      <button
                        onClick={() => void confirmRemovePayment()}
                        disabled={payBusy}
                        aria-label="হ্যাঁ, টিক তুলুন"
                        className="flex-1 rounded-full bg-[#dc2626] text-white font-bold py-3 inline-flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.98] transition"
                      >
                        {payBusy && <Spinner />}
                        হ্যাঁ, তুলুন
                      </button>
                      <button
                        onClick={() => setConfirmRemove(false)}
                        disabled={payBusy}
                        aria-label="না, থাক"
                        className="flex-1 btn-soft !py-3"
                      >
                        না, থাক
                      </button>
                    </div>
                  </div>
                )}
                {sheetRemaining === 0 && !confirmRemove && (
                  <button
                    onClick={closePaySheet}
                    aria-label="বন্ধ করুন"
                    className="btn-soft w-full !py-3.5"
                  >
                    বন্ধ করুন
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
