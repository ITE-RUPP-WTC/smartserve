import Link from "next/link";
import { getServiceImage } from "@/lib/serviceImages";

const categoryBadgeColors: Record<string, string> = {
  Technology: "bg-blue-50 text-blue-700 border-blue-200",
  "Home Services": "bg-amber-50 text-amber-700 border-amber-200",
  "Design & Creative": "bg-purple-50 text-purple-700 border-purple-200",
  Education: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Beauty: "bg-pink-50 text-pink-700 border-pink-200",
  Automotive: "bg-slate-100 text-slate-700 border-slate-300",
  Events: "bg-rose-50 text-rose-700 border-rose-200",
};

const avatarColors: Record<string, string> = {
  Technology: "bg-blue-600",
  "Home Services": "bg-amber-600",
  "Design & Creative": "bg-purple-600",
  Education: "bg-emerald-600",
  Beauty: "bg-pink-600",
  Automotive: "bg-slate-600",
  Events: "bg-rose-600",
};

const locationTypeLabels: Record<string, string> = {
  provider: "At provider's place",
  customer: "At your place",
  online: "Online",
};

export type ServiceCardData = {
  id: string;
  name: string;
  description: string;
  category: string;
  locationType: string;
  priceMin: number;
  priceMax: number;
  providerName: string;
  providerRating: number;
  providerReviews: number;
  providerJobs: number;
  providerLocation: string;
  providerVerified: boolean;
};

export default function ServiceCard({ service }: { service: ServiceCardData }) {
  const badge = categoryBadgeColors[service.category] ?? "bg-slate-100 text-slate-700 border-slate-200";
  const avatar = avatarColors[service.category] ?? "bg-slate-600";
  const initials = service.providerName
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Link
      href={`/services/${service.id}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      {/* ===== Category photo ===== */}
      <div className="relative h-36 w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getServiceImage(service.category)}
          alt={`${service.category} service`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 hover:scale-105"
        />
        <span
          className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur ${badge}`}
        >
          {service.category}
        </span>
      </div>

      {/* ===== Card content ===== */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-slate-400">
            {locationTypeLabels[service.locationType] ?? service.locationType}
          </span>
        </div>

        <h3 className="mt-2 text-lg font-semibold text-slate-900">{service.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{service.description}</p>

        <div className="mt-4 flex items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatar}`}
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-sm font-medium text-slate-800">
              <span className="truncate">{service.providerName}</span>
              {service.providerVerified && (
                <svg className="h-4 w-4 shrink-0 text-brand-500" viewBox="0 0 20 20" fill="currentColor" aria-label="Verified Provider">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                </svg>
              )}
            </p>
            <p className="text-xs text-slate-500">
              {service.providerJobs} jobs · {service.providerLocation}
            </p>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Starting from</p>
            <p className="text-lg font-bold text-slate-900">${service.priceMin}</p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
            ★ {service.providerRating.toFixed(1)} ({service.providerReviews})
          </span>
        </div>
      </div>
    </Link>
  );
}