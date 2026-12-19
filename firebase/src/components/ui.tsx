import { useState, type ReactNode } from "react";
import { bnNum } from "../lib/bangla";
import { toggleLine, type Service } from "../lib/store";
import {
  CheckIcon,
  ChevronRightIcon,
  DishIcon,
  SearchIcon,
  SlidersIcon,
  WifiIcon,
  XIcon,
  type IconProps,
} from "./icons";

/* ------------------------------------------------------------------ */
/* Loading primitives                                                  */
/* ------------------------------------------------------------------ */

export function Spinner({ className = "w-5 h-5" }: { className?: string }) {
  return <span className={`spinner ${className}`} role="status" aria-label="লোড হচ্ছে" />;
}

export function HomeSkeleton() {
  return (
    <div className="space-y-5" aria-label="লোড হচ্ছে" aria-busy="true">
      <div className="skeleton h-11 w-full !rounded-full" />
      <div className="skeleton h-44 w-full !rounded-3xl" />
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton h-20 w-full !rounded-2xl" />
        ))}
      </div>
      <div className="flex gap-3 overflow-hidden">
        <div className="skeleton h-40 w-64 shrink-0 !rounded-3xl" />
        <div className="skeleton h-40 w-64 shrink-0 !rounded-3xl" />
      </div>
      <div className="skeleton h-24 w-full !rounded-3xl" />
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div className="space-y-3" aria-label="লোড হচ্ছে" aria-busy="true">
      <div className="skeleton h-11 w-full !rounded-full" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="skeleton h-28 w-full !rounded-3xl" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared building blocks                                              */
/* ------------------------------------------------------------------ */

export function Avatar({ name, className = "w-11 h-11 text-lg" }: { name: string; className?: string }) {
  const initial = name.trim().charAt(0) || "?";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full bg-[var(--accent-light)] text-[var(--accent)] font-bold shrink-0 ${className}`}
    >
      {initial}
    </span>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-lg font-bold leading-tight">{title}</h2>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          aria-label={actionLabel}
          className="inline-flex items-center gap-0.5 text-[var(--accent)] font-semibold px-2 py-1 -mr-2 shrink-0"
        >
          {actionLabel}
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="card p-6 text-center">
      <div className="mx-auto w-14 h-14 rounded-full bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center">
        {icon}
      </div>
      <p className="text-lg font-bold mt-3">{title}</p>
      {hint && <p className="text-sm text-[var(--dim)] mt-1 leading-relaxed">{hint}</p>}
    </div>
  );
}

/**
 * Template-style pill search field: search icon left, optional filter
 * (sliders) button right, clear button while typing.
 */
export function SearchField({
  id,
  value,
  onChange,
  placeholder,
  label,
  onSubmit,
  onFilter,
  autoFocus = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  onSubmit?: () => void;
  onFilter?: () => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="relative flex-1">
      <label className="sr-only" htmlFor={id}>{label}</label>
      <SearchIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)] pointer-events-none" />
      <input
        id={id}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onSubmit) onSubmit();
        }}
        placeholder={placeholder}
        className="field !rounded-full !pl-11 !pr-20 shadow-card"
      />
      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {value && (
          <button
            onClick={() => onChange("")}
            aria-label="খোঁজা মুছুন"
            className="w-9 h-9 min-h-0 rounded-full flex items-center justify-center text-[var(--dim)] hover:bg-[var(--surface2)]"
          >
            <XIcon className="w-4.5 h-4.5" />
          </button>
        )}
        {onFilter && (
          <button
            onClick={onFilter}
            aria-label="ফিল্টার দিয়ে খুঁজুন"
            className="w-9 h-9 min-h-0 rounded-full flex items-center justify-center text-[var(--accent)] hover:bg-[var(--surface2)]"
          >
            <SlidersIcon className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function StatusChip({ paid, label }: { paid: boolean; label: string }) {  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold shrink-0 ${
        paid
          ? "bg-[var(--accent-light)] text-[var(--accent)]"
          : "bg-[var(--amber-light)] text-[var(--amber)]"
      }`}
    >
      {paid && <CheckIcon className="w-3.5 h-3.5" />}
      {label}
    </span>
  );
}

/**
 * Premium segmented pill switch — same active-pill language as the
 * bottom navigation. Used for the WiFi / ডিশ লাইন section switch and
 * the WiFi কার্ড / ডিশ কার্ড switch on a both-services customer's card.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string; Icon: (props: IconProps) => ReactNode; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid grid-cols-2 gap-1 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-card p-1"
    >
      {options.map(({ value: v, label, Icon, count }) => {
        const active = value === v;
        return (
          <button
            key={v}
            onClick={() => onChange(v)}
            aria-label={label}
            aria-pressed={active}
            className={`flex items-center justify-center gap-2 rounded-full px-4 py-2.5 font-bold transition active:scale-[0.98] ${
              active ? "bg-[var(--accent-light)] text-[var(--accent)]" : "text-[var(--dim)]"
            }`}
          >
            <Icon className="w-5.5 h-5.5 shrink-0" />
            <span className="leading-tight">{label}</span>
            {count != null && (
              <span
                className={`min-w-6 h-6 px-1.5 rounded-full text-xs font-bold flex items-center justify-center ${
                  active ? "bg-[var(--accent)] text-white" : "bg-[var(--surface2)] text-[var(--dim)]"
                }`}
              >
                {bnNum(count)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Small pill marking which service a line belongs to. */
export function ServiceBadge({ service }: { service: Service }) {
  const isWifi = service === "wifi";
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface2)] text-[var(--dim)] px-2.5 py-1 text-xs font-bold shrink-0">
      {isWifi ? <WifiIcon className="w-3.5 h-3.5" /> : <DishIcon className="w-3.5 h-3.5" />}
      {isWifi ? "WiFi" : "ডিশ লাইন"}
    </span>
  );
}

/** কাস্টমারের বাড়িতে যে যে সার্ভিস আছে তার badge — দুটো থাকলে দুটোই। */
export function ServiceBadges({ wifi, dish }: { wifi: boolean; dish: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      {wifi && <ServiceBadge service="wifi" />}
      {dish && <ServiceBadge service="dish" />}
    </span>
  );
}

/**
 * Line on/off switch for one service. This only records the line
 * state in the khata; it does not reach the physical router.
 */
export function LineToggle({
  status,
  customerId,
  service,
  large = false,
}: {
  status: "on" | "off";
  customerId: string;
  service: Service;
  large?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const isOn = status === "on";
  const serviceLabel = service === "wifi" ? "WiFi" : "ডিশ লাইন";
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (busy) return;
        setBusy(true);
        void toggleLine(customerId, service, isOn ? "off" : "on").finally(() => setBusy(false));
      }}
      disabled={busy}
      aria-label={isOn ? `${serviceLabel} লাইন বন্ধ করুন` : `${serviceLabel} লাইন চালু করুন`}
      aria-pressed={isOn}
      className={`inline-flex items-center gap-2 rounded-full font-bold text-white shrink-0 shadow-card transition active:scale-[0.97] disabled:opacity-70 ${
        large ? "px-5 py-3 text-lg" : "px-4 py-2 text-base"
      } ${isOn ? "bg-[var(--accent)]" : "bg-[var(--red)]"}`}
    >
      {busy ? (
        <Spinner className="w-4 h-4" />
      ) : (
        <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.35)]" />
      )}
      {isOn ? "লাইন চালু" : "লাইন বন্ধ"}
    </button>
  );
}
