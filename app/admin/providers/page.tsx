"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type AdminProvider = {
  id: string;
  businessName: string;
  category: string;
  location: string;
  verificationStatus: string;
  rating: number;
  totalReviews: number;
  completedJobs: number;
  createdAt?: { toDate?: () => Date } | null;
};

const statusBadges: Record<string, string> = {
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-red-50 text-red-600 border-red-200",
  suspended: "bg-slate-100 text-slate-500 border-slate-300",
};

function formatDate(ts: AdminProvider["createdAt"]): string {
  if (!ts?.toDate) return "—";
  return ts.toDate().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<AdminProvider[] | null>(null);
  const [working, setWorking] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "providers"),
      (snap) => {
        const rows: AdminProvider[] = [];
        snap.forEach((d) =>
          rows.push({ id: d.id, ...(d.data() as Record<string, unknown>) } as AdminProvider)
        );
        // Pending first, then verified, then the rest
        const order: Record<string, number> = { pending: 0, verified: 1, rejected: 2, suspended: 3 };
        rows.sort(
          (a, b) =>
            (order[a.verificationStatus] ?? 9) - (order[b.verificationStatus] ?? 9)
        );
        setProviders(rows);
      },
      () => setProviders([])
    );
    return () => unsub();
  }, []);

  async function setStatus(p: AdminProvider, status: string, actionLabel: string) {
    if (!window.confirm(`${actionLabel} "${p.businessName}"?`)) return;
    setWorking(p.id);
    try {
      await updateDoc(doc(db, "providers", p.id), { verificationStatus: status });
    } catch {
      alert("Could not update the provider. Please try again.");
    } finally {
      setWorking(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Provider Verification
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Review and verify service providers — only verified providers earn the ✓ badge.
      </p>

      {providers === null && (
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      )}

      {providers !== null && (
        <div className="mt-6 space-y-4">
          {providers.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {p.businessName}
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      statusBadges[p.verificationStatus] ?? "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {p.verificationStatus === "pending" && "⏳ "}
                    {p.verificationStatus === "verified" && "✓ "}
                    {p.verificationStatus.charAt(0).toUpperCase() + p.verificationStatus.slice(1)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {p.category} · 📍 {p.location}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  ★ {p.rating.toFixed(1)} ({p.totalReviews} reviews) ·{" "}
                  {p.completedJobs} jobs · registered {formatDate(p.createdAt)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex shrink-0 flex-wrap gap-2">
                {p.verificationStatus === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStatus(p, "verified", "Verify")}
                      disabled={working === p.id}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      ✓ Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(p, "rejected", "Reject")}
                      disabled={working === p.id}
                      className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                    >
                      ✕ Reject
                    </button>
                  </>
                )}
                {p.verificationStatus === "verified" && (
                  <button
                    type="button"
                    onClick={() => setStatus(p, "suspended", "Suspend")}
                    disabled={working === p.id}
                    className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    ⏸ Suspend
                  </button>
                )}
                {(p.verificationStatus === "rejected" ||
                  p.verificationStatus === "suspended") && (
                  <button
                    type="button"
                    onClick={() => setStatus(p, "verified", "Re-verify")}
                    disabled={working === p.id}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    ✓ Re-verify
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}