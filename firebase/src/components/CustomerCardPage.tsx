import { useMemo, useState } from "react";
import {
  bnDate,
  bnDateShort,
  bnMoney,
  bnNum,
  currentCycleIndex,
  cycleLabel,
  periodForCycle,
  routerUrl,
} from "../lib/bangla";
import type { CustomerView } from "../lib/customerView";
import { deleteCustomer, togglePayment, type Customer, type Payment } from "../lib/store";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircleIcon,
  CircleIcon,
  ClockIcon,
  ExternalIcon,
  MapPinIcon,
  PencilIcon,
  PhoneIcon,
  RouterIcon,
  TrashIcon,
} from "./icons";
import { Avatar, LineToggle, ServiceBadge, Spinner } from "./ui";

export function CustomerCardPage({
  customer,
  payments,
  today,
  onBack,
  onEdit,
}: {
  customer: CustomerView | null;
  payments: Payment[];
  today: string;
  onBack: () => void;
  onEdit: (c: Customer) => void;
}) {
  const [method, setMethod] = useState("নগদ");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [payError, setPayError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyCycle, setBusyCycle] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const c = customer;
  const currentCycle = c ? currentCycleIndex(c.connectionDate, today) : 0;
  const paidMap = useMemo(() => new Map(payments.map((p) => [p.cycleIndex, p])), [payments]);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

  async function onTogglePay(cycleIndex: number) {
    if (!c || busy) return;
    setPayError("");
    setBusy(true);
    setBusyCycle(cycleIndex);
    try {
      await togglePayment(c, cycleIndex, method, today);
    } catch {
      setPayError("আবার চেষ্টা করুন");
    } finally {
      setBusy(false);
      setBusyCycle(null);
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
            <section className="card !rounded-3xl p-5" aria-label="কাস্টমারের তথ্য">
              <div className="flex items-start gap-3.5">
                <Avatar name={c.name} className="w-14 h-14 text-2xl" />
                <div className="flex-1 min-w-0">
                  <p className="flex items-center gap-2 flex-wrap">
                    <span className="text-2xl font-bold leading-tight">{c.name}</span>
                    <ServiceBadge service={c.service} />
                  </p>
                  <p className="flex items-center gap-1.5 text-[var(--dim)] mt-1">
                    <PhoneIcon className="w-4.5 h-4.5 shrink-0" />
                    {bnNum(c.mobile)}{c.address ? ` • ${c.address}` : ""}
                  </p>
                  {(c.gram || c.para) && (
                    <p className="flex items-center gap-1.5 text-[var(--dim)] mt-1">
                      <MapPinIcon className="w-4.5 h-4.5 shrink-0" />
                      {[c.gram ? `গ্রাম: ${c.gram}` : "", c.para ? `পাড়া: ${c.para}` : ""].filter(Boolean).join(" • ")}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-[var(--border)]">
                <div className="text-sm leading-relaxed">
                  <p>লাইন দেওয়া: <strong>{bnDate(c.connectionDate)}</strong></p>
                  <p>মাসিক বিল: <strong>{bnMoney(c.monthlyFee)}</strong></p>
                </div>
                <LineToggle status={c.lineStatus} customerId={c.id} large />
              </div>
              <p className="text-sm text-[var(--dim)] mt-3">
                {currentCycle >= 1 && currentCycle <= 12
                  ? `এখন ${cycleLabel(currentCycle)} চলছে`
                  : currentCycle === 0
                    ? "লাইন এখনো শুরু হয়নি"
                    : "১২ মাসের কার্ড শেষ হয়ে গেছে"}
                {" • "}মোট দেওয়া: {bnNum(paidMap.size)}/১২ মাস ({bnMoney(totalPaid)})
              </p>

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
            </section>

            <section aria-label="১২ মাসের কার্ড">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <CalendarIcon className="w-5.5 h-5.5 text-[var(--accent)]" />
                  ১২ মাসের কার্ড
                </h2>
                <div className="flex items-center gap-2">
                  <label htmlFor="pay-method" className="text-sm font-semibold">টাকা নেওয়া:</label>
                  <select
                    id="pay-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    aria-label="টাকা নেওয়ার মাধ্যম"
                    className="field !w-auto !rounded-full !py-2 font-semibold"
                  >
                    <option value="নগদ">নগদ</option>
                    <option value="বিকাশ">বিকাশ</option>
                    <option value="ব্যাংক">ব্যাংক</option>
                  </select>
                </div>
              </div>
              <p className="text-sm text-[var(--dim)] mt-1.5 leading-relaxed">
                যে মাসের বিল পেয়েছেন, সেই ঘরে চাপ দিলে টিক পড়বে ({bnMoney(c.monthlyFee)})। আবার চাপ দিলে টিক উঠে যাবে। প্রতিটা মাসের শুরু-শেষ তারিখ ঘরেই লেখা আছে।
              </p>
              {payError && <p className="text-[var(--red)] mt-2">{payError}</p>}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((idx) => {
                  const period = periodForCycle(c.connectionDate, idx);
                  const p = paidMap.get(idx);
                  const paid = !!p;
                  const isCurrent = currentCycle === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => void onTogglePay(idx)}
                      disabled={busy}
                      aria-label={`${cycleLabel(idx)} ${bnDate(period.start)} থেকে ${bnDate(period.end)} — ${paid ? "বিল দেওয়া হয়েছে, টিক তুলতে চাপ দিন" : "বিল বাকি, টিক দিতে চাপ দিন"}`}
                      aria-pressed={paid}
                      className={`rounded-3xl border-2 p-3.5 text-left min-h-[104px] shadow-card transition active:scale-[0.98] disabled:opacity-60 ${
                        paid
                          ? "bg-[var(--accent-light)] border-[var(--accent)]"
                          : isCurrent
                            ? "bg-[var(--amber-light)] border-[var(--amber)]"
                            : "bg-[var(--surface)] border-[var(--border)]"
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="font-bold">{cycleLabel(idx)}</span>
                        {busyCycle === idx ? (
                          <Spinner className="w-5 h-5 text-[var(--accent)]" />
                        ) : paid ? (
                          <CheckCircleIcon className="w-6 h-6 text-[var(--accent)]" />
                        ) : isCurrent ? (
                          <ClockIcon className="w-6 h-6 text-[var(--amber)]" />
                        ) : (
                          <CircleIcon className="w-6 h-6 text-[var(--border)]" />
                        )}
                      </span>
                      <span className="block text-sm mt-1.5 leading-snug">
                        {bnDateShort(period.start)} –<br />{bnDateShort(period.end)}
                      </span>
                      <span className="block text-sm font-semibold mt-1">
                        {paid && p ? `দেওয়া • ${bnMoney(p.amount)}` : `${bnMoney(c.monthlyFee)} বাকি`}
                      </span>
                      {paid && p && (
                        <span className="block text-xs text-[var(--dim)] mt-0.5">
                          {bnDateShort(p.paidDate)} • {p.method}
                        </span>
                      )}
                      {isCurrent && !paid && (
                        <span className="block text-xs font-bold text-[var(--amber)] mt-0.5">চলতি মাস</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl bg-[var(--surface2)] p-5 text-sm leading-relaxed">
              <p>
                এই কার্ডটাই আগে কাগজে থাকত — কাস্টমারের কাছেও একটা, মালিকের কাছেও একটা। এখন দুটোই এই এক ডিজিটাল কার্ডে: এখানে টিক দিলেই হিসাব থেকে যাবে, আলাদা খাতায় লিখতে হবে না।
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
    </div>
  );
}
