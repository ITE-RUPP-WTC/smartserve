"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { friendlyAuthError } from "@/lib/firebaseErrors";
import { dashboardPath } from "@/components/AuthProvider";
import PasswordInput from "@/components/PasswordInput";
import Logo from "@/components/Logo";

const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Sign in with Firebase
      const cred = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      // 2. Read the user's role from Firestore
      const snap = await getDoc(doc(db, "users", cred.user.uid));
      const data = snap.data();
      const role = data?.role ?? "customer";

      // 3. Send them to the right dashboard
      router.replace(dashboardPath(role));
    } catch (err) {
      setError(friendlyAuthError((err as { code?: string })?.code ?? ""));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-brand-50/50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="mt-6 text-center text-2xl font-bold text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1 text-center text-sm text-slate-500">
            Log in to your SmartServe account
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <PasswordInput id="password" value={password} onChange={setPassword} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Logging in…" : "Log In"}
            </button>
          </form>

          <p className="mt-2 text-center text-sm">
            <Link
              href="/forgot-password"
              className="font-medium text-slate-500 hover:text-brand-600"
            >
              Forgot your password?
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}