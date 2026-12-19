import { useMemo, useState } from "react";
import { bnDate, bnDateShort, bnMoney, bnNum, cycleLabel } from "../lib/bangla";
import type { CustomerFilter, CustomerView } from "../lib/customerView";
import { SERVICE_FEES, type Service } from "../lib/store";
import { DishIcon, MapPinIcon, PhoneIcon, PlusIcon, UsersIcon, WifiIcon } from "./icons";
import { Avatar, EmptyState, LineToggle, SearchField, ServiceBadges, StatusChip } from "./ui";

const FILTERS: [CustomerFilter, string][] = [
  ["all", "সবাই"],
  ["due", "বিল বাকি"],
  ["paid", "বিল দিয়েছে"],
  ["on", "লাইন চালু"],
  ["off", "লাইন বন্ধ"],
];

export function CustomersTab({
  section,
  views,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  onOpenCustomer,
  onAdd,
}: {
  section: Service;
  views: CustomerView[];
  query: string;
  onQueryChange: (value: string) => void;
  filter: CustomerFilter;
  onFilterChange: (filter: CustomerFilter) => void;
  onOpenCustomer: (id: string) => void;
  onAdd: () => void;
}) {
  const [gramFilter, setGramFilter] = useState("");
  const [paraFilter, setParaFilter] = useState("");

  const grams = useMemo(
    () => [...new Set(views.map((c) => c.gram).filter(Boolean))].sort((a, b) => a.localeCompare(b, "bn")),
    [views],
  );
  const paras = useMemo(
    () => [...new Set(views.map((c) => c.para).filter(Boolean))].sort((a, b) => a.localeCompare(b, "bn")),
    [views],
  );

  const list = useMemo(() => {
    let out = views;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      out = out.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.fatherOrHusband.toLowerCase().includes(q) ||
          c.reference.toLowerCase().includes(q) ||
          c.mobile.includes(q) ||
          c.address.toLowerCase().includes(q) ||
          c.gram.toLowerCase().includes(q) ||
          c.para.toLowerCase().includes(q) ||
          (c.wifi?.wifiName ?? "").toLowerCase().includes(q),
      );
    }
    if (filter === "on") out = out.filter((c) => c.lineStatus === "on");
    if (filter === "off") out = out.filter((c) => c.lineStatus === "off");
    if (filter === "paid") out = out.filter((c) => c.paidCurrentCycle);
    if (filter === "due") out = out.filter((c) => c.currentCycle >= 1 && c.currentCycle <= 12 && !c.paidCurrentCycle);
    if (gramFilter) out = out.filter((c) => c.gram === gramFilter);
    if (paraFilter) out = out.filter((c) => c.para === paraFilter);
    return out;
  }, [views, query, filter, gramFilter, paraFilter]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <SearchField
          id="cust-search"
          label="কাস্টমার খুঁজুন"
          value={query}
          onChange={onQueryChange}
          placeholder="নাম, মোবাইল, গ্রাম বা পাড়া দিয়ে খুঁজুন…"
        />
        <button
          onClick={onAdd}
          aria-label="নতুন কাস্টমার যোগ করুন"
          className="btn-primary shrink-0 !px-4"
        >
          <PlusIcon className="w-5 h-5" />
          নতুন
        </button>
      </div>

      <div className="flex gap-2 flex-wrap" role="group" aria-label="ফিল্টার">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => onFilterChange(key)}
            aria-label={`ফিল্টার: ${label}`}
            aria-pressed={filter === key}
            className={`rounded-full px-4 py-2 font-semibold border transition active:scale-[0.97] ${
              filter === key
                ? "bg-[var(--accent)] text-white border-transparent shadow-card"
                : "bg-[var(--surface)] border-[var(--border)] text-[var(--dim)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="sr-only" htmlFor="gram-filter">গ্রাম দিয়ে খুঁজুন</label>
          <select
            id="gram-filter"
            value={gramFilter}
            onChange={(e) => setGramFilter(e.target.value)}
            className="field !rounded-full font-semibold"
          >
            <option value="">সব গ্রাম</option>
            {grams.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor="para-filter">পাড়া দিয়ে খুঁজুন</label>
          <select
            id="para-filter"
            value={paraFilter}
            onChange={(e) => setParaFilter(e.target.value)}
            className="field !rounded-full font-semibold"
          >
            <option value="">সব পাড়া</option>
            {paras.map((pa) => (
              <option key={pa} value={pa}>{pa}</option>
            ))}
          </select>
        </div>
      </div>

      {list.length === 0 && (
        <EmptyState
          icon={<UsersIcon className="w-7 h-7" />}
          title={
            views.length === 0
              ? section === "wifi"
                ? "এখানে কোনো ওয়াইফাই কাস্টমার নেই"
                : "এখানে কোনো ডিশ লাইন কাস্টমার নেই"
              : "এই খোঁজে কোনো কাস্টমার পাওয়া যায়নি"
          }
          hint={
            views.length === 0
              ? section === "wifi"
                ? `উপরে “+ নতুন” চেপে প্রথম ওয়াইফাই কাস্টমার যোগ করুন। মাসিক বিল ${bnMoney(SERVICE_FEES.wifi)}।`
                : `উপরে “+ নতুন” চেপে প্রথম ডিশ লাইন কাস্টমার যোগ করুন। মাসিক বিল ${bnMoney(SERVICE_FEES.dish)}।`
              : "নাম, মোবাইল, গ্রাম বা পাড়া বদলে আবার খুঁজুন।"
          }
        />
      )}

      <div className="space-y-3">
        {list.map((c) => (
          <CustomerCard key={c.id} customer={c} onOpen={() => onOpenCustomer(c.id)} />
        ))}
      </div>
    </div>
  );
}

function CustomerCard({ customer: c, onOpen }: { customer: CustomerView; onOpen: () => void }) {
  const inCycle = c.currentCycle >= 1 && c.currentCycle <= 12;
  return (
    <article className="card p-4">
      <button onClick={onOpen} aria-label={`${c.name} এর ১২ মাসের কার্ড খুলুন`} className="w-full text-left">
        <span className="flex items-start gap-3">
          <Avatar name={c.name} />
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-lg leading-tight">{c.name}</span>
            <span className="flex items-center gap-1.5 text-sm text-[var(--dim)] mt-0.5">
              <PhoneIcon className="w-4 h-4 shrink-0" />
              {bnNum(c.mobile)}{c.address ? ` • ${c.address}` : ""}
            </span>
            {(c.gram || c.para) && (
              <span className="flex items-center gap-1.5 text-sm text-[var(--dim)] mt-0.5">
                <MapPinIcon className="w-4 h-4 shrink-0" />
                {[c.gram ? `গ্রাম: ${c.gram}` : "", c.para ? `পাড়া: ${c.para}` : ""].filter(Boolean).join(" • ")}
              </span>
            )}
            <span className="block text-sm mt-1.5">
              লাইন দেওয়া: {bnDate(c.connectionDate)} •{" "}
              {inCycle
                ? `${cycleLabel(c.currentCycle)} চলছে (${bnDateShort(c.currentPeriodStart)} – ${bnDateShort(c.currentPeriodEnd)})`
                : c.currentCycle === 0
                  ? "লাইন এখনো শুরু হয়নি"
                  : "১২ মাসের কার্ড শেষ"}
            </span>
          </span>
          <span className="flex flex-col items-end gap-1.5 shrink-0">
            <StatusChip
              paid={c.paidCurrentCycle}
              label={
                inCycle
                  ? c.paidCurrentCycle
                    ? "বিল দেওয়া"
                    : c.partialCurrentCycle
                      ? "আংশিক বাকি"
                      : "বিল বাকি"
                  : `${bnNum(c.paidCyclesCount)}/১২ মাস দেওয়া`
              }
            />
            <ServiceBadges wifi={!!c.wifi} dish={!!c.dish} />
          </span>
        </span>
      </button>
      <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-[var(--border)]">
        <span className="flex items-center gap-1.5 text-sm text-[var(--dim)] min-w-0">
          {c.service === "wifi" ? (
            <>
              <WifiIcon className="w-4.5 h-4.5 shrink-0" />
              <span className="truncate">
                {c.wifi?.wifiName ? `WiFi: ${c.wifi.wifiName}` : "WiFi নাম দেওয়া হয়নি"} • বিল {bnMoney(c.monthlyFee)}
                {c.partialCurrentCycle ? ` • বাকি ${bnMoney(c.currentDueAmount)}` : ""}
              </span>
            </>
          ) : (
            <>
              <DishIcon className="w-4.5 h-4.5 shrink-0" />
              <span className="truncate">
                ডিশ লাইন • বিল {bnMoney(c.monthlyFee)}
                {c.partialCurrentCycle ? ` • বাকি ${bnMoney(c.currentDueAmount)}` : ""}
              </span>
            </>
          )}
        </span>
        <LineToggle status={c.lineStatus} customerId={c.id} service={c.service} />
      </div>
    </article>
  );
}
