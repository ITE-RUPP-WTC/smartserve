"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import { getServiceImage } from "@/lib/serviceImages";
import BookingModal from "@/components/BookingModal";
import ServiceCard, { type ServiceCardData } from "@/components/ServiceCard";

const locationTypeLabels: Record<string, string> = {
  provider: "At the provider's place",
  customer: "At your place",
  online: "Online",
};

type Service = {
  id: string;
  name: string;
  description: string;
  category: string;
  locationType: string;
  priceMin: number;
  priceMax: number;
  providerId: string;
};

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

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();

  const [service, setService] = useState<Service | null>(null);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [similar, setSimilar] = useState<ServiceCardData[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    async function load() {
      setService(null);
      setProvider(null);
      setSimilar([]);
      setNotFound(false);
      setImgFailed(false);

      const snap = await getDoc(doc(db, "services", params.id));
      if (!snap.exists()) {
        setNotFound(true);
        return;
      }
      const s = { id: snap.id, ...(snap.data() as Record<string, unknown>) } as Service;
      setService(s);

      const [pSnap, servicesSnap, providersSnap] = await Promise.all([
        getDoc(doc(db, "providers", s.providerId)),
        getDocs(collection(db, "services")),
        getDocs(collection(db, "providers")),
      ]);

      if (pSnap.exists()) {
        setProvider({ id: pSnap.id, ...(pSnap.data() as Record<string, unknown>) } as Provider);
      }

      const providersMap = new Map(
        providersSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
      );

      const rows: ServiceCardData[] = [];
      servicesSnap.docs.forEach((d) => {
        const other = d.data() as Record<string, unknown>;
        if (d.id === s.id || other.isActive === false) return;
        if (String(other.category) !== s.category) return;
        const p = providersMap.get(String(other.providerId));
        if (!p) return;
        rows.push({
          id: d.id,
          name: String(other.name ?? ""),
          description: String(other.description ?? ""),
          category: String(other.category ?? ""),
          locationType: String(other.locationType ?? "provider"),
          priceMin: Number(other.priceMin ?? 0),
          priceMax: Number(other.priceMax ?? 0),
          providerName: String(p.businessName ?? ""),
          providerRating: Number(p.rating ?? 0),
          providerReviews: Number(p.totalReviews ?? 0),
          providerJobs: Number(p.completedJobs ?? 0),
          providerLocation: String(p.location ?? ""),
          providerVerified: p.verificationStatus === "verified",
        });
      });
      setSimilar(rows.slice(0, 3));
    }
    load().catch(() => setNotFound(true));
  }, [params.id]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-4xl">🤔</p>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Service not found</h1>
        <p className="mt-2 text-slate-500">This service may have been removed.</p>
        <Link
          href="/services"
          className="mt-6 inline-block rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Browse all services
        </Link>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-pulse">
          <div className="h-64 w-full rounded-2xl bg-slate-200" />
          <div className="mt-6 h-10 w-2/3 rounded bg-slate-200" />
          <div className="mt-4 h-4 w-full rounded bg-slate-100" />
          <div className="mt-2 h-4 w-5/6 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  const heroImage = getServiceImage(service.category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/services"
        className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        ← Back to all services
      </Link>

      {/* ===== Service photo banner ===== */}
      <div className="relative mt-4 h-56 w-full overflow-hidden rounded-2xl sm:h-72 lg:h-80">
        {imgFailed ? (
          <div className="flex h-full w-full items-center justify-center bg-brand-50 text-6xl">
            🔧
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroImage}
            alt={`${service.category} service photo`}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5 sm:p-8">
          <span className="rounded-full border border-white/30 bg-white/20 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur">
            {service.category}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white drop-shadow sm:text-4xl">
            {service.name}
          </h1>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* ===== Main info ===== */}
        <div className="lg:col-span-2">
          <p className="text-base leading-7 text-slate-600">{service.description}</p>

          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Service type</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {locationTypeLabels[service.locationType] ?? service.locationType}
              </dd>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Price range</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                ${service.priceMin} – ${service.priceMax}
              </dd>
            </div>
          </dl>
        </div>

        {/* ===== Sidebar ===== */}
        <aside className="lg:col-span-1">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Starting from</p>
            <p className="text-3xl font-bold text-slate-900">${service.priceMin}</p>
            <p className="mt-1 text-sm text-slate-500">
              Final price depends on the job — confirm with the provider.
            </p>

            {provider && (
              <Link
                href={`/providers/${provider.id}`}
                className="mt-6 block rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/40"
              >
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  {provider.businessName}
                  {provider.verificationStatus === "verified" && (
                    <svg className="h-4 w-4 shrink-0 text-brand-500" viewBox="0 0 20 20" fill="currentColor" aria-label="Verified Provider">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                    </svg>
                  )}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  ★ {provider.rating.toFixed(1)} ({provider.totalReviews} reviews) ·{" "}
                  {provider.completedJobs} jobs
                </p>
                <p className="mt-0.5 text-xs text-slate-500">📍 {provider.location}</p>
                <p className="mt-2 text-xs font-medium text-brand-600">View provider profile →</p>
              </Link>
            )}

            <div className="mt-6">
              {user?.role === "customer" ? (
                <button
                  type="button"
                  onClick={() => setShowBooking(true)}
                  className="w-full rounded-xl bg-brand-500 px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
                >
                  Book This Service
                </button>
              ) : user ? (
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-500">
                  Booking is available for customer accounts.
                </p>
              ) : (
                <Link
                  href="/login"
                  className="block w-full rounded-xl bg-brand-500 px-4 py-3.5 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
                >
                  Log in to book this service
                </Link>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* ===== Similar services ===== */}
      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold text-slate-900">Similar services</h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
        </section>
      )}

      {showBooking && service && provider && (
        <BookingModal
          service={service}
          provider={provider}
          onClose={() => setShowBooking(false)}
        />
      )}
    </div>
  );
}