"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ProviderLogo from "@/components/ProviderLogo";

const categoryIcons: Record<string, string> = {
  Technology: "💻",
  "Home Services": "🏠",
  "Design & Creative": "🎨",
  Education: "📚",
  Beauty: "💅",
  Automotive: "🚗",
  Events: "🎉",
  "Business Services": "💼",
};

type HomeCategory = { id: string; name: string; description: string };

type HomeProvider = {
  id: string;
  businessName: string;
  category: string;
  location: string;
  rating: number;
  totalReviews: number;
  completedJobs: number;
  verificationStatus: string;
  description: string;
  logoUrl: string;
};

const testimonials = [
  {
    name: "Sokha N.",
    role: "Booked Laptop Repair",
    quote:
      "I described my laptop problem and SmartMatch found the right service in seconds. Booked and fixed the same week!",
    rating: 5,
  },
  {
    name: "Dara P.",
    role: "Booked House Cleaning",
    quote:
      "Finally I can compare prices and reviews before booking. No more asking around in Facebook groups.",
    rating: 5,
  },
  {
    name: "Chantrea S.",
    role: "Booked Wedding Photography",
    quote:
      "The Verified badge gave me confidence. The photographer was professional and the photos are beautiful.",
    rating: 5,
  },
];

const trustPoints = [
  {
    emoji: "✓",
    title: "Verified Providers",
    text: "Every provider is reviewed by our team before earning the Verified badge.",
  },
  {
    emoji: "✨",
    title: "SmartMatch Technology",
    text: "Describe your problem in plain words — we recommend the right service for you.",
  },
  {
    emoji: "💰",
    title: "Transparent Pricing",
    text: "See price ranges upfront. No surprises, no haggling.",
  },
  {
    emoji: "⭐",
    title: "Real Reviews",
    text: "Only customers with completed bookings can leave reviews — feedback you can trust.",
  },
];

function StarRow({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          className={`h-4 w-4 ${s <= value ? "text-amber-400" : "text-slate-200"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 0 0-.364 1.118l1.287 3.957c.3.922-.756 1.688-1.54 1.118l-3.366-2.446a1 1 0 0 0-1.176 0l-3.367 2.446c-.783.57-1.838-.196-1.539-1.118l1.286-3.957a1 1 0 0 0-.363-1.118L2.061 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .951-.69l1.287-3.957Z" />
        </svg>
      ))}
    </span>
  );
}

export default function HomePage() {
  const [categories, setCategories] = useState<HomeCategory[]>([]);
  const [providers, setProviders] = useState<HomeProvider[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [catsSnap, provsSnap] = await Promise.all([
          getDocs(collection(db, "categories")),
          getDocs(collection(db, "providers")),
        ]);

        const cats: HomeCategory[] = [];
        catsSnap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          cats.push({
            id: d.id,
            name: String(v.name ?? ""),
            description: String(v.description ?? ""),
          });
        });
        setCategories(cats);

        const provs: HomeProvider[] = [];
        provsSnap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          provs.push({
            id: d.id,
            businessName: String(v.businessName ?? ""),
            category: String(v.category ?? ""),
            location: String(v.location ?? ""),
            rating: Number(v.rating ?? 0),
            totalReviews: Number(v.totalReviews ?? 0),
            completedJobs: Number(v.completedJobs ?? 0),
            verificationStatus: String(v.verificationStatus ?? "pending"),
            description: String(v.description ?? ""),
            logoUrl: String(v.logoUrl ?? ""),
          });
        });
        provs.sort((a, b) => b.rating - a.rating || b.completedJobs - a.completedJobs);
        setProviders(provs.slice(0, 6));
      } catch {
        // Static sections below still render
      }
    }
    load();
  }, []);

  return (
    <div>
      {/* ================= HERO with photo background ================= */}
      <section className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/60" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-1.5 text-xs font-semibold text-brand-600">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Trusted local services, all in one place
            </span>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Find the right service.
              <br />
              <span className="text-brand-500">Find the right provider.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg lg:mx-0">
              Discover trusted local service providers, compare your options,
              and book the help you need — all in one place.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href="/smart-match"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-brand-600 sm:w-auto"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l1.9 5.7a2 2 0 0 0 1.3 1.3L21 11l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 20l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 11l5.8-1.9a2 2 0 0 0 1.3-1.3L12 2Z" />
                </svg>
                Find My Service
              </Link>
              <Link
                href="/services"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Browse Services
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
              {[
                { value: "120+", label: "Providers" },
                { value: "10+", label: "Categories" },
                { value: "2,000+", label: "Jobs done" },
                { value: "4.8★", label: "Avg rating" },
              ].map((s) => (
                <div key={s.label} className="text-center lg:text-left">
                  <p className="text-2xl font-bold text-slate-900 sm:text-3xl">{s.value}</p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* SmartMatch mock card (desktop) */}
          <div className="hidden lg:block">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-center gap-2">
                <span className="text-lg">✨</span>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  SmartMatch
                </p>
              </div>
              <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
                &quot;My laptop is very slow and sometimes shuts down by itself.&quot;
              </div>
              <div className="mt-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400">matching…</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Laptop Diagnosis</p>
                    <p className="text-xs text-slate-500">TechFix Cambodia · from $3</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    92%
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Laptop Cleaning</p>
                    <p className="text-xs text-slate-500">TechFix Cambodia · from $5</p>
                  </div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                    87%
                  </span>
                </div>
              </div>
              <Link
                href="/smart-match"
                className="mt-4 block text-center text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                Try SmartMatch →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CATEGORIES ================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Popular Categories</h2>
          <p className="mt-2 text-slate-500">
            Whatever you need, there&apos;s a trusted provider for it.
          </p>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href="/services"
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm transition hover:border-brand-300 hover:shadow-md"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-2xl transition group-hover:scale-110">
                {categoryIcons[c.name] ?? "🔧"}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">{c.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ================= FEATURED PROVIDERS ================= */}
      {providers.length > 0 && (
        <section className="bg-slate-50/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Featured Providers</h2>
              <p className="mt-2 text-slate-500">Top-rated, verified businesses on SmartServe.</p>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map((p) => (
                <Link
                  key={p.id}
                  href={`/providers/${p.id}`}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-center gap-4">
                    <ProviderLogo
                      name={p.businessName}
                      logoUrl={p.logoUrl}
                      category={p.category}
                      className="h-12 w-12 text-sm"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 font-semibold text-slate-900">
                        <span className="truncate">{p.businessName}</span>
                        {p.verificationStatus === "verified" && (
                          <svg className="h-4 w-4 shrink-0 text-brand-500" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                          </svg>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.category} · 📍 {p.location}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">{p.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <StarRow value={Math.round(p.rating)} />
                    <p className="text-xs font-medium text-slate-500">
                      ★ {p.rating.toFixed(1)} ({p.totalReviews}) · {p.completedJobs} jobs
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/providers"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                View all providers →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ================= HOW IT WORKS ================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">How SmartServe Works</h2>
          <p className="mt-2 text-slate-500">From problem to solved — in four simple steps.</p>
        </div>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "1",
              emoji: "💬",
              title: "Describe your problem",
              text: "Don't know the exact service name? Just say what's wrong — SmartMatch figures it out.",
            },
            {
              step: "2",
              emoji: "✨",
              title: "Get smart matches",
              text: "See recommended services and the best providers ranked by a transparent match score.",
            },
            {
              step: "3",
              emoji: "📅",
              title: "Book instantly",
              text: "Pick a date, time and budget. The provider confirms your booking.",
            },
            {
              step: "4",
              emoji: "⭐",
              title: "Review your experience",
              text: "After the job is done, rate your provider to help the community.",
            },
          ].map((s) => (
            <div key={s.step} className="relative text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-2xl">
                {s.emoji}
              </span>
              <span className="absolute -top-2 left-1/2 ml-5 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
                {s.step}
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= WHY CHOOSE ================= */}
      <section className="bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Why Choose SmartServe?</h2>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {trustPoints.map((t) => (
              <div key={t.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg font-bold text-emerald-600">
                  {t.emoji}
                </span>
                <h3 className="mt-3 text-base font-semibold text-slate-900">{t.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">What Our Customers Say</h2>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t) => (
            <div key={t.name} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <StarRow value={t.rating} />
              <p className="mt-4 flex-1 text-sm leading-6 text-slate-600">&quot;{t.quote}&quot;</p>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                <p className="text-xs text-slate-400">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= PROVIDER CTA ================= */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-brand-600 px-6 py-12 text-center sm:px-12">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Are you a service provider? 🛠️
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-brand-100 sm:text-base">
            Join SmartServe for free — create your business profile, list your services, and start
            receiving bookings from customers near you.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50"
          >
            Join as a Provider
          </Link>
        </div>
      </section>
    </div>
  );
}