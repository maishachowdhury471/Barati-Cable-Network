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
  HomeIcon,
  LogoutIcon,
  MapPinIcon,
  RouterIcon,
  UsersIcon,
  WifiIcon,
  type IconProps,
} from "./components/icons";
import { HomeSkeleton, ListSkeleton, Spinner } from "./components/ui";
import { bnMoney, bnNum, todayStr } from "./lib/bangla";
import { buildViews, summarize, type CustomerFilter } from "./lib/customerView";
import { auth } from "./lib/firebase";
import {
  MONTHLY_FEE,
  subscribeCustomers,
  subscribePayments,
  type Customer,
  type Payment,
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
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerFilter, setCustomerFilter] = useState<CustomerFilter>("all");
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
      if (selectedId != null) { setSelectedId(null); push(); return; }
      if (tab !== "home") { setTab("home"); push(); return; }
      setConfirmExit(true);
      push();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [user, confirmExit, showForm, selectedId, tab]);

  // Subscribe once after login; every tab then computes from this local
  // data, so taps never trigger fresh Firestore reads.
  useEffect(() => {
    if (!user) return;
    const un1 = subscribeCustomers((list) => { setCustomers(list); setDataReady(true); });
    const un2 = subscribePayments(setPayments);
    return () => { un1(); un2(); };
  }, [user]);

  const views = useMemo(() => buildViews(customers, payments, today), [customers, payments, today]);
  const summary = useMemo(() => summarize(views, payments), [views, payments]);
  const dueCount = summary.dueViews.length;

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

  if (selectedId != null) {
    const selected = views.find((v) => v.id === selectedId);
    return (
      <>
        <CustomerCardPage
          customer={selected ?? null}
          payments={payments.filter((p) => p.customerId === selectedId)}
          today={today}
          onBack={() => setSelectedId(null)}
          onEdit={(c) => { setEditing(c); setShowForm(true); }}
        />
        {showForm && (
          <CustomerForm
            initial={editing}
            today={today}
            onClose={() => { setShowForm(false); setEditing(null); }}
            onSaved={() => { setShowForm(false); setEditing(null); }}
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
              শুধু ওয়াইফাই কাস্টমার • সবার বিল মাসে {bnMoney(MONTHLY_FEE)} • কার্ড লাইন দেওয়ার তারিখ থেকে ১২ মাস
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
        {!dataReady && (tab === "home" ? <HomeSkeleton /> : <ListSkeleton />)}
        {dataReady && (
          <div key={tab} className="page-in">
            {tab === "home" && (
              <HomeTab
                summary={summary}
                query={customerQuery}
                onQueryChange={setCustomerQuery}
                onSearchSubmit={() => setTab("customers")}
                onOpenCustomer={setSelectedId}
                onGoCustomers={goCustomers}
                onGoKhata={() => setTab("khata")}
                onGoRouters={() => setTab("routers")}
                onAddCustomer={openAddForm}
              />
            )}
            {tab === "customers" && (
              <CustomersTab
                views={views}
                query={customerQuery}
                onQueryChange={setCustomerQuery}
                filter={customerFilter}
                onFilterChange={setCustomerFilter}
                onOpenCustomer={setSelectedId}
                onAdd={openAddForm}
              />
            )}
            {tab === "khata" && (
              <KhataTab views={views} payments={payments} onOpenCustomer={setSelectedId} />
            )}
            {tab === "routers" && (
              <RoutersTab views={views} onOpenCustomer={setSelectedId} />
            )}
          </div>
        )}
      </main>

      <nav
        aria-label="প্রধান মেনু"
        className="fixed bottom-0 left-0 right-0 z-20 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--border)]"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-4 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {NAV_ITEMS.map(({ key, label, Icon }) => {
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
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={(id) => { setShowForm(false); setEditing(null); setSelectedId(id); }}
        />
      )}
    </div>
  );
}
