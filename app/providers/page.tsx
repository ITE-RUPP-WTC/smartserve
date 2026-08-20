"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ProviderLogo from "@/components/ProviderLogo";

const LOCATIONS = ["Phnom Penh", "Siem Reap", "Battambang", "Other"];

type ProviderCard = {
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

const selectClass =
  "rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderCard[] | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(db, "providers"));
        const rows: ProviderCard[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          rows.push({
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
        rows.sort((a, b) => b.rating - a.rating || b.completedJobs - a.completedJobs);
        setProviders(rows);
      } catch {
        setProviders([]);
      }
    }
    load();
  }, []);

  const categories = useMemo(() => {
    if (!providers) return [];
    return Array.from(new Set(providers.map((p) => p.category))).sort();
  }, [providers]);

  const filtered = useMemo(() => {
    if (!providers) return [];
    let rows = providers;
    if (search) {
      rows = rows.filter(
        (p) =>
          p.businessName.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search)
      );
    }
    if (category !== "all") rows = rows.filter((p) => p.category === category);
    if (location !== "all") rows = rows.filter((p) => p.location === location);
    return rows;
  }, [providers, search, category, location]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        Our Providers
      </h1>
      <p className="mt-2 text-slate-500">
        Trusted, rated and verified service businesses near you.
      </p>

      {providers === null && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-slate-200" />
                <div className="h-4 w-32 rounded bg-slate-100" />
              </div>
              <div className="mt-4 h-4 w-full rounded bg-slate-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {providers !== null && (
        <>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search providers…"
              aria-label="Search providers"
              className={selectClass}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className={selectClass}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Filter by location"
              className={selectClass}
            >
              <option value="all">All locations</option>
              {LOCATIONS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            {filtered.length} provider{filtered.length !== 1 && "s"} found
          </p>

          {filtered.length > 0 ? (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => (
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
                          <svg className="h-4 w-4 shrink-0 text-brand-500" viewBox="0 0 20 20" fill="currentColor" aria-label="Verified">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                          </svg>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.category} · 📍 {p.location}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 flex-1 text-sm leading-6 text-slate-500">
                    {p.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-sm font-bold text-slate-900">
                      ★ {p.rating.toFixed(1)}
                      <span className="ml-1 text-xs font-normal text-slate-400">
                        ({p.totalReviews} reviews)
                      </span>
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {p.completedJobs} jobs done
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center">
              <p className="text-4xl">🔍</p>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">
                No providers found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try different search terms or clear the filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setCategory("all");
                  setLocation("all");
                }}
                className="mt-4 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Clear filters
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}