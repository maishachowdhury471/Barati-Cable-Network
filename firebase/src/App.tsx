import { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { CustomerCardPage } from "./components/CustomerCardPage";
import { CustomerForm } from "./components/CustomerForm";
import { CustomersTab } from "./components/CustomersTab";
import { ExitSheet } from "./components/ExitSheet";
import { HomeTab } from "./components/HomeTab";
import { KhataTab } from "./components/KhataTab";
import { LoginScreen } from "./components/LoginScreen";
import { RoutersTab } from "./components/RoutersTab";
import {
  BellIcon,
  BookIcon,
  DishIcon,
  HomeIcon,
  LogoutIcon,
  MapPinIcon,
  RouterIcon,
  UsersIcon,
  WifiIcon,
  type IconProps,
} from "./components/icons";
import { HomeSkeleton, ListSkeleton, SegmentedControl, Spinner } from "./components/ui";
import { bnMoney, bnNum, todayStr } from "./lib/bangla";
import { buildViews, resolvePayments, summarize, type CustomerFilter } from "./lib/customerView";
import { auth } from "./lib/firebase";
import {
  SERVICE_FEES,
  subscribeCustomers,
  subscribePayments,
  type Customer,
  type Payment,
  type Service,
} from "./lib/store";

type Tab = "home" | "customers" | "khata" | "routers";

const NAV_ITEMS: { key: Tab; label: string; Icon: (props: IconProps) => React.ReactNode }[] = [
  { key: "home", label: "হোম", Icon: HomeIcon },
  { key: "customers", label: "কাস্টমার", Icon: UsersIcon },
  { key: "khata", label: "খাতা", Icon: BookIcon },
  { key: "routers", label: "রাউটার", Icon: RouterIcon },
];

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [dataReady, setDataReady] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  // কাস্টমার কার্ডে বিল নেওয়ার শিট খোলা থাকলে back বোতাম আগে শিটটাই বন্ধ করবে।
  const [paySheetOpen, setPaySheetOpen] = useState(false);
  const [paySheetCloseSignal, setPaySheetCloseSignal] = useState(0);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerFilter, setCustomerFilter] = useState<CustomerFilter>("all");
  // দুটো আলাদা section — ওয়াইফাই আর ডিশ লাইন। শেষ বাছাইটা মনে থাকে।
  const [section, setSection] = useState<Service>(() => {
    try {
      return localStorage.getItem("bcn-section") === "dish" ? "dish" : "wifi";
    } catch {
      return "wifi";
    }
  });
  const disarmExitTrap = useRef(false);
  const exitTrapPushed = useRef(false);
  const today = useMemo(() => todayStr(), []);

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setAuthReady(true); }), []);

  // Back button / back swipe steps back inside the app first: an open form
  // closes, an open card returns to the list, an inner tab returns home.
  // Only on the home tab does the exit sheet appear. Login persists, so
  // reopening the app never asks for the password again.
  useEffect(() => {
    if (!user) return;
    const push = () => { try { history.pushState({ bcnExit: true }, ""); } catch { /* কিছু করার নেই */ } };
    if (!exitTrapPushed.current) { exitTrapPushed.current = true; push(); }
    const onPop = () => {
      if (disarmExitTrap.current) return;
      if (confirmExit) { setConfirmExit(false); push(); return; }
      if (showForm) { setShowForm(false); setEditing(null); push(); return; }
      if (paySheetOpen) { setPaySheetCloseSignal((n) => n + 1); push(); return; }
      if (selectedId != null) { setSelectedId(null); push(); return; }
      if (tab !== "home") { setTab("home"); push(); return; }
      setConfirmExit(true);
      push();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [user, confirmExit, showForm, paySheetOpen, selectedId, tab]);

  // Subscribe once after login; every tab then computes from this local
  // data, so taps never trigger fresh Firestore reads.
  useEffect(() => {
    if (!user) return;
    const un1 = subscribeCustomers((list) => { setCustomers(list); setDataReady(true); });
    const un2 = subscribePayments(setPayments);
    return () => { un1(); un2(); };
  }, [user]);

  // পুরনো পেমেন্ট কোন সার্ভিসের টাকা তা আগে ঠিক করে নেওয়া হয়;
  // এরপর প্রতিটা view একটা (কাস্টমার, সার্ভিস) লাইন।
  const resolvedPayments = useMemo(
    () => resolvePayments(customers, payments),
    [customers, payments],
  );
  const views = useMemo(
    () => buildViews(customers, resolvedPayments, today),
    [customers, resolvedPayments, today],
  );
  // সব হিসাব চলতি section ধরে; বেলের বকেয়া আর হোমের মিলিত লাইন দুই section মিলিয়ে।
  const sectionViews = useMemo(() => views.filter((v) => v.service === section), [views, section]);
  const sectionPayments = useMemo(
    () => resolvedPayments.filter((p) => p.service === section),
    [resolvedPayments, section],
  );
  const summary = useMemo(() => summarize(sectionViews, sectionPayments), [sectionViews, sectionPayments]);
  const combinedSummary = useMemo(
    () => summarize(views, resolvedPayments),
    [views, resolvedPayments],
  );
  const dueCount = combinedSummary.dueViews.length;
  const wifiCount = useMemo(() => views.filter((v) => v.service === "wifi").length, [views]);
  const dishCount = useMemo(() => views.filter((v) => v.service === "dish").length, [views]);

  const switchSection = (next: Service) => {
    setSection(next);
    try {
      localStorage.setItem("bcn-section", next);
    } catch {
      /* মনে রাখা না গেলেও অ্যাপ চলবে */
    }
    // রাউটার ট্যাব শুধু ওয়াইফাই section-এ — ডিশে গেলে হোমে নামতে হবে।
    if (next === "dish" && tab === "routers") setTab("home");
    setCustomerQuery("");
    setCustomerFilter("all");
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center gap-5 px-4">
        <div className="w-20 h-20 rounded-3xl hero-gradient flex items-center justify-center text-white shadow-lift">
          <WifiIcon className="w-11 h-11" />
        </div>
        <p className="text-2xl font-bold text-center">বরাটি কেবল নেটওয়ার্ক</p>
        <Spinner className="w-7 h-7 text-[var(--accent)]" />
        <p className="text-[var(--dim)] -mt-2">লোড হচ্ছে…</p>
      </div>
    );
  }
  if (!user) return <LoginScreen />;

  const openAddForm = () => { setEditing(null); setShowForm(true); };
  const goCustomers = (filter: CustomerFilter) => { setCustomerFilter(filter); setTab("customers"); };

  const formPayments = editing
    ? resolvedPayments.filter((p) => p.customerId === editing.id)
    : [];
  const formLegacyPayments = editing
    ? payments.filter((p) => p.customerId === editing.id && p.legacy)
    : [];

  if (selectedId != null) {
    const selected = customers.find((c) => c.id === selectedId);
    return (
      <>
        <CustomerCardPage
          key={selectedId}
          customer={selected ?? null}
          payments={resolvedPayments.filter((p) => p.customerId === selectedId)}
          today={today}
          initialService={section}
          onBack={() => setSelectedId(null)}
          onEdit={(c) => { setEditing(c); setShowForm(true); }}
          onPaySheetOpenChange={setPaySheetOpen}
          paySheetCloseSignal={paySheetCloseSignal}
        />
        {showForm && (
          <CustomerForm
            initial={editing}
            today={today}
            defaultService={section}
            payments={formPayments}
            legacyPayments={formLegacyPayments}
            onClose={() => { setShowForm(false); setEditing(null); }}
            onSaved={(_id, services) => {
              setShowForm(false);
              setEditing(null);
              if (!services.includes(section)) switchSection(services[0] ?? "wifi");
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-28">
      <header className="sticky top-0 z-20 bg-[var(--bg)]/90 backdrop-blur border-b border-[var(--border)]">
        <div className="px-4 py-3 max-w-3xl mx-auto flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl hero-gradient flex items-center justify-center text-white shadow-card shrink-0">
            <WifiIcon className="w-6.5 h-6.5" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold leading-tight truncate">বরাটি কেবল নেটওয়ার্ক</h1>
            <p className="flex items-center gap-1 text-sm text-[var(--dim)] leading-tight truncate">
              <MapPinIcon className="w-4 h-4 shrink-0 text-[var(--accent)]" />
              ওয়াইফাই মাসে {bnMoney(SERVICE_FEES.wifi)} • ডিশ লাইন মাসে {bnMoney(SERVICE_FEES.dish)} • কার্ড লাইন দেওয়ার তারিখ থেকে ১২ মাস
            </p>
          </div>
          <button
            onClick={() => setTab("khata")}
            aria-label={dueCount > 0 ? `বকেয়া দেখুন, ${bnNum(dueCount)} জনের বিল বাকি` : "বকেয়া দেখুন"}
            className="relative w-11 h-11 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-card flex items-center justify-center shrink-0 active:scale-[0.97] transition"
          >
            <BellIcon className="w-5.5 h-5.5" />
            {dueCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[var(--red)] text-white text-xs font-bold flex items-center justify-center">
                {bnNum(dueCount)}
              </span>
            )}
          </button>
          <button
            onClick={() => void signOut(auth)}
            aria-label="লগআউট করুন"
            className="btn-soft shrink-0 !px-3.5"
          >
            <LogoutIcon className="w-5 h-5 text-[var(--accent)]" />
            লগআউট
          </button>
        </div>
      </header>

      {confirmExit && (
        <ExitSheet
          onCancel={() => setConfirmExit(false)}
          onConfirm={() => {
            setConfirmExit(false);
            disarmExitTrap.current = true;
            // Everything must happen inside this same tap — a delayed
            // jump is ignored by the phone.
            // 1) Try to close the app window.
            try { window.close(); } catch { /* কিছু করার নেই */ }
            // 2) Pop the history guard entry.
            try { history.back(); } catch { /* কিছু করার নেই */ }
            // 3) Go straight to the Android home screen.
            window.location.href = "intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.HOME;end";
          }}
        />
      )}

      <main className="px-4 max-w-3xl mx-auto pt-4">
        <div className="mb-4">
          <SegmentedControl
            ariaLabel="section বাছুন — ওয়াইফাই না ডিশ লাইন"
            value={section}
            onChange={switchSection}
            options={[
              { value: "wifi", label: "WiFi", Icon: WifiIcon, count: wifiCount },
              { value: "dish", label: "ডিশ লাইন", Icon: DishIcon, count: dishCount },
            ]}
          />
        </div>
        {!dataReady && (tab === "home" ? <HomeSkeleton /> : <ListSkeleton />)}
        {dataReady && (
          <div key={`${section}-${tab}`} className="page-in">
            {tab === "home" && (
              <HomeTab
                section={section}
                summary={summary}
                combined={combinedSummary}
                query={customerQuery}
                onQueryChange={setCustomerQuery}
                onSearchSubmit={() => setTab("customers")}
                onOpenCustomer={setSelectedId}
                onGoCustomers={goCustomers}
                onGoKhata={() => setTab("khata")}
                onGoRouters={() => setTab("routers")}
                onSwitchSection={switchSection}
                onAddCustomer={openAddForm}
              />
            )}
            {tab === "customers" && (
              <CustomersTab
                key={section}
                section={section}
                views={sectionViews}
                query={customerQuery}
                onQueryChange={setCustomerQuery}
                filter={customerFilter}
                onFilterChange={setCustomerFilter}
                onOpenCustomer={setSelectedId}
                onAdd={openAddForm}
              />
            )}
            {tab === "khata" && (
              <KhataTab section={section} views={sectionViews} payments={sectionPayments} onOpenCustomer={setSelectedId} />
            )}
            {tab === "routers" && section === "wifi" && (
              <RoutersTab views={sectionViews} onOpenCustomer={setSelectedId} />
            )}
          </div>
        )}
      </main>

      <nav
        aria-label="প্রধান মেনু"
        className="fixed bottom-0 left-0 right-0 z-20 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--border)]"
      >
        <div className={`max-w-3xl mx-auto grid ${section === "dish" ? "grid-cols-3" : "grid-cols-4"} px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]`}>
          {NAV_ITEMS.filter(({ key }) => section === "wifi" || key !== "routers").map(({ key, label, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className="flex justify-center py-0.5"
              >
                <span
                  className={`flex flex-col items-center gap-0.5 rounded-full px-5 py-1.5 transition ${
                    active ? "bg-[var(--accent-light)] text-[var(--accent)]" : "text-[var(--dim)]"
                  }`}
                >
                  <Icon className="w-6 h-6" />
                  <span className={`text-sm leading-tight ${active ? "font-bold" : "font-semibold"}`}>{label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {showForm && (
        <CustomerForm
          initial={editing}
          today={today}
          defaultService={section}
          payments={formPayments}
          legacyPayments={formLegacyPayments}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={(id, services) => {
            setShowForm(false);
            setEditing(null);
            if (!services.includes(section)) switchSection(services[0] ?? "wifi");
            setSelectedId(id);
          }}
        />
      )}
    </div>
  );
}
