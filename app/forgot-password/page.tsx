"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Logo from "@/components/Logo";

const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setSending(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage("Password reset email sent! Check your inbox (and spam folder).");
    } catch {
      setError("Could not send the reset email. Check the address and try again.");
    } finally {
      setSending(false);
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
            Reset your password
          </h1>
          <p className="mt-1 text-center text-sm text-slate-500">
            We&apos;ll email you a secure reset link.
          </p>

          {message && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              ✓ {message}
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sending ? "Sending…" : "Send Reset Link"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}