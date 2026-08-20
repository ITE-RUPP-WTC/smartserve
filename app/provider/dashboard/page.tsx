"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

type Booking = {
  id: string;
  serviceName: string;
  customerName: string;
  bookingDate: string;
  bookingTime: string;
  status: string;
  priceMin: number;
  priceMax: number;
};

type ProviderProfile = {
  businessName: string;
  category: string;
  location: string;
  verificationStatus: string;
  rating: number;
  totalReviews: number;
  completedJobs: number;
};

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
  accepted: { label: "Accepted", className: "bg-blue-50 text-blue-700 border-blue-200" },
  "in-progress": { label: "In Progress", className: "bg-purple-50 text-purple-700 border-purple-200" },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-600 border-red-200" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-500 border-slate-200" },
};

export default function ProviderDashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [serviceCount, setServiceCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Load business profile
    getDoc(doc(db, "providers", user.uid)).then((snap) => {
      if (snap.exists()) setProfile(snap.data() as ProviderProfile);
    });

    // Live bookings for THIS provider
    const bq = query(
      collection(db, "bookings"),
      where("providerId", "==", user.uid)
    );
    const unsubB = onSnapshot(bq, (snap) => {
      const rows: Booking[] = [];
      snap.forEach((d) =>
        rows.push({ id: d.id, ...(d.data() as Record<string, unknown>) } as Booking)
      );
      rows.sort((a, b) =>
        (b.bookingDate ?? "").localeCompare(a.bookingDate ?? "")
      );
      setBookings(rows);
    });

    // Live count of THIS provider's services
    const sq = query(
      collection(db, "services"),
      where("providerId", "==", user.uid)
    );
    const unsubS = onSnapshot(sq, (snap) => setServiceCount(snap.size));

    return () => {
      unsubB();
      unsubS();
    };
  }, [user]);

  const pending = bookings.filter((b) => b.status === "pending").length;
  const completed = bookings.filter((b) => b.status === "completed").length;
  const estimatedEarnings = bookings
    .filter((b) => b.status === "completed")
    .reduce(
      (sum, b) => sum + (Number(b.priceMin) + Number(b.priceMax)) / 2,
      0
    );

  const stats = [
    { label: "Services", value: String(serviceCount) },
    { label: "Total Bookings", value: String(bookings.length) },
    { label: "Pending Requests", value: String(pending) },
    { label: "Completed Jobs", value: String(completed) },
    {
      label: "Rating",
      value: profile ? `★ ${Number(profile.rating ?? 0).toFixed(1)}` : "—",
    },
    { label: "Est. Earnings", value: `$${estimatedEarnings.toFixed(0)}` },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {profile?.businessName ?? user?.fullName}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {profile?.category ? `${profile.category} · ` : ""}
        📍 {profile?.location ?? user?.location ?? ""}
      </p>

      {/* Verification banner */}
      {profile?.verificationStatus === "verified" && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-sm font-medium text-emerald-700">
          ✓ Verified Provider
        </div>
      )}
      {profile?.verificationStatus !== "verified" && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-sm font-medium text-amber-700">
          ⏳ Verification pending — an admin will review your profile soon
        </div>
      )}

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm"
          >
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
              {s.label}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Earnings are estimated from the mid-range price of completed jobs.
      </p>

      {/* Quick action when no services */}
      {serviceCount === 0 && (
        <div className="mt-8 rounded-2xl border border-brand-200 bg-brand-50/60 p-6">
          <h3 className="text-base font-semibold text-slate-900">
            🚀 Get your first booking
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Customers can&apos;t book you yet — add your first service so you
            appear in search results.
          </p>
          <Link
            href="/provider/services"
            className="mt-3 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            + Add a Service
          </Link>
        </div>
      )}

      {/* Recent bookings */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
          <Link
            href="/provider/bookings"
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            View all →
          </Link>
        </div>

        {bookings.length > 0 ? (
          <div className="mt-3 space-y-3">
            {bookings.slice(0, 5).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {b.serviceName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.customerName} · {b.bookingDate} at {b.bookingTime}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    statusConfig[b.status]?.className ??
                    "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {statusConfig[b.status]?.label ?? b.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-500">
            No bookings yet — they&apos;ll appear here the moment a customer
            books you. 📅
          </div>
        )}
      </section>
    </div>
  );
}
