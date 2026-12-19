import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { LockIcon, MailIcon, WifiIcon } from "./icons";
import { Spinner } from "./ui";

/**
 * Owner login. Deliberately minimal: app name, email, password and the
 * login button only — no heading, no helper lines.
 */
export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email.trim() || !password) {
      setError("ইমেইল আর পাসওয়ার্ড লিখুন");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError("ইমেইল বা পাসওয়ার্ড ভুল হয়েছে, আবার চেষ্টা করুন");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <div className="hero-gradient relative overflow-hidden px-4 pt-16 pb-24">
        <WifiIcon className="w-64 h-64 absolute -right-10 -top-10 text-white/10" />
        <div className="relative max-w-sm mx-auto text-center">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-white/15 border border-white/25 backdrop-blur flex items-center justify-center text-white shadow-lift">
            <WifiIcon className="w-11 h-11" />
          </div>
          <h1 className="text-3xl font-bold text-white mt-5 leading-tight">বরাটি কেবল নেটওয়ার্ক</h1>
        </div>
      </div>

      <div className="flex-1 px-4">
        <div className="w-full max-w-sm mx-auto -mt-14 relative card !rounded-3xl p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="login-email" className="font-semibold block mb-1.5">ইমেইল</label>
              <div className="relative">
                <MailIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)] pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="আপনার ইমেইল"
                  autoComplete="email"
                  className="field !pl-11"
                />
              </div>
            </div>
            <div>
              <label htmlFor="login-pass" className="font-semibold block mb-1.5">পাসওয়ার্ড</label>
              <div className="relative">
                <LockIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)] pointer-events-none" />
                <input
                  id="login-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void submit();
                  }}
                  placeholder="পাসওয়ার্ড"
                  autoComplete="current-password"
                  className="field !pl-11"
                />
              </div>
            </div>
            {error && (
              <p className="text-[var(--red)] font-semibold" role="alert">{error}</p>
            )}
            <button
              onClick={() => void submit()}
              disabled={busy}
              className="btn-primary w-full !py-4 text-lg"
            >
              {busy && <Spinner />}
              {busy ? "ঢুকছি…" : "লগইন করুন"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
