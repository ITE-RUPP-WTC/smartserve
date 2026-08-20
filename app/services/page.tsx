"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ServiceCard, { type ServiceCardData } from "@/components/ServiceCard";

const LOCATIONS = ["Phnom Penh", "Siem Reap", "Battambang", "Other"];

const selectClass =
  "rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

export default function ServicesPage() {
  // null = still loading, [] = loaded but empty
  const [services, setServices] = useState<ServiceCardData[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");
  const [maxPrice, setMaxPrice] = useState("all");
  const [minRating, setMinRating] = useState("all");
  const [sort, setSort] = useState("popular");

  // Search debounce — waits 300ms after the user stops typing 🔍
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Load services + providers from Firestore and join them
  useEffect(() => {
    async function load() {
      try {
        const [servicesSnap, providersSnap] = await Promise.all([
          getDocs(collection(db, "services")),
          getDocs(collection(db, "providers")),
        ]);

        const providers = new Map(
          providersSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
        );

        const rows: ServiceCardData[] = [];
        servicesSnap.forEach((d) => {
          const s = d.data() as Record<string, unknown>;
          if (s.isActive === false) return;
          const p = providers.get(String(s.providerId));
          if (!p) return;

          rows.push({
            id: d.id,
            name: String(s.name ?? ""),
            description: String(s.description ?? ""),
            category: String(s.category ?? ""),
            locationType: String(s.locationType ?? "provider"),
            priceMin: Number(s.priceMin ?? 0),
            priceMax: Number(s.priceMax ?? 0),
            providerName: String(p.businessName ?? "Unknown"),
            providerRating: Number(p.rating ?? 0),
            providerReviews: Number(p.totalReviews ?? 0),
            providerJobs: Number(p.completedJobs ?? 0),
            providerLocation: String(p.location ?? ""),
            providerVerified: p.verificationStatus === "verified",
          });
        });

        setServices(rows);
      } catch {
        setLoadError(true);
        setServices([]);
      }
    }
    load();
  }, []);

  // Unique category names for the filter dropdown
  const categories = useMemo(() => {
    if (!services) return [];
    return Array.from(new Set(services.map((s) => s.category))).sort();
  }, [services]);

  // Filter + sort
  const filtered = useMemo(() => {
    if (!services) return [];

    let rows = services;

    if (search) {
      rows = rows.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.description.toLowerCase().includes(search) ||
          s.providerName.toLowerCase().includes(search)
      );
    }
    if (category !== "all") rows = rows.filter((s) => s.category === category);
    if (location !== "all") rows = rows.filter((s) => s.providerLocation === location);
    if (maxPrice !== "all") rows = rows.filter((s) => s.priceMin <= Number(maxPrice));
    if (minRating !== "all") rows = rows.filter((s) => s.providerRating >= Number(minRating));

    const sorted = [...rows];
    if (sort === "rating") sorted.sort((a, b) => b.providerRating - a.providerRating);
    else if (sort === "price-asc") sorted.sort((a, b) => a.priceMin - b.priceMin);
    else if (sort === "price-desc") sorted.sort((a, b) => b.priceMin - a.priceMin);
    else sorted.sort((a, b) => b.providerJobs - a.providerJobs);

    return sorted;
  }, [services, search, category, location, maxPrice, minRating, sort]);

  function clearFilters() {
    setSearchInput("");
    setCategory("all");
    setLocation("all");
    setMaxPrice("all");
    setMinRating("all");
    setSort("popular");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Browse Services</h1>
      <p className="mt-2 text-slate-500">
        Find trusted local service providers for whatever you need.
      </p>

      {/* ===== Loading skeletons ===== */}
      {services === null && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-5 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-4 w-full rounded bg-slate-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-6 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-slate-200" />
                <div className="h-4 w-32 rounded bg-slate-100" />
              </div>
              <div className="mt-6 h-8 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {/* ===== Load error ===== */}
      {loadError && (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          We couldn&apos;t load the services. Please refresh the page and try again.
        </div>
      )}

      {/* ===== Main content ===== */}
      {services !== null && (
        <>
          {/* Filters */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search services or providers…"
              aria-label="Search services"
              className={`${selectClass} sm:col-span-2 lg:col-span-1`}
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category" className={selectClass}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Filter by location" className={selectClass}>
              <option value="all">All locations</option>
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} aria-label="Filter by price" className={selectClass}>
              <option value="all">Any budget</option>
              <option value="10">From under $10</option>
              <option value="20">From under $20</option>
              <option value="50">From under $50</option>
            </select>
            <select value={minRating} onChange={(e) => setMinRating(e.target.value)} aria-label="Filter by rating" className={selectClass}>
              <option value="all">Any rating</option>
              <option value="4">4.0+ stars</option>
              <option value="4.5">4.5+ stars</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort services" className={selectClass}>
              <option value="popular">Sort: Popularity</option>
              <option value="rating">Sort: Rating</option>
              <option value="price-asc">Sort: Price (low → high)</option>
              <option value="price-desc">Sort: Price (high → low)</option>
            </select>
          </div>

          {/* Result count */}
          <p className="mt-6 text-sm text-slate-500">
            {filtered.length} service{filtered.length !== 1 && "s"} found
          </p>

          {/* Cards grid */}
          {filtered.length > 0 ? (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          ) : (
            /* Empty state */
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center">
              <p className="text-4xl">🔍</p>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">No services found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Try different keywords or clear your filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Clear all filters
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}