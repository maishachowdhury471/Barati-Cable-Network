import { bnDateShort, bnMoney, bnNum, cycleLabel } from "../lib/bangla";
import type { CustomerFilter, CustomerView, NetworkSummary } from "../lib/customerView";
import type { Service } from "../lib/store";
import {
  AlertCircleIcon,
  BookIcon,
  CalendarIcon,
  CardIcon,
  CheckCircleIcon,
  ClockIcon,
  DishIcon,
  MapPinIcon,
  PlusIcon,
  RouterIcon,
  UserPlusIcon,
  UsersIcon,
  WifiIcon,
  WifiOffIcon,
  type IconProps,
} from "./icons";
import { Avatar, EmptyState, SearchField, SectionHeader, ServiceBadges, StatusChip } from "./ui";

interface QuickAction {
  label: string;
  Icon: (props: IconProps) => React.ReactNode;
  onTap: () => void;
}

export function HomeTab({
  section,
  summary,
  combined,
  query,
  onQueryChange,
  onSearchSubmit,
  onOpenCustomer,
  onGoCustomers,
  onGoKhata,
  onGoRouters,
  onSwitchSection,
  onAddCustomer,
}: {
  section: Service;
  summary: NetworkSummary;
  combined: NetworkSummary;
  query: string;
  onQueryChange: (value: string) => void;
  onSearchSubmit: () => void;
  onOpenCustomer: (id: string) => void;
  onGoCustomers: (filter: CustomerFilter) => void;
  onGoKhata: () => void;
  onGoRouters: () => void;
  onSwitchSection: (section: Service) => void;
  onAddCustomer: () => void;
}) {
  const {
    totalCustomers,
    lineOn,
    paidCurrentCount,
    partialCurrentCount,
    dueViews,
    collectedCurrentCycle,
    dueAmount,
    totalCollectedAll,
  } = summary;

  // অগ্রগতি টাকার হিসাবে — আংশিক আদায়ও এতে ধরা পড়ে।
  const cycleTotal = collectedCurrentCycle + dueAmount;
  const collectedPercent = cycleTotal > 0 ? Math.round((collectedCurrentCycle / cycleTotal) * 100) : 0;

  const isWifi = section === "wifi";
  const sectionLabel = isWifi ? "ওয়াইফাই" : "ডিশ লাইন";
  const SectionIcon = isWifi ? WifiIcon : DishIcon;

  const quickActions: QuickAction[] = [
    { label: "কাস্টমার", Icon: UsersIcon, onTap: () => onGoCustomers("all") },
    { label: "বিল বাকি", Icon: ClockIcon, onTap: () => onGoCustomers("due") },
    { label: "বিল দিয়েছে", Icon: CheckCircleIcon, onTap: () => onGoCustomers("paid") },
    { label: "লাইন চালু", Icon: SectionIcon, onTap: () => onGoCustomers("on") },
    { label: "লাইন বন্ধ", Icon: WifiOffIcon, onTap: () => onGoCustomers("off") },
    { label: "খাতা", Icon: BookIcon, onTap: onGoKhata },
    // রাউটার শুধু ওয়াইফাই section-এ; ডিশে ওই জায়গায় ওয়াইফাই section-এ যাওয়ার টাইল।
    isWifi
      ? { label: "রাউটার", Icon: RouterIcon, onTap: onGoRouters }
      : { label: "WiFi দেখুন", Icon: WifiIcon, onTap: () => onSwitchSection("wifi") },
    { label: "নতুন কাস্টমার", Icon: UserPlusIcon, onTap: onAddCustomer },
  ];

  const stats = [
    { label: "মোট কাস্টমার", value: bnNum(totalCustomers), Icon: UsersIcon },
    { label: "লাইন চালু", value: bnNum(lineOn), Icon: SectionIcon },
    { label: "এই মাসে সংগ্রহ", value: bnMoney(collectedCurrentCycle), Icon: CardIcon },
    { label: "বকেয়া", value: bnNum(dueViews.length), Icon: AlertCircleIcon },
  ];

  return (
    <div className="space-y-6">
      <SearchField
        id="home-search"
        label="কাস্টমার খুঁজুন"
        value={query}
        onChange={onQueryChange}
        onSubmit={onSearchSubmit}
        onFilter={onSearchSubmit}
        placeholder="নাম, মোবাইল, গ্রাম বা পাড়া দিয়ে খুঁজুন…"
      />

      {/* Hero summary banner */}
      <section aria-label="এই মাসের হিসাব" className="hero-gradient relative overflow-hidden rounded-3xl text-white p-5 shadow-lift">
        <SectionIcon className="w-56 h-56 absolute -right-8 -top-8 text-white/10" />
        <div className="relative">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
            <SectionIcon className="w-4 h-4" />
            {sectionLabel} section • মোট লাইন {bnNum(totalCustomers)}টি
          </p>
          <p className="text-base text-white/85 mt-3">{sectionLabel} — চলতি মাসে আদায় হয়েছে</p>
          <p className="text-4xl font-bold mt-1 leading-tight">{bnMoney(collectedCurrentCycle)}</p>
          <p className="text-sm text-white/85 mt-1.5">
            {bnNum(paidCurrentCount)} জন পুরো বিল দিয়েছেন
            {partialCurrentCount > 0 ? ` • ${bnNum(partialCurrentCount)} জন আংশিক` : ""}
            {" • "}মোট আদায় (সব মাস) {bnMoney(totalCollectedAll)}
          </p>

          <div className="mt-4" aria-hidden="true">
            <div className="h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${collectedPercent}%` }}
              />
            </div>
          </div>
          <p className="font-bold text-lg mt-3">
            বাকি আছে: {bnNum(dueViews.length)} জন — {bnMoney(dueAmount)}
          </p>
          <p className="text-sm text-white/80 mt-0.5">
            প্রত্যেকের চলতি মাস তার লাইন দেওয়ার তারিখ ধরে গোনা হয়।
          </p>
          <p className="mt-3 rounded-2xl bg-white/10 px-3.5 py-2.5 text-sm leading-relaxed">
            দুই section মিলিয়ে চলতি মাসে সংগ্রহ <strong>{bnMoney(combined.collectedCurrentCycle)}</strong>
            {" • "}বকেয়া <strong>{bnNum(combined.dueViews.length)} জন — {bnMoney(combined.dueAmount)}</strong>
          </p>

          <div className="flex gap-2.5 mt-5">
            <button
              onClick={onAddCustomer}
              aria-label="নতুন কাস্টমার যোগ করুন"
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[var(--accent-strong)] font-bold px-5 py-2.5 shadow-card active:scale-[0.98] transition"
            >
              <PlusIcon className="w-5 h-5" />
              নতুন কাস্টমার
            </button>
            <button
              onClick={onGoKhata}
              aria-label="বকেয়া দেখুন"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/60 text-white font-bold px-5 py-2.5 active:scale-[0.98] transition"
            >
              <BookIcon className="w-5 h-5" />
              বকেয়া দেখুন
            </button>
          </div>
        </div>
      </section>

      {/* Quick actions */}
      <section aria-label="দ্রুত কাজ">
        <SectionHeader title="দ্রুত কাজ" actionLabel="সব কাস্টমার" onAction={() => onGoCustomers("all")} />
        <div className="grid grid-cols-4 gap-3 mt-3">
          {quickActions.map(({ label, Icon, onTap }) => (
            <button
              key={label}
              onClick={onTap}
              aria-label={label}
              className="bg-[var(--surface2)] rounded-2xl py-4 px-1 flex flex-col items-center gap-2 active:scale-[0.97] transition"
            >
              <Icon className="w-7 h-7 text-[var(--accent)]" />
              <span className="text-sm font-semibold text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Due customers */}
      <section aria-label="যাদের বিল বাকি">
        <SectionHeader title={`${sectionLabel} — যাদের চলতি মাসের বিল বাকি`} actionLabel="সব দেখুন" onAction={onGoKhata} />
        {dueViews.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<CheckCircleIcon className="w-7 h-7" />}
              title="কারো বিল বাকি নেই"
              hint={
                totalCustomers === 0
                  ? isWifi
                    ? "ওয়াইফাই কাস্টমার যোগ করলে এখানে হিসাব দেখা যাবে।"
                    : "ডিশ লাইন কাস্টমার যোগ করলে এখানে হিসাব দেখা যাবে।"
                  : "এই section-এর সবার চলতি মাসের বিল দেওয়া হয়ে গেছে।"
              }
            />
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x -mx-4 px-4 pt-3 pb-2">
            {dueViews.slice(0, 10).map((c) => (
              <DueCard key={c.id} customer={c} onOpen={() => onOpenCustomer(c.id)} />
            ))}
          </div>
        )}
      </section>

      {/* Stat row */}
      <section aria-label="সারসংক্ষেপ" className="card grid grid-cols-4 divide-x divide-[var(--border)] py-4">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="flex flex-col items-center gap-1 px-1 text-center">
            <span className="w-10 h-10 rounded-full bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center">
              <Icon className="w-5.5 h-5.5" />
            </span>
            <span className="font-bold leading-tight">{value}</span>
            <span className="text-xs text-[var(--dim)] leading-tight">{label}</span>
          </div>
        ))}
      </section>

      {/* How the 12-month card is counted */}
      <section className="rounded-3xl bg-[var(--surface2)] p-5 text-sm leading-relaxed">
        <p className="font-bold text-base flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-[var(--accent)]" />
          কার্ড কীভাবে গোনা হয়?
        </p>
        <p className="mt-1.5">
          যেদিন লাইন দেওয়া হবে, সেদিন থেকে ১২ মাস। যেমন ১০ নভেম্বর লাইন দিলে ১ম মাস ১০ নভেম্বর – ৯ ডিসেম্বর, ২য় মাস ১০ ডিসেম্বর – ৯ জানুয়ারি। হিসাব আসল ক্যালেন্ডার ধরে — ৩০ দিনের মাস, ৩১ দিনের মাস, ফেব্রুয়ারির ২৮/২৯ দিন সব ঠিক থাকে। ৩১ তারিখে লাইন দিলে ফেব্রুয়ারিতে মাস শুরু হবে মাসের শেষ দিনে (২৮/২৯), তারপর আবার ৩১ তারিখে ফিরবে।
        </p>
      </section>
    </div>
  );
}

function DueCard({ customer: c, onOpen }: { customer: CustomerView; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      aria-label={`${c.name} এর কার্ড দেখুন`}
      className="card w-72 shrink-0 snap-start p-4 text-left active:scale-[0.99] transition"
    >
      <span className="flex items-start gap-3">
        <Avatar name={c.name} />
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-lg leading-tight truncate">{c.name}</span>
          <span className="block text-sm text-[var(--dim)] mt-0.5">{bnNum(c.mobile)}</span>
        </span>
        <span className="flex flex-col items-end gap-1.5 shrink-0">
          <StatusChip paid={false} label={c.partialCurrentCycle ? "আংশিক বাকি" : "বিল বাকি"} />
          <ServiceBadges wifi={!!c.wifi} dish={!!c.dish} />
        </span>
      </span>
      {(c.gram || c.para) && (
        <span className="flex items-center gap-1.5 text-sm text-[var(--dim)] mt-3">
          <MapPinIcon className="w-4 h-4 shrink-0" />
          {[c.gram ? `গ্রাম: ${c.gram}` : "", c.para ? `পাড়া: ${c.para}` : ""].filter(Boolean).join(" • ")}
        </span>
      )}
      <span className="flex items-center gap-1.5 text-sm text-[var(--dim)] mt-1.5">
        <CalendarIcon className="w-4 h-4 shrink-0" />
        {cycleLabel(c.currentCycle)}: {bnDateShort(c.currentPeriodStart)} – {bnDateShort(c.currentPeriodEnd)}
      </span>
      <span className="flex items-center justify-between mt-4 pt-3 border-t border-[var(--border)]">
        <span>
          <span className="block font-bold text-lg leading-tight">{bnMoney(c.currentDueAmount)} বাকি</span>
          {c.partialCurrentCycle && (
            <span className="block text-xs text-[var(--dim)]">
              দেওয়া {bnNum(c.currentPaidAmount)}/{bnNum(c.monthlyFee)} টাকা
            </span>
          )}
        </span>
        <span className="inline-flex items-center rounded-full bg-[var(--accent)] text-white font-bold px-4 py-2 text-sm">
          কার্ড দেখুন
        </span>
      </span>
    </button>
  );
}
