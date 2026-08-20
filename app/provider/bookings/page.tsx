"use client";

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  increment,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

type ProviderBooking = {
  id: string;
  serviceName: string;
  customerName: string;
  customerPhone?: string;
  bookingDate: string;
  bookingTime: string;
  priceMin: number;
  priceMax: number;
  locationType: string;
  customerNote?: string;
  status: string;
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

const locationLabels: Record<string, string> = {
  provider: "At your place",
  customer: "At customer's place",
  online: "Online",
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ProviderBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<ProviderBooking[] | null>(null);
  const [tab, setTab] = useState("all");
  const [working, setWorking] = useState<string | null>(null);

  // Live list of ONLY this provider's bookings
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "bookings"),
      where("providerId", "==", user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ProviderBooking[] = [];
        snap.forEach((d) =>
          rows.push({
            id: d.id,
            ...(d.data() as Record<string, unknown>),
          } as ProviderBooking)
        );
        rows.sort((a, b) =>
          (b.bookingDate ?? "").localeCompare(a.bookingDate ?? "")
        );
        setBookings(rows);
      },
      () => setBookings([])
    );
    return () => unsub();
  }, [user]);

  const filtered = useMemo(() => {
    if (!bookings) return [];
    if (tab === "all") return bookings;
    return bookings.filter((b) => b.status === tab);
  }, [bookings, tab]);

  // ---- Status updates ----
  async function updateStatus(id: string, status: string) {
    setWorking(id);
    try {
      await updateDoc(doc(db, "bookings", id), { status });

      // Completing a job also increments the provider's counter 📈
      if (status === "completed" && user) {
        await updateDoc(doc(db, "providers", user.uid), {
          completedJobs: increment(1),
        });
      }
    } catch {
      alert("Could not update the booking. Please try again.");
    } finally {
      setWorking(null);
    }
  }

  function handleAccept(id: string) {
    updateStatus(id, "accepted");
  }

  function handleReject(id: string) {
    if (!window.confirm("Reject this booking request? The customer will be notified of the rejection.")) return;
    updateStatus(id, "rejected");
  }

  function handleStart(id: string) {
    updateStatus(id, "in-progress");
  }

  function handleComplete(id: string) {
    if (!window.confirm("Mark this job as completed? The customer will then be able to leave a review.")) return;
    updateStatus(id, "completed");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Bookings
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Manage requests from your customers — accept, work, complete.
      </p>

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
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-5 w-40 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-4 h-8 w-64 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Booking cards */}
      {bookings !== null && filtered.length > 0 && (
        <div className="mt-6 space-y-4">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {b.serviceName}
                  </h3>
                  <p className="text-sm text-slate-500">
                    👤 {b.customerName}
                    {b.customerPhone ? ` · 📞 ${b.customerPhone}` : ""}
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

              <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
                <span>📅 {formatDate(b.bookingDate)}</span>
                <span>⏰ {b.bookingTime}</span>
                <span>💰 ${b.priceMin}–${b.priceMax}</span>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                📍 {locationLabels[b.locationType] ?? b.locationType}
              </p>

              {b.customerNote && (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  📝 {b.customerNote}
                </p>
              )}

              {/* ===== Action buttons by status ===== */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                {b.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAccept(b.id)}
                      disabled={working === b.id}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      ✓ Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(b.id)}
                      disabled={working === b.id}
                      className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      ✕ Reject
                    </button>
                  </>
                )}

                {b.status === "accepted" && (
                  <button
                    type="button"
                    onClick={() => handleStart(b.id)}
                    disabled={working === b.id}
                    className="rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    ▶ Start Job
                  </button>
                )}

                {b.status === "in-progress" && (
                  <button
                    type="button"
                    onClick={() => handleComplete(b.id)}
                    disabled={working === b.id}
                    className="rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    ✓ Mark Completed
                  </button>
                )}

                {(b.status === "completed" ||
                  b.status === "rejected" ||
                  b.status === "cancelled") && (
                  <p className="text-sm text-slate-400">
                    No actions available for this booking.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {bookings !== null && filtered.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="text-4xl">📅</p>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            {bookings.length === 0 ? "No bookings yet" : "Nothing in this tab"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {bookings.length === 0
              ? "When customers book your services, requests will appear here instantly."
              : "Try another tab to see your other bookings."}
          </p>
        </div>
      )}
    </div>
  );
}