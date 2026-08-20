"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { friendlyAuthError } from "@/lib/firebaseErrors";
import PasswordInput from "@/components/PasswordInput";
import Logo from "@/components/Logo";

const LOCATIONS = ["Phnom Penh", "Siem Reap", "Battambang", "Other"];

const CATEGORIES = [
  "Technology",
  "Home Services",
  "Design & Creative",
  "Education",
  "Beauty",
  "Automotive",
  "Events",
  "Business Services",
];

type Role = "customer" | "provider";

const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function RegisterPage() {
  const router = useRouter();

  const [role, setRole] = useState<Role>("customer");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    // ---- 1. Validate ----
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (role === "provider" && !businessName.trim()) {
      setError("Please enter your business name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      // ---- 2. Create the login account ----
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const uid = cred.user.uid;

      // ---- 3. Save the user profile in Firestore ----
      await setDoc(doc(db, "users", uid), {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        location,
        avatarUrl: "",
        status: "active",
        createdAt: serverTimestamp(),
      });

      // ---- 4. Providers also get a business profile ----
      if (role === "provider") {
        await setDoc(doc(db, "providers", uid), {
          businessName: businessName.trim(),
          description: description.trim(),
          phone: phone.trim(),
          category,
          location,
          verificationStatus: "pending",
          rating: 0,
          totalReviews: 0,
          completedJobs: 0,
          logoUrl: "",
          createdAt: serverTimestamp(),
        });
      }

      // ---- 5. Go to the right dashboard ----
      router.replace(
        role === "provider" ? "/provider/dashboard" : "/dashboard"
      );
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "no-code";
      setError(`[DEBUG] ${code} — ${err instanceof Error ? err.message : String(err)}`);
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
            Create your account
          </h1>
          <p className="mt-1 text-center text-sm text-slate-500">
            Join SmartServe in less than a minute
          </p>

          {/* Customer / Provider tabs */}
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setRole("customer")}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                role === "customer"
                  ? "bg-white text-brand-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              I need a service
            </button>
            <button
              type="button"
              onClick={() => setRole("provider")}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                role === "provider"
                  ? "bg-white text-brand-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              I provide services
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="fullName" className={labelClass}>
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sok Dara"
                className={inputClass}
              />
            </div>

            {/* Provider-only fields */}
            {role === "provider" && (
              <>
                <div>
                  <label htmlFor="businessName" className={labelClass}>
                    Business name
                  </label>
                  <input
                    id="businessName"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="TechFix Cambodia"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="category" className={labelClass}>
                    Service category
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputClass}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="description" className={labelClass}>
                    Business description (optional)
                  </label>
                  <textarea
                    id="description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell customers what you do best…"
                    className={inputClass}
                  />
                </div>
              </>
            )}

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
              <label htmlFor="phone" className={labelClass}>
                Phone number
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="012 345 678"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="location" className={labelClass}>
                Location
              </label>
              <select
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputClass}
              >
                {LOCATIONS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm password
              </label>
              <PasswordInput
                id="confirmPassword"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Creating account…"
                : role === "provider"
                  ? "Register as Provider"
                  : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}