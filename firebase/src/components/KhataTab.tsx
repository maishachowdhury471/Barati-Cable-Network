import { useMemo } from "react";
import { bnDate, bnDateShort, bnMoney, bnNum, cycleLabel } from "../lib/bangla";
import type { CustomerView } from "../lib/customerView";
import type { Payment, Service } from "../lib/store";
import { BookIcon, CalendarIcon, CardIcon, CheckCircleIcon, ClockIcon, HalfCircleIcon } from "./icons";
import { Avatar, EmptyState, SectionHeader, ServiceBadge, ServiceBadges } from "./ui";

export function KhataTab({
  section,
  views,
  payments,
  onOpenCustomer,
}: {
  section: Service;
  views: CustomerView[];
  payments: Payment[];
  onOpenCustomer: (id: string) => void;
}) {
  const sectionLabel = section === "wifi" ? "ওয়াইফাই" : "ডিশ লাইন";
  const dueRows = useMemo(() => {
    const rows = views
      .filter((c) => c.currentCycle >= 1 && c.currentCycle <= 12 && !c.paidCurrentCycle)
      .map((c) => ({
        customerId: c.id,
        name: c.name,
        mobile: c.mobile,
        service: c.service,
        hasWifi: !!c.wifi,
        hasDish: !!c.dish,
        monthlyFee: c.monthlyFee,
        paidAmount: c.currentPaidAmount,
        dueAmount: c.currentDueAmount,
        partial: c.partialCurrentCycle,
        currentCycle: c.currentCycle,
        periodStart: c.currentPeriodStart ?? "",
        periodEnd: c.currentPeriodEnd ?? "",
      }));
    // Earliest period end first — whoever is most overdue surfaces first.
    rows.sort((a, b) => a.periodEnd.localeCompare(b.periodEnd));
    return rows;
  }, [views]);

  const recentPayments = useMemo(() => {
    const byId = new Map(views.map((v) => [v.id, v]));
    return payments.slice(0, 100).map((p) => {
      const owner = byId.get(p.customerId);
      return {
        ...p,
        name: owner?.name ?? "—",
        mobile: owner?.mobile ?? "",
        service: p.service,
        hasWifi: !!owner?.wifi,
        hasDish: !!owner?.dish,
        // মাসিক বিলের কম জমা থাকলে আংশিক আদায়।
        partial: owner != null && p.amount < owner.monthlyFee,
        monthlyFee: owner?.monthlyFee ?? p.amount,
      };
    });
  }, [payments, views, section]);

  const totalCollectedAll = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalDue = dueRows.reduce((sum, r) => sum + r.dueAmount, 0);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-3" aria-label="খাতার সারসংক্ষেপ">
        <div className="hero-gradient rounded-3xl text-white p-5 shadow-lift relative overflow-hidden">
          <CardIcon className="w-24 h-24 absolute -right-4 -bottom-4 text-white/10" />
          <div className="relative">
            <p className="text-sm text-white/85">{sectionLabel} — সব মিলিয়ে আদায়</p>
            <p className="text-3xl font-bold mt-1 leading-tight">{bnMoney(totalCollectedAll)}</p>
          </div>
        </div>
        <div className="card !rounded-3xl p-5 relative overflow-hidden">
          <ClockIcon className="w-24 h-24 absolute -right-4 -bottom-4 text-[var(--amber)]/10" />
          <div className="relative">
            <p className="text-sm text-[var(--dim)]">{sectionLabel} — চলতি মাসে বাকি</p>
            <p className="text-3xl font-bold mt-1 leading-tight text-[var(--amber)]">
              {bnMoney(totalDue)}
            </p>
          </div>
        </div>
      </section>

      <section aria-label="বকেয়া তালিকা">
        <SectionHeader title={`${sectionLabel} — বকেয়া, চলতি মাসের বিল বাকি যাদের`} />
        {dueRows.length === 0 ? (
          <div className="mt-3">
            <EmptyState icon={<CheckCircleIcon className="w-7 h-7" />} title="কারো চলতি মাসের বিল বাকি নেই" />
          </div>
        ) : (
          <div className="space-y-3 mt-3">
            {dueRows.map((r) => (
              <button
                key={r.customerId}
                onClick={() => onOpenCustomer(r.customerId)}
                aria-label={`${r.name} এর কার্ড খুলুন`}
                className="card w-full text-left p-4 flex items-center gap-3 active:scale-[0.99] transition"
              >
                <Avatar name={r.name} />
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-bold text-lg leading-tight truncate">{r.name}</span>
                    <ServiceBadges wifi={r.hasWifi} dish={r.hasDish} />
                  </span>
                  <span className="flex items-center gap-1.5 text-sm text-[var(--dim)] mt-0.5">
                    <CalendarIcon className="w-4 h-4 shrink-0" />
                    {bnNum(r.mobile)} • {cycleLabel(r.currentCycle)}: {bnDate(r.periodStart)} – {bnDate(r.periodEnd)}
                  </span>
                  {r.partial && (
                    <span className="block text-sm font-semibold text-[var(--amber)] mt-0.5">
                      আংশিক দেওয়া {bnNum(r.paidAmount)}/{bnNum(r.monthlyFee)} টাকা
                    </span>
                  )}
                </span>
                <span className="rounded-full bg-[var(--amber-light)] text-[var(--amber)] font-bold px-3 py-1.5 shrink-0">
                  {bnMoney(r.dueAmount)} বাকি
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section aria-label="সাম্প্রতিক আদায়">
        <SectionHeader title="সাম্প্রতিক আদায়" />
        {recentPayments.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<BookIcon className="w-7 h-7" />}
              title="এখনো কোনো বিল নেওয়া হয়নি"
              hint="কাস্টমারের কার্ডে মাসে টিক দিলে এখানে আসবে।"
            />
          </div>
        ) : (
          <div className="space-y-3 mt-3">
            {recentPayments.map((p) => (
              <button
                key={p.id}
                onClick={() => onOpenCustomer(p.customerId)}
                aria-label={`${p.name} এর কার্ড খুলুন`}
                className="card w-full text-left p-4 flex items-center gap-3 active:scale-[0.99] transition"
              >
                <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                  p.partial
                    ? "bg-[var(--amber-light)] text-[var(--amber)]"
                    : "bg-[var(--accent-light)] text-[var(--accent)]"
                }`}>
                  {p.partial ? <HalfCircleIcon className="w-6 h-6" /> : <CheckCircleIcon className="w-6 h-6" />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-bold leading-tight truncate">
                      {p.name} — {cycleLabel(p.cycleIndex)}
                    </span>
                    {p.hasWifi || p.hasDish ? (
                      <ServiceBadges wifi={p.hasWifi} dish={p.hasDish} />
                    ) : (
                      <ServiceBadge service={p.service} />
                    )}
                  </span>
                  <span className="block text-sm text-[var(--dim)] mt-0.5">
                    {p.periodStart ? `${bnDateShort(p.periodStart)} – ${bnDateShort(p.periodEnd)}` : ""} • দেওয়া: {bnDate(p.paidDate)} • {p.method}
                    {p.partial ? ` • বাকি ${bnMoney(p.monthlyFee - p.amount)}` : ""}
                  </span>
                </span>
                <span className="text-right shrink-0">
                  <span className="block font-bold text-[var(--accent)]">{bnMoney(p.amount)}</span>
                  {p.partial && (
                    <span className="block text-xs font-bold text-[var(--amber)]">আংশিক</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
