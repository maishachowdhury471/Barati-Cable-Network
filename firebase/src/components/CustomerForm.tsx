import { useState, type ReactNode } from "react";
import { bnMoney, parseBnAmount } from "../lib/bangla";
import {
  SERVICE_FEES,
  addCustomer,
  updateCustomer,
  type Customer,
  type CustomerInput,
  type Service,
} from "../lib/store";
import { CheckIcon, DishIcon, RouterIcon, WifiIcon, XIcon } from "./icons";
import { SegmentedControl, Spinner } from "./ui";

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

export function CustomerForm({
  initial,
  today,
  defaultService,
  onClose,
  onSaved,
}: {
  initial: Customer | null;
  today: string;
  defaultService: Service;
  onClose: () => void;
  onSaved: (id: string, service: Service) => void;
}) {
  const [service, setService] = useState<Service>(initial?.service ?? defaultService);
  const [fee, setFee] = useState(
    String(initial?.monthlyFee ?? SERVICE_FEES[initial?.service ?? defaultService]),
  );
  const [name, setName] = useState(initial?.name ?? "");
  const [fatherOrHusband, setFatherOrHusband] = useState(initial?.fatherOrHusband ?? "");
  const [mobile, setMobile] = useState(initial?.mobile ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [gram, setGram] = useState(initial?.gram ?? "");
  const [para, setPara] = useState(initial?.para ?? "");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [connectionFee, setConnectionFee] = useState(
    initial && initial.connectionFee > 0 ? String(initial.connectionFee) : "",
  );
  const [packageName, setPackageName] = useState(initial?.packageName ?? "");
  const [connectionDate, setConnectionDate] = useState(initial?.connectionDate ?? today);
  const [routerBrand, setRouterBrand] = useState(initial?.routerBrand ?? "");
  const [routerModel, setRouterModel] = useState(initial?.routerModel ?? "");
  const [routerIp, setRouterIp] = useState(initial?.routerIp ?? "192.168.0.1");
  const [wifiName, setWifiName] = useState(initial?.wifiName ?? "");
  const [wifiPassword, setWifiPassword] = useState(initial?.wifiPassword ?? "");
  const [pppoeUser, setPppoeUser] = useState(initial?.pppoeUser ?? "");
  const [pppoePass, setPppoePass] = useState(initial?.pppoePass ?? "");
  const [onuInfo, setOnuInfo] = useState(initial?.onuInfo ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // section বদলালে বিল নিজে থেকে সেই section-এর স্বাভাবিক অঙ্কে যাবে —
  // তবে মালিক নিজে অঙ্ক বদলে থাকলে সেটা থাকবে।
  function changeService(next: Service) {
    if (fee.trim() === String(SERVICE_FEES[service])) setFee(String(SERVICE_FEES[next]));
    setService(next);
  }

  async function submit() {
    if (!name.trim()) { setError("কাস্টমারের নাম লিখুন"); return; }
    if (mobile.trim().length < 6) { setError("সঠিক মোবাইল নম্বর লিখুন"); return; }
    if (!address.trim()) { setError("ঠিকানা লিখুন"); return; }
    if (!gram.trim()) { setError("গ্রামের নাম লিখুন"); return; }
    if (!para.trim()) { setError("পাড়ার নাম লিখুন"); return; }
    if (!connectionDate) { setError("লাইন দেওয়ার তারিখ দিন — কার্ড এই তারিখ থেকে শুরু হবে"); return; }
    const monthlyFee = parseBnAmount(fee);
    if (!Number.isFinite(monthlyFee) || monthlyFee <= 0) { setError("সঠিক মাসিক বিল লিখুন"); return; }
    // সংযোগ ফি ঐচ্ছিক — খালি রাখলে নেই (০)।
    const connectionFeeAmount = connectionFee.trim() === "" ? 0 : parseBnAmount(connectionFee);
    if (!Number.isFinite(connectionFeeAmount) || connectionFeeAmount < 0) {
      setError("সঠিক সংযোগ ফি লিখুন — না থাকলে ঘরটা খালি রাখুন");
      return;
    }
    setError("");
    setBusy(true);
    const payload: CustomerInput = {
      service,
      monthlyFee,
      name: name.trim(),
      fatherOrHusband: fatherOrHusband.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      gram: gram.trim(),
      para: para.trim(),
      reference: reference.trim(),
      connectionFee: connectionFeeAmount,
      packageName: packageName.trim(),
      connectionDate: connectionDate || today,
      routerBrand: routerBrand.trim(),
      routerModel: routerModel.trim(),
      routerIp: routerIp.trim(),
      wifiName: wifiName.trim(),
      wifiPassword: wifiPassword.trim(),
      pppoeUser: pppoeUser.trim(),
      pppoePass: pppoePass.trim(),
      onuInfo: onuInfo.trim(),
      notes: notes.trim(),
    };
    try {
      if (initial) {
        await updateCustomer(initial.id, payload);
        onSaved(initial.id, service);
      } else {
        const id = await addCustomer(payload);
        onSaved(id, service);
      }
    } catch {
      setError("সেভ করা যায়নি, আবার চেষ্টা করুন");
    } finally {
      setBusy(false);
    }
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
            <h2 className="text-xl font-bold">
              {initial ? "তথ্য বদলান" : service === "wifi" ? "নতুন ওয়াইফাই কাস্টমার" : "নতুন ডিশ লাইন কাস্টমার"}
            </h2>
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
              <p className="font-semibold block mb-1.5">কোন section-এর কাস্টমার?</p>
              <SegmentedControl
                ariaLabel="section বাছুন — ওয়াইফাই না ডিশ লাইন"
                value={service}
                onChange={changeService}
                options={[
                  { value: "wifi", label: "WiFi", Icon: WifiIcon },
                  { value: "dish", label: "ডিশ লাইন", Icon: DishIcon },
                ]}
              />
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
            <div className="grid grid-cols-2 gap-3">
              <Field id="f-reference" label="পরিচিতি">
                <input id="f-reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="কে পরিচয় করিয়েছেন" className="field" />
              </Field>
              <Field
                id="f-connfee"
                label="সংযোগ ফি (টাকা)"
                hint="অফেরত যোগ্য একবারের ফি। না থাকলে খালি রাখুন।"
              >
                <input
                  id="f-connfee"
                  value={connectionFee}
                  onChange={(e) => setConnectionFee(e.target.value)}
                  inputMode="numeric"
                  aria-label="সংযোগ ফি টাকায়"
                  placeholder="যেমন: ১০০০"
                  className="field"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field id="f-conn" label="লাইন দেওয়ার তারিখ *" hint="১২ মাসের কার্ড এই তারিখ থেকেই শুরু হবে।">
                <input id="f-conn" type="date" value={connectionDate} onChange={(e) => setConnectionDate(e.target.value)} className="field" />
              </Field>
              <Field
                id="f-fee"
                label="মাসিক বিল (টাকা) *"
                hint={service === "wifi" ? `ওয়াইফাই সবার জন্য ${bnMoney(SERVICE_FEES.wifi)}।` : `ডিশ লাইন সবার জন্য ${bnMoney(SERVICE_FEES.dish)}।`}
              >
                <input
                  id="f-fee"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  inputMode="numeric"
                  aria-label="মাসিক বিল টাকায়"
                  className="field"
                />
              </Field>
            </div>
            {service === "wifi" && (
              <Field id="f-pkg" label="প্যাকেজ / স্পিড (মনে রাখার জন্য)">
                <input id="f-pkg" value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="যেমন: 10 Mbps" className="field" />
              </Field>
            )}

            {service === "wifi" && (
              <>
                <p className="font-bold pt-2 flex items-center gap-2">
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
              </>
            )}
            <Field id="f-notes" label="নোট">
              <input id="f-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="field" />
            </Field>

            {error && (
              <p className="text-[var(--red)] font-semibold" role="alert">{error}</p>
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
