"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import ReviewModal, { type ReviewBookingInfo } from "@/components/ReviewModal";

type Booking = {
  id: string;
  serviceName: string;
  providerName: string;
  providerId?: string;
  bookingDate: string;
  bookingTime: string;
  priceMin: number;
  priceMax: number;
  locationType: string;
  customerNote?: string;
  status: string;
  reviewed?: boolean;
};

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
  accepted: { label: "Accepted", className: "bg-blue-50 text-blue-700 border-blue-200" },
  "in-progress": { label: "In Progress", className: "bg-purple-50 text-purple-700 border-purple-200" },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-600 border-red-200" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-500 border-slate-200" },
};

const TABS = ["all", "pending", "accepted", "in-progress", "completed", "rejected", "cancelled"];

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function MyBookingsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState("all");
  const [reviewing, setReviewing] = useState<ReviewBookingInfo | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "customer") {
      router.replace("/dashboard");
      return;
    }

    const q = query(collection(db, "bookings"), where("customerId", "==", user.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: Booking[] = [];
        snap.forEach((d) =>
          rows.push({ id: d.id, ...(d.data() as Record<string, unknown>) } as Booking)
        );
        rows.sort((a, b) => (b.bookingDate ?? "").localeCompare(a.bookingDate ?? ""));
        setBookings(rows);
      },
      () => setBookings([])
    );

    return () => unsub();
  }, [loading, user, router]);

  const filtered = useMemo(() => {
    if (!bookings) return [];
    if (tab === "all") return bookings;
    return bookings.filter((b) => b.status === tab);
  }, [bookings, tab]);

  async function handleCancel(id: string) {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    try {
      await updateDoc(doc(db, "bookings", id), { status: "cancelled" });
    } catch {
      alert("Could not cancel the booking. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Bookings</h1>
      <p className="mt-2 text-slate-500">Track and manage all your service bookings.</p>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {TABS.map((t) => {
          const count =
            t === "all"
              ? bookings?.length ?? 0
              : bookings?.filter((b) => b.status === t).length ?? 0;
          const label = t === "all" ? "All" : statusConfig[t]?.label ?? t;
          const active = tab === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                active
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {/* Loading skeletons */}
      {bookings === null && (
        <div className="mt-6 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-6 w-1/2 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-4 h-4 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Bookings */}
      {bookings !== null && filtered.length > 0 && (
        <div className="mt-6 space-y-4">
          {filtered.map((b) => (
            <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{b.serviceName}</h3>
                  <p className="text-sm text-slate-500">by {b.providerName}</p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    statusConfig[b.status]?.className ?? "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {statusConfig[b.status]?.label ?? b.status}
                </span>
              </div>

              <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
                <span>📅 {formatDate(b.bookingDate)}</span>
                <span>⏰ {b.bookingTime}</span>
                <span>💰 ${b.priceMin}–${b.priceMax}</span>
              </div>

              {b.customerNote && (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  📝 {b.customerNote}
                </p>
              )}

              {/* Cancel (pending only) */}
              {b.status === "pending" && (
                <button
                  type="button"
                  onClick={() => handleCancel(b.id)}
                  className="mt-4 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Cancel booking
                </button>
              )}

              {/* ⭐ Review (completed only, once) */}
              {b.status === "completed" && b.providerId && (
                b.reviewed ? (
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700">
                    ⭐ Reviewed — thank you!
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setReviewing({
                        id: b.id,
                        serviceName: b.serviceName,
                        providerId: b.providerId!,
                        providerName: b.providerName,
                      })
                    }
                    className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600"
                  >
                    ⭐ Write Review
                  </button>
                )
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {bookings !== null && filtered.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center">
          <p className="text-4xl">📅</p>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            {bookings.length === 0 ? "No bookings yet" : "Nothing in this tab"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {bookings.length === 0
              ? "Browse services and book your first one!"
              : "Try another tab to see your other bookings."}
          </p>
          <Link
            href="/services"
            className="mt-4 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Browse Services
          </Link>
        </div>
      )}

      {/* Review modal */}
      {reviewing && (
        <ReviewModal booking={reviewing} onClose={() => setReviewing(null)} />
      )}
    </div>
  );
}