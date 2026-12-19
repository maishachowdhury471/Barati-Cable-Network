import { useMemo, useState } from "react";
import { routerUrl } from "../lib/bangla";
import type { CustomerView } from "../lib/customerView";
import { ExternalIcon, RouterIcon } from "./icons";
import { EmptyState, LineToggle, SearchField } from "./ui";

export function RoutersTab({
  views,
  onOpenCustomer,
}: {
  views: CustomerView[];
  onOpenCustomer: (id: string) => void;
}) {
  const [search, setSearch] = useState("");

  const list = useMemo(() => {
    const sorted = [...views].sort((a, b) => b.createdAt - a.createdAt);
    if (!search.trim()) return sorted;
    const q = search.trim().toLowerCase();
    return sorted.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.wifi?.wifiName ?? "").toLowerCase().includes(q) ||
        (c.wifi?.routerBrand ?? "").toLowerCase().includes(q) ||
        (c.wifi?.routerModel ?? "").toLowerCase().includes(q) ||
        c.mobile.includes(q),
    );
  }, [views, search]);

  return (
    <div className="space-y-3">
      <SearchField
        id="router-search"
        label="রাউটার খুঁজুন"
        value={search}
        onChange={setSearch}
        placeholder="WiFi নাম, রাউটার বা কাস্টমার খুঁজুন…"
      />
      <p className="text-sm text-[var(--dim)] leading-relaxed px-1">
        রাউটারে ঢুকতে ব্রাউজারে রাউটার IP লিখুন (যেমন 192.168.0.1)। এখান থেকে প্রত্যেক কাস্টমারের রাউটারের সব তথ্য এক জায়গায় পাবেন, আর লাইন চালু/বন্ধও করা যাবে।
      </p>

      {list.length === 0 && (
        <EmptyState
          icon={<RouterIcon className="w-7 h-7" />}
          title="কোনো রাউটারের তথ্য নেই"
          hint="কাস্টমার যোগ করার সময় রাউটারের তথ্য দিলে এখানে দেখা যাবে।"
        />
      )}

      <div className="space-y-3">
        {list.map((c) => (
          <article key={c.id} className="card p-4">
            <button onClick={() => onOpenCustomer(c.id)} aria-label={`${c.name} এর কার্ড খুলুন`} className="w-full text-left">
              <span className="flex items-start gap-3">
                <span className="w-11 h-11 rounded-2xl bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <RouterIcon className="w-6 h-6" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-lg leading-tight">
                    {c.wifi?.wifiName || "(WiFi নাম নেই)"}{" "}
                    <span className="text-sm font-normal text-[var(--dim)]">— {c.name}</span>
                  </span>
                  <span className="block text-sm text-[var(--dim)] mt-1 leading-relaxed">
                    {[c.wifi?.routerBrand, c.wifi?.routerModel].filter(Boolean).join(" ") || "রাউটারের মডেল দেওয়া হয়নি"}
                    {c.wifi?.routerIp ? ` • IP: ${c.wifi?.routerIp}` : ""}
                    {c.wifi?.pppoeUser ? ` • PPPoE: ${c.wifi?.pppoeUser}` : ""}
                    {c.wifi?.onuInfo ? ` • ONU: ${c.wifi?.onuInfo}` : ""}
                  </span>
                </span>
              </span>
            </button>
            <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-[var(--border)]">
              {routerUrl(c.wifi?.routerIp) ? (
                <a
                  href={routerUrl(c.wifi?.routerIp) ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${c.name} এর রাউটারে ঢুকুন`}
                  className="btn-soft"
                >
                  <ExternalIcon className="w-5 h-5 text-[var(--accent)]" />
                  রাউটারে ঢুকুন
                </a>
              ) : (
                <span className="text-sm text-[var(--dim)]">রাউটার IP দেওয়া হয়নি</span>
              )}
              <LineToggle status={c.lineStatus} customerId={c.id} service="wifi" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
