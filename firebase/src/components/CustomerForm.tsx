import { useState, type ReactNode } from "react";
import { bnMoney, parseBnAmount } from "../lib/bangla";
import { serviceRemovalBlock } from "../lib/customerView";
import {
  SERVICE_FEES,
  addCustomer,
  migrateLegacyDishPayments,
  updateCustomer,
  type Customer,
  type CustomerInput,
  type Payment,
  type Service,
} from "../lib/store";
import { CheckIcon, DishIcon, RouterIcon, WifiIcon, XIcon } from "./icons";
import { Spinner } from "./ui";

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold block mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-[var(--dim)] mt-1">{hint}</p>}
    </div>
  );
}

const SERVICE_LABEL: Record<Service, string> = { wifi: "WiFi", dish: "ডিশ লাইন" };

export function CustomerForm({
  initial,
  today,
  defaultService,
  payments,
  legacyPayments,
  onClose,
  onSaved,
}: {
  initial: Customer | null;
  today: string;
  defaultService: Service;
  /** এই কাস্টমারের resolved পেমেন্ট — সার্ভিস সরানোর বাধা যাচাইয়ে লাগে। */
  payments: Payment[];
  /** এই কাস্টমারের পুরনো id-র পেমেন্ট — WiFi যোগ করার আগে সরিয়ে আনতে লাগে। */
  legacyPayments: Payment[];
  onClose: () => void;
  onSaved: (id: string, services: Service[]) => void;
}) {
  // বাড়িতে WiFi, ডিশ লাইন, বা দুটোই থাকতে পারে — টিক দিয়ে বাছাই।
  const [hasWifi, setHasWifi] = useState(initial ? !!initial.wifi : defaultService === "wifi");
  const [hasDish, setHasDish] = useState(initial ? !!initial.dish : defaultService === "dish");

  const [name, setName] = useState(initial?.name ?? "");
  const [fatherOrHusband, setFatherOrHusband] = useState(initial?.fatherOrHusband ?? "");
  const [mobile, setMobile] = useState(initial?.mobile ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [gram, setGram] = useState(initial?.gram ?? "");
  const [para, setPara] = useState(initial?.para ?? "");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  // WiFi সার্ভিসের ঘর
  const [wifiDate, setWifiDate] = useState(initial?.wifi?.connectionDate ?? today);
  const [wifiFee, setWifiFee] = useState(String(initial?.wifi?.monthlyFee ?? SERVICE_FEES.wifi));
  const [wifiConnFee, setWifiConnFee] = useState(
    initial?.wifi && initial.wifi.connectionFee > 0 ? String(initial.wifi.connectionFee) : "",
  );
  const [packageName, setPackageName] = useState(initial?.wifi?.packageName ?? "");
  const [routerBrand, setRouterBrand] = useState(initial?.wifi?.routerBrand ?? "");
  const [routerModel, setRouterModel] = useState(initial?.wifi?.routerModel ?? "");
  const [routerIp, setRouterIp] = useState(initial?.wifi?.routerIp ?? "192.168.0.1");
  const [wifiName, setWifiName] = useState(initial?.wifi?.wifiName ?? "");
  const [wifiPassword, setWifiPassword] = useState(initial?.wifi?.wifiPassword ?? "");
  const [pppoeUser, setPppoeUser] = useState(initial?.wifi?.pppoeUser ?? "");
  const [pppoePass, setPppoePass] = useState(initial?.wifi?.pppoePass ?? "");
  const [onuInfo, setOnuInfo] = useState(initial?.wifi?.onuInfo ?? "");

  // ডিশ লাইন সার্ভিসের ঘর
  const [dishDate, setDishDate] = useState(initial?.dish?.connectionDate ?? today);
  const [dishFee, setDishFee] = useState(String(initial?.dish?.monthlyFee ?? SERVICE_FEES.dish));
  const [dishConnFee, setDishConnFee] = useState(
    initial?.dish && initial.dish.connectionFee > 0 ? String(initial.dish.connectionFee) : "",
  );

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // হিসাব ছাড়া সার্ভিস সরাতে গেলে আগে নিশ্চিত হতে হবে।
  const [confirmRemoval, setConfirmRemoval] = useState(false);

  const removedServices: Service[] = initial
    ? (["wifi", "dish"] as Service[]).filter(
        (s) => !!initial[s] && !(s === "wifi" ? hasWifi : hasDish),
      )
    : [];

  function toggleService(service: Service) {
    if (service === "wifi") setHasWifi((v) => !v);
    else setHasDish((v) => !v);
    setConfirmRemoval(false);
    setError("");
  }

  async function submit(confirmedRemoval = false) {
    if (!name.trim()) { setError("কাস্টমারের নাম লিখুন"); return; }
    if (mobile.trim().length < 6) { setError("সঠিক মোবাইল নম্বর লিখুন"); return; }
    if (!address.trim()) { setError("ঠিকানা লিখুন"); return; }
    if (!gram.trim()) { setError("গ্রামের নাম লিখুন"); return; }
    if (!para.trim()) { setError("পাড়ার নাম লিখুন"); return; }
    if (!hasWifi && !hasDish) {
      setError("কমপক্ষে একটা সার্ভিস বাছুন — WiFi, ডিশ লাইন, বা দুটোই");
      return;
    }

    let wifiFeeAmount = 0;
    let wifiConnFeeAmount = 0;
    if (hasWifi) {
      if (!wifiDate) { setError("WiFi লাইন দেওয়ার তারিখ দিন — কার্ড এই তারিখ থেকে শুরু হবে"); return; }
      wifiFeeAmount = parseBnAmount(wifiFee);
      if (!Number.isFinite(wifiFeeAmount) || wifiFeeAmount <= 0) {
        setError("WiFi-র সঠিক মাসিক বিল লিখুন");
        return;
      }
      wifiConnFeeAmount = wifiConnFee.trim() === "" ? 0 : parseBnAmount(wifiConnFee);
      if (!Number.isFinite(wifiConnFeeAmount) || wifiConnFeeAmount < 0) {
        setError("WiFi-র সঠিক সংযোগ ফি লিখুন — না থাকলে ঘরটা খালি রাখুন");
        return;
      }
    }
    let dishFeeAmount = 0;
    let dishConnFeeAmount = 0;
    if (hasDish) {
      if (!dishDate) { setError("ডিশ লাইন দেওয়ার তারিখ দিন — কার্ড এই তারিখ থেকে শুরু হবে"); return; }
      dishFeeAmount = parseBnAmount(dishFee);
      if (!Number.isFinite(dishFeeAmount) || dishFeeAmount <= 0) {
        setError("ডিশ লাইনের সঠিক মাসিক বিল লিখুন");
        return;
      }
      dishConnFeeAmount = dishConnFee.trim() === "" ? 0 : parseBnAmount(dishConnFee);
      if (!Number.isFinite(dishConnFeeAmount) || dishConnFeeAmount < 0) {
        setError("ডিশ লাইনের সঠিক সংযোগ ফি লিখুন — না থাকলে ঘরটা খালি রাখুন");
        return;
      }
    }

    if (initial) {
      // বিলের হিসাব থাকা সার্ভিস সরানো যাবে না — টাকার হিসাব হারিয়ে যেত।
      const blocked = serviceRemovalBlock(initial, payments, { wifi: hasWifi, dish: hasDish });
      if (blocked) {
        setError(
          `${SERVICE_LABEL[blocked]} সরানো যাবে না — এই সার্ভিসের বিলের হিসাব আছে। ` +
            "সরাতে চাইলে আগে কার্ড থেকে সব মাসের টিক তুলুন।",
        );
        return;
      }
      if (removedServices.length > 0 && !confirmedRemoval) {
        setError("");
        setConfirmRemoval(true);
        return;
      }
    }

    setError("");
    setBusy(true);
    const payload: CustomerInput = {
      name: name.trim(),
      fatherOrHusband: fatherOrHusband.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      gram: gram.trim(),
      para: para.trim(),
      reference: reference.trim(),
      notes: notes.trim(),
      ...(hasWifi
        ? {
            wifi: {
              connectionDate: wifiDate || today,
              monthlyFee: wifiFeeAmount,
              connectionFee: wifiConnFeeAmount,
              lineStatus: initial?.wifi?.lineStatus ?? "on",
              packageName: packageName.trim(),
              routerBrand: routerBrand.trim(),
              routerModel: routerModel.trim(),
              routerIp: routerIp.trim(),
              wifiName: wifiName.trim(),
              wifiPassword: wifiPassword.trim(),
              pppoeUser: pppoeUser.trim(),
              pppoePass: pppoePass.trim(),
              onuInfo: onuInfo.trim(),
            },
          }
        : {}),
      ...(hasDish
        ? {
            dish: {
              connectionDate: dishDate || today,
              monthlyFee: dishFeeAmount,
              connectionFee: dishConnFeeAmount,
              lineStatus: initial?.dish?.lineStatus ?? "on",
            },
          }
        : {}),
    };
    const services: Service[] = [
      ...(hasWifi ? (["wifi"] as Service[]) : []),
      ...(hasDish ? (["dish"] as Service[]) : []),
    ];
    try {
      if (initial) {
        // শুধু ডিশ থাকা কাস্টমারের সঙ্গে WiFi যোগ হচ্ছে: ডিশের পুরনো
        // id-র টাকা আগে ডিশ id-তে সরাতে হবে, নইলে ওই টাকা WiFi-র
        // বলে গোনা হয়ে যেত।
        if (!initial.wifi && hasWifi && legacyPayments.length > 0) {
          await migrateLegacyDishPayments(initial.id, legacyPayments);
        }
        await updateCustomer(initial.id, payload);
        onSaved(initial.id, services);
      } else {
        const id = await addCustomer(payload);
        onSaved(id, services);
      }
    } catch {
      setError("সেভ করা যায়নি, আবার চেষ্টা করুন");
    } finally {
      setBusy(false);
    }
  }

  function ServiceCheckbox({
    service,
    checked,
    feeHint,
  }: {
    service: Service;
    checked: boolean;
    feeHint: string;
  }) {
    const Icon = service === "wifi" ? WifiIcon : DishIcon;
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={`${SERVICE_LABEL[service]} আছে কিনা`}
        onClick={() => toggleService(service)}
        className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition active:scale-[0.98] ${
          checked
            ? "border-[var(--accent)] bg-[var(--accent-light)]"
            : "border-[var(--border)] bg-[var(--surface)]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border-2 ${
            checked
              ? "bg-[var(--accent)] border-[var(--accent)] text-white"
              : "border-[var(--border)] text-transparent"
          }`}
        >
          <CheckIcon className="w-4.5 h-4.5" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 font-bold leading-tight">
            <Icon className={`w-5 h-5 shrink-0 ${checked ? "text-[var(--accent)]" : "text-[var(--dim)]"}`} />
            {SERVICE_LABEL[service]}
          </span>
          <span className="block text-xs text-[var(--dim)] mt-0.5">{feeHint}</span>
        </span>
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-30 bg-black/50 overflow-y-auto fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={initial ? "কাস্টমারের তথ্য বদলান" : "নতুন কাস্টমার যোগ করুন"}
    >
      <div className="min-h-full flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="sheet-up w-full max-w-lg bg-[var(--bg)] rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto shadow-lift">
          <div className="w-12 h-1.5 rounded-full bg-[var(--border)] mx-auto sm:hidden" />
          <div className="flex items-center justify-between mt-2 sm:mt-0">
            <h2 className="text-xl font-bold">{initial ? "তথ্য বদলান" : "নতুন কাস্টমার"}</h2>
            <button
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-11 h-11 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-card flex items-center justify-center active:scale-[0.97] transition"
            >
              <XIcon className="w-5.5 h-5.5" />
            </button>
          </div>

          <div className="space-y-4 mt-4">
            <div>
              <p className="font-semibold block mb-1.5">এই বাড়িতে কী কী আছে?</p>
              <div className="grid grid-cols-2 gap-3" role="group" aria-label="সার্ভিস বাছুন">
                <ServiceCheckbox
                  service="wifi"
                  checked={hasWifi}
                  feeHint={`মাসে ${bnMoney(SERVICE_FEES.wifi)}`}
                />
                <ServiceCheckbox
                  service="dish"
                  checked={hasDish}
                  feeHint={`মাসে ${bnMoney(SERVICE_FEES.dish)}`}
                />
              </div>
              <p className="text-xs text-[var(--dim)] mt-1.5">
                যেটা যেটা আছে টিক দিন — দুটোই থাকতে পারে, প্রতিটার আলাদা কার্ড আর বিল হবে।
              </p>
            </div>

            <Field id="f-name" label="কাস্টমারের নাম *">
              <input id="f-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: করিম উদ্দিন" className="field" />
            </Field>
            <Field id="f-father" label="পিতা/স্বামী">
              <input id="f-father" value={fatherOrHusband} onChange={(e) => setFatherOrHusband(e.target.value)} placeholder="সদস্য কার্ডের মতো" className="field" />
            </Field>
            <Field id="f-mobile" label="মোবাইল নম্বর *">
              <input id="f-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" className="field" />
            </Field>
            <Field id="f-address" label="ঠিকানা *">
              <input id="f-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="বাড়ি / রাস্তা" className="field" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="f-gram" label="গ্রাম *">
                <input id="f-gram" value={gram} onChange={(e) => setGram(e.target.value)} placeholder="গ্রামের নাম" className="field" />
              </Field>
              <Field id="f-para" label="পাড়া *">
                <input id="f-para" value={para} onChange={(e) => setPara(e.target.value)} placeholder="পাড়ার নাম" className="field" />
              </Field>
            </div>
            <Field id="f-reference" label="পরিচিতি">
              <input id="f-reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="কে পরিচয় করিয়েছেন" className="field" />
            </Field>

            {hasWifi && (
              <section aria-label="WiFi লাইনের তথ্য" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
                <p className="font-bold flex items-center gap-2">
                  <WifiIcon className="w-5.5 h-5.5 text-[var(--accent)]" />
                  WiFi লাইন
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field id="f-wifi-date" label="লাইন দেওয়ার তারিখ *" hint="১২ মাসের কার্ড এই তারিখ থেকেই শুরু হবে।">
                    <input id="f-wifi-date" type="date" value={wifiDate} onChange={(e) => setWifiDate(e.target.value)} className="field" />
                  </Field>
                  <Field
                    id="f-wifi-fee"
                    label="মাসিক বিল (টাকা) *"
                    hint={`ওয়াইফাই সবার জন্য ${bnMoney(SERVICE_FEES.wifi)}।`}
                  >
                    <input
                      id="f-wifi-fee"
                      value={wifiFee}
                      onChange={(e) => setWifiFee(e.target.value)}
                      inputMode="numeric"
                      aria-label="WiFi মাসিক বিল টাকায়"
                      className="field"
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    id="f-wifi-connfee"
                    label="সংযোগ ফি (টাকা)"
                    hint="অফেরত যোগ্য একবারের ফি। না থাকলে খালি রাখুন।"
                  >
                    <input
                      id="f-wifi-connfee"
                      value={wifiConnFee}
                      onChange={(e) => setWifiConnFee(e.target.value)}
                      inputMode="numeric"
                      aria-label="WiFi সংযোগ ফি টাকায়"
                      placeholder="যেমন: ১০০০"
                      className="field"
                    />
                  </Field>
                  <Field id="f-pkg" label="প্যাকেজ / স্পিড (মনে রাখার জন্য)">
                    <input id="f-pkg" value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="যেমন: 10 Mbps" className="field" />
                  </Field>
                </div>
                <p className="font-bold pt-1 flex items-center gap-2">
                  <RouterIcon className="w-5.5 h-5.5 text-[var(--accent)]" />
                  রাউটারের তথ্য
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field id="f-wifi" label="WiFi নাম (SSID)">
                    <input id="f-wifi" value={wifiName} onChange={(e) => setWifiName(e.target.value)} className="field" />
                  </Field>
                  <Field id="f-wifipass" label="WiFi পাসওয়ার্ড">
                    <input id="f-wifipass" value={wifiPassword} onChange={(e) => setWifiPassword(e.target.value)} className="field" />
                  </Field>
                  <Field id="f-brand" label="রাউটারের কোম্পানি">
                    <input id="f-brand" value={routerBrand} onChange={(e) => setRouterBrand(e.target.value)} placeholder="TP-Link / Tenda / Cudy" className="field" />
                  </Field>
                  <Field id="f-model" label="মডেল">
                    <input id="f-model" value={routerModel} onChange={(e) => setRouterModel(e.target.value)} className="field" />
                  </Field>
                  <Field id="f-ip" label="রাউটার IP">
                    <input id="f-ip" value={routerIp} onChange={(e) => setRouterIp(e.target.value)} className="field" />
                  </Field>
                  <Field id="f-onu" label="ONU তথ্য">
                    <input id="f-onu" value={onuInfo} onChange={(e) => setOnuInfo(e.target.value)} className="field" />
                  </Field>
                  <Field id="f-pppoe" label="PPPoE ইউজার">
                    <input id="f-pppoe" value={pppoeUser} onChange={(e) => setPppoeUser(e.target.value)} className="field" />
                  </Field>
                  <Field id="f-pppoepass" label="PPPoE পাসওয়ার্ড">
                    <input id="f-pppoepass" value={pppoePass} onChange={(e) => setPppoePass(e.target.value)} className="field" />
                  </Field>
                </div>
              </section>
            )}

            {hasDish && (
              <section aria-label="ডিশ লাইনের তথ্য" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
                <p className="font-bold flex items-center gap-2">
                  <DishIcon className="w-5.5 h-5.5 text-[var(--accent)]" />
                  ডিশ লাইন
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field id="f-dish-date" label="লাইন দেওয়ার তারিখ *" hint="১২ মাসের কার্ড এই তারিখ থেকেই শুরু হবে।">
                    <input id="f-dish-date" type="date" value={dishDate} onChange={(e) => setDishDate(e.target.value)} className="field" />
                  </Field>
                  <Field
                    id="f-dish-fee"
                    label="মাসিক বিল (টাকা) *"
                    hint={`ডিশ লাইন সবার জন্য ${bnMoney(SERVICE_FEES.dish)}।`}
                  >
                    <input
                      id="f-dish-fee"
                      value={dishFee}
                      onChange={(e) => setDishFee(e.target.value)}
                      inputMode="numeric"
                      aria-label="ডিশ লাইন মাসিক বিল টাকায়"
                      className="field"
                    />
                  </Field>
                </div>
                <Field
                  id="f-dish-connfee"
                  label="সংযোগ ফি (টাকা)"
                  hint="অফেরত যোগ্য একবারের ফি। না থাকলে খালি রাখুন।"
                >
                  <input
                    id="f-dish-connfee"
                    value={dishConnFee}
                    onChange={(e) => setDishConnFee(e.target.value)}
                    inputMode="numeric"
                    aria-label="ডিশ লাইন সংযোগ ফি টাকায়"
                    placeholder="যেমন: ৫০০"
                    className="field"
                  />
                </Field>
              </section>
            )}

            <Field id="f-notes" label="নোট">
              <input id="f-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="field" />
            </Field>

            {error && (
              <p className="text-[var(--red)] font-semibold" role="alert">{error}</p>
            )}

            {confirmRemoval && removedServices.length > 0 && (
              <div className="rounded-2xl border-2 border-[var(--amber)] bg-[var(--surface)] p-4" role="alert">
                <p className="font-bold text-sm leading-relaxed">
                  {removedServices.map((s) => SERVICE_LABEL[s]).join(" আর ")} সার্ভিস সরিয়ে ফেলছেন —{" "}
                  {removedServices.includes("wifi")
                    ? "এর কার্ড আর রাউটারের তথ্য মুছে যাবে।"
                    : "এর কার্ডের তথ্য মুছে যাবে।"}{" "}
                  নিশ্চিত তো?
                </p>
                <div className="flex gap-2.5 mt-3">
                  <button
                    onClick={() => void submit(true)}
                    disabled={busy}
                    aria-label="হ্যাঁ, সার্ভিস সরিয়ে সেভ করুন"
                    className="flex-1 rounded-full bg-[var(--amber)] text-white font-bold py-3 inline-flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.98] transition"
                  >
                    {busy && <Spinner />}
                    হ্যাঁ, সরিয়ে সেভ করুন
                  </button>
                  <button
                    onClick={() => setConfirmRemoval(false)}
                    disabled={busy}
                    aria-label="না, থাক"
                    className="flex-1 btn-soft !py-3"
                  >
                    না, থাক
                  </button>
                </div>
              </div>
            )}

            <div className="sticky bottom-0 bg-[var(--bg)] pt-3 pb-1 -mx-1 px-1">
              <button
                onClick={() => void submit()}
                disabled={busy}
                aria-label="কাস্টমার সেভ করুন"
                className="btn-primary w-full !py-4 text-lg"
              >
                {busy ? <Spinner /> : <CheckIcon className="w-5.5 h-5.5" />}
                {busy ? "সেভ হচ্ছে…" : "সেভ করুন"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
