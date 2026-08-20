"use client";

import { useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  buildFallbackSuggestions,
  runSmartMatch,
  type SmartMatchInput,
  type SmartMatchResult,
  type SmartMatchService,
  type SmartMatchProvider,
} from "@/lib/smartMatch";

const LOCATIONS = ["Phnom Penh", "Siem Reap", "Battambang", "Other"];
const STEP_LABELS = ["Problem", "Location", "Budget", "Schedule", "Preference"];

const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const avatarColors: Record<string, string> = {
  Technology: "bg-blue-600",
  "Home Services": "bg-amber-600",
  "Design & Creative": "bg-purple-600",
  Education: "bg-emerald-600",
  Beauty: "bg-pink-600",
  Automotive: "bg-slate-600",
  Events: "bg-rose-600",
};

function MatchRing({ score }: { score: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const filled = (score / 100) * c;
  const color = score >= 85 ? "#059669" : score >= 70 ? "#2f54eb" : "#64748b";
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${score} percent match`}>
      <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeDasharray={`${filled} ${c}`}
        strokeLinecap="round"
        transform="rotate(-90 32 32)"
      />
      <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">
        {score}%
      </text>
    </svg>
  );
}

function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
      <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
      </svg>
      Verified
    </span>
  );
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function SmartMatchPage() {
  const [step, setStep] = useState(1);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("Phnom Penh");
  const [budgetMin, setBudgetMin] = useState("5");
  const [budgetMax, setBudgetMax] = useState("30");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [preference, setPreference] = useState("any");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SmartMatchResult | null>(null);

  const today = new Date().toISOString().split("T")[0];

  function next() {
    setError("");
    if (step === 1 && description.trim().length < 10) {
      setError("Please describe your problem in a little more detail (at least 10 characters).");
      return;
    }
    if (step === 3) {
      const min = Number(budgetMin);
      const max = Number(budgetMax);
      if (budgetMin === "" || isNaN(min) || min < 0) {
        setError("Please enter a valid minimum budget.");
        return;
      }
      if (budgetMax === "" || isNaN(max) || max < 0) {
        setError("Please enter a valid maximum budget.");
        return;
      }
      if (max < min) {
        setError("Maximum budget can't be lower than the minimum.");
        return;
      }
    }
    if (step === 4) {
      if (!date) {
        setError("Please choose a preferred date.");
        return;
      }
      if (date < today) {
        setError("Please choose today or a future date.");
        return;
      }
      if (!time) {
        setError("Please choose a preferred time.");
        return;
      }
    }
    setStep((s) => s + 1);
  }

  async function findMatches() {
    setError("");
    setLoading(true);
    try {
      const [servicesSnap, providersSnap] = await Promise.all([
        getDocs(collection(db, "services")),
        getDocs(collection(db, "providers")),
      ]);

      const services = servicesSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, unknown>),
      })) as SmartMatchService[];
      const providers = providersSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, unknown>),
      })) as SmartMatchProvider[];

      const input: SmartMatchInput = {
        description: description.trim(),
        location,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        date,
        time,
        locationPreference: preference as SmartMatchInput["locationPreference"],
      };

      const matched = runSmartMatch(input, services, providers);
      setResult(
        matched.providers.length > 0
          ? matched
          : buildFallbackSuggestions(input, services, providers)
      );
    } catch {
      setError("Something went wrong while analyzing your request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function restart() {
    setStep(1);
    setDescription("");
    setLocation("Phnom Penh");
    setBudgetMin("5");
    setBudgetMax("30");
    setDate("");
    setTime("");
    setPreference("any");
    setResult(null);
    setError("");
  }

  // ===== RESULTS VIEW =====
  if (result) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              ✨ Your SmartMatch Results
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Based on your problem, budget, location and schedule.
            </p>
          </div>
          <button
            type="button"
            onClick={restart}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ↺ Start Over
          </button>
        </div>

        {/* Recap */}
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            📍 {result.input.location}
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            💰 ${result.input.budgetMin}–${result.input.budgetMax}
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            📅 {formatDate(result.input.date)} at {result.input.time}
          </span>
        </div>

        {result.fallback && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-800">
            We couldn&apos;t find a strong keyword match for your description.
            Here are our top-rated providers near you — or try again with more
            specific words (e.g. &quot;laptop slow&quot;, &quot;leaking
            pipe&quot;, &quot;wedding photos&quot;).
          </div>
        )}

        {/* Recommended services */}
        {!result.fallback && result.services.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-bold text-slate-900">
              Your Recommended Services
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.services.map((m, i) => (
                <div
                  key={m.service.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                      {i + 1}
                    </span>
                    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                      {m.score}% relevant
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    {m.service.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {m.provider.businessName}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    Starting from ${m.service.priceMin}
                  </p>
                  {m.matchedKeywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.matchedKeywords.map((k) => (
                        <span
                          key={k}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700"
                        >
                          🔑 {k}
                        </span>
                      ))}
                    </div>
                  )}
                  <Link
                    href={`/services/${m.service.id}`}
                    className="mt-4 text-sm font-semibold text-brand-600 hover:text-brand-700"
                  >
                    View &amp; book →
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Best providers */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">
            {result.fallback ? "Suggested Providers" : "Best Providers For You"}
          </h2>
          <div className="mt-4 space-y-5">
            {result.providers.map((p) => {
              const initials = p.provider.businessName
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();
              const avatar =
                avatarColors[p.provider.category] ?? "bg-slate-600";
              return (
                <div
                  key={p.provider.id}
                  className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row"
                >
                  {/* Score ring */}
                  <div className="flex shrink-0 items-center gap-4 sm:flex-col">
                    {result.fallback ? (
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600">
                        Suggested
                      </span>
                    ) : (
                      <MatchRing score={p.score} />
                    )}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatar}`}
                      >
                        {initials}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">
                        {p.provider.businessName}
                      </h3>
                      {p.provider.verificationStatus === "verified" && (
                        <VerifiedBadge />
                      )}
                    </div>

                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span>
                        ★ {p.provider.rating.toFixed(1)} ({p.provider.totalReviews} reviews)
                      </span>
                      <span>{p.provider.completedJobs} completed jobs</span>
                      <span>📍 {p.provider.location}</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      💰 ${p.topService.service.priceMin}–$                       {p.topService.service.priceMax} ·{" "}
                      {p.provider.verificationStatus === "verified"
                        ? "✓ Verified & active"
                        : "⏳ Pending verification"}
                    </p>

                    {!result.fallback && (
                      <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
                        💡 {p.explanation}
                      </p>
                    )}
                    {result.fallback && (
                      <p className="mt-3 text-sm leading-6 text-slate-500">
                        {p.explanation}
                      </p>
                    )}

                    {!result.fallback && (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700">
                          How was this score calculated?
                        </summary>
                        <div className="mt-2 space-y-1.5">
                          {[
                            { label: "Service relevance (40%)", value: p.breakdown.serviceRelevance },
                            { label: "Location (20%)", value: p.breakdown.location },
                            { label: "Budget fit (15%)", value: p.breakdown.budget },
                            { label: "Provider rating (15%)", value: p.breakdown.rating },
                            { label: "Availability (10%)", value: p.breakdown.availability },
                          ].map((row) => (
                            <div key={row.label} className="flex items-center gap-2">
                              <span className="w-44 text-xs text-slate-500">{row.label}</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-brand-400"
                                  style={{ width: `${row.value}%` }}
                                />
                              </div>
                              <span className="w-8 text-right text-xs font-semibold text-slate-600">
                                {row.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:justify-center">
                    <Link
                      href={`/services/${p.topService.service.id}`}
                      className="rounded-xl bg-brand-500 px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-brand-600"
                    >
                      Book Now
                    </Link>
                    <Link
                      href={`/providers/${p.provider.id}`}
                      className="rounded-xl border border-slate-300 px-5 py-2.5 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      View Profile
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ===== LOADING VIEW =====
  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            ✨ Analyzing your request…
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Matching your problem with services and providers…
          </p>
        </div>
      </div>
    );
  }

  // ===== FORM VIEW =====
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-600">
          ✨ SmartMatch
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          What do you need help with?
        </h1>
        <p className="mt-2 text-slate-500">
          Describe your problem — we&apos;ll find the right service and the
          best provider for you.
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* Progress */}
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Step {step} of 5 · {STEP_LABELS[step - 1]}
            </span>
            <span>{Math.round((step / 5) * 100)}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Step 1 — Problem */}
        {step === 1 && (
          <div className="mt-6">
            <label htmlFor="sm-description" className={labelClass}>
              Describe your problem
            </label>
            <textarea
              id="sm-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell us what you need help with..."
              className={inputClass}
            />
            <p className="mt-2 text-xs text-slate-400">
              Try: &quot;My laptop is very slow and sometimes shuts down by
              itself.&quot;
            </p>
          </div>
        )}

        {/* Step 2 — Location */}
        {step === 2 && (
          <div className="mt-6">
            <label htmlFor="sm-location" className={labelClass}>
              Where are you located?
            </label>
            <select
              id="sm-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={inputClass}
            >
              {LOCATIONS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-400">
              We&apos;ll prioritize providers in your area.
            </p>
          </div>
        )}

        {/* Step 3 — Budget */}
        {step === 3 && (
          <div className="mt-6">
            <label className={labelClass}>What&apos;s your budget?</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="sm-min" className="mb-1 block text-xs text-slate-500">
                  Minimum ($)
                </label>
                <input
                  id="sm-min"
                  type="number"
                  min="0"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="sm-max" className="mb-1 block text-xs text-slate-500">
                  Maximum ($)
                </label>
                <input
                  id="sm-max"
                  type="number"
                  min="0"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 4 — Schedule */}
        {step === 4 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sm-date" className={labelClass}>
                Preferred date
              </label>
              <input
                id="sm-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sm-time" className={labelClass}>
                Preferred time
              </label>
              <input
                id="sm-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* Step 5 — Preference */}
        {step === 5 && (
          <div className="mt-6">
            <p className={labelClass}>Service preference</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { value: "any", label: "Any" },
                { value: "provider", label: "At provider's place" },
                { value: "customer", label: "At my place" },
                { value: "online", label: "Online" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreference(opt.value)}
                  className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${
                    preference === opt.value
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((s) => s - 1);
              }}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              ← Back
            </button>
          ) : (
            <span />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={next}
              className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
            >
              Next →
            </button>
          ) : (
            <button
              type="button"
              onClick={findMatches}
              className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
            >
              ✨ Find My Best Match
            </button>
          )}
        </div>
      </div>
    </div>
  );
}