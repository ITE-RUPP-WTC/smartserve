"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ServiceCard, { type ServiceCardData } from "@/components/ServiceCard";
import ProviderLogo from "@/components/ProviderLogo";

type Provider = {
  id: string;
  businessName: string;
  description: string;
  location: string;
  category: string;
  rating: number;
  totalReviews: number;
  completedJobs: number;
  verificationStatus: string;
  logoUrl: string;
};

type ReviewItem = {
  id: string;
  customerName: string;
  serviceName: string;
  rating: number;
  comment: string;
  createdAt: { toDate?: () => Date } | null;
};

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`h-4 w-4 ${star <= value ? "text-amber-400" : "text-slate-200"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 0 0-.364 1.118l1.287 3.957c.3.922-.756 1.688-1.54 1.118l-3.366-2.446a1 1 0 0 0-1.176 0l-3.367 2.446c-.783.57-1.838-.196-1.539-1.118l1.286-3.957a1 1 0 0 0-.363-1.118L2.061 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .951-.69l1.287-3.957Z" />
        </svg>
      ))}
    </span>
  );
}

function formatReviewDate(ts: ReviewItem["createdAt"]): string {
  if (!ts?.toDate) return "";
  return ts.toDate().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ProviderProfilePage() {
  const params = useParams<{ id: string }>();

  const [provider, setProvider] = useState<Provider | null>(null);
  const [services, setServices] = useState<ServiceCardData[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[] | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function load() {
      const snap = await getDoc(doc(db, "providers", params.id));
      if (!snap.exists()) {
        setNotFound(true);
        return;
      }
      const p = { id: snap.id, ...(snap.data() as Record<string, unknown>) } as Provider;
      setProvider(p);

      const [servicesSnap, reviewsSnap] = await Promise.all([
        getDocs(collection(db, "services")),
        getDocs(query(collection(db, "reviews"), where("providerId", "==", p.id))),
      ]);

      const rows: ServiceCardData[] = [];
      servicesSnap.docs.forEach((d) => {
        const s = d.data() as Record<string, unknown>;
        if (String(s.providerId) !== p.id || s.isActive === false) return;
        rows.push({
          id: d.id,
          name: String(s.name ?? ""),
          description: String(s.description ?? ""),
          category: String(s.category ?? ""),
          locationType: String(s.locationType ?? "provider"),
          priceMin: Number(s.priceMin ?? 0),
          priceMax: Number(s.priceMax ?? 0),
          providerName: p.businessName,
          providerRating: p.rating,
          providerReviews: p.totalReviews,
          providerJobs: p.completedJobs,
          providerLocation: p.location,
          providerVerified: p.verificationStatus === "verified",
        });
      });
      setServices(rows);

      const reviewRows: ReviewItem[] = [];
      reviewsSnap.docs.forEach((d) => {
        const r = d.data() as Record<string, unknown>;
        reviewRows.push({
          id: d.id,
          customerName: String(r.customerName ?? ""),
          serviceName: String(r.serviceName ?? ""),
          rating: Number(r.rating ?? 0),
          comment: String(r.comment ?? ""),
          createdAt: (r.createdAt as ReviewItem["createdAt"]) ?? null,
        });
      });
      reviewRows.sort(
        (a, b) => (b.createdAt?.toDate?.().getTime() ?? 0) - (a.createdAt?.toDate?.().getTime() ?? 0)
      );
      setReviews(reviewRows);
    }
    load().catch(() => setNotFound(true));
  }, [params.id]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-4xl">🤔</p>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Provider not found</h1>
        <Link
          href="/services"
          className="mt-6 inline-block rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Browse services
        </Link>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-pulse">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-2xl bg-slate-200" />
            <div className="space-y-2">
              <div className="h-6 w-56 rounded bg-slate-200" />
              <div className="h-4 w-40 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* ===== Provider header ===== */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <ProviderLogo
            name={provider.businessName}
            logoUrl={provider.logoUrl}
            category={provider.category}
            className="h-20 w-20 text-2xl"
            rounded="rounded-2xl"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {provider.businessName}
              </h1>
              {provider.verificationStatus === "verified" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                  </svg>
                  Verified Provider
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {provider.category} · 📍 {provider.location}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-slate-100 pt-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">★ {provider.rating.toFixed(1)}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">Rating</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">{provider.totalReviews}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">Reviews</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">{provider.completedJobs}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">Completed jobs</p>
          </div>
        </div>

        {/* About */}
        {provider.description && (
          <div className="mt-6 border-t border-slate-100 pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">About</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{provider.description}</p>
          </div>
        )}
      </div>

      {/* ===== Services ===== */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">
          Services by {provider.businessName}
        </h2>
        {services.length > 0 ? (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-sm text-slate-500">
            This provider has no active services yet.
          </div>
        )}
      </section>

      {/* ===== Reviews ===== */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">
          Reviews ({reviews?.length ?? 0})
        </h2>

        {reviews === null && (
          <div className="mt-4 space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
                <div className="h-4 w-32 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}

        {reviews !== null && reviews.length > 0 && (
          <div className="mt-4 space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{r.customerName}</p>
                    <p className="text-xs text-slate-400">
                      {r.serviceName}
                      {formatReviewDate(r.createdAt) ? ` · ${formatReviewDate(r.createdAt)}` : ""}
                    </p>
                  </div>
                  <Stars value={r.rating} />
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{r.comment}</p>
              </div>
            ))}
          </div>
        )}

        {reviews !== null && reviews.length === 0 && (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-sm text-slate-500">
            No reviews yet — be the first to review after booking this provider!
          </div>
        )}
      </section>
    </div>
  );
}