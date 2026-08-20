"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

// ---------- Types ----------

type UserRow = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  createdAt: { toDate?: () => Date } | null;
};

type ProviderRow = {
  id: string;
  businessName: string;
  category: string;
  verificationStatus: string;
  rating: number;
  completedJobs: number;
};

type Analytics = {
  totalUsers: number;
  customers: number;
  providerAccounts: number;
  totalProviders: number;
  verifiedProviders: number;
  pendingProviders: number;
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  pendingBookings: number;
  completedBookings: number;
  totalReviews: number;
  estimatedRevenue: number;
  statusCounts: { status: string; count: number }[];
  topProviders: ProviderRow[];
  recentUsers: UserRow[];
};

// ---------- Helpers ----------

const STATUS_ORDER = ["pending", "accepted", "in-progress", "completed", "rejected", "cancelled"];

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  "in-progress": "In Progress",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-400",
  accepted: "bg-blue-400",
  "in-progress": "bg-purple-400",
  completed: "bg-emerald-500",
  rejected: "bg-red-400",
  cancelled: "bg-slate-300",
};

function toDateLabel(ts: { toDate?: () => Date } | null | undefined): string {
  if (!ts?.toDate) return "—";
  try {
    return ts.toDate().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function readString(v: Record<string, unknown>, key: string, fallback: string): string {
  return typeof v[key] === "string" ? (v[key] as string) : fallback;
}

function readNumber(v: Record<string, unknown>, key: string): number {
  return typeof v[key] === "number" ? (v[key] as number) : 0;
}

// ---------- Page ----------

export default function AdminDashboardPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [usersSnap, providersSnap, servicesSnap, bookingsSnap, reviewsSnap] =
          await Promise.all([
            getDocs(collection(db, "users")),
            getDocs(collection(db, "providers")),
            getDocs(collection(db, "services")),
            getDocs(collection(db, "bookings")),
            getDocs(collection(db, "reviews")),
          ]);

        // ---- Build typed rows (each field read safely) ----
        const users: UserRow[] = usersSnap.docs.map((d) => {
          const v = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            fullName: readString(v, "fullName", "—"),
            email: readString(v, "email", ""),
            role: readString(v, "role", "customer"),
            createdAt: (v.createdAt as UserRow["createdAt"]) ?? null,
          };
        });

        const providers: ProviderRow[] = providersSnap.docs.map((d) => {
          const v = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            businessName: readString(v, "businessName", "—"),
            category: readString(v, "category", ""),
            verificationStatus: readString(v, "verificationStatus", "pending"),
            rating: readNumber(v, "rating"),
            completedJobs: readNumber(v, "completedJobs"),
          };
        });

        const serviceRows = servicesSnap.docs.map((d) => {
          const v = d.data() as Record<string, unknown>;
          return { isActive: v.isActive !== false };
        });

        const bookingRows = bookingsSnap.docs.map((d) => {
          const v = d.data() as Record<string, unknown>;
          return {
            status: readString(v, "status", "pending"),
            priceMin: readNumber(v, "priceMin"),
            priceMax: readNumber(v, "priceMax"),
          };
        });

        // ---- Compute stats ----
        const statusCountsMap: Record<string, number> = {};
        let completedValue = 0;
        bookingRows.forEach((b) => {
          statusCountsMap[b.status] = (statusCountsMap[b.status] ?? 0) + 1;
          if (b.status === "completed") {
            completedValue += (b.priceMin + b.priceMax) / 2;
          }
        });

        const statusCounts = STATUS_ORDER.map((status) => ({
          status,
          count: statusCountsMap[status] ?? 0,
        }));

        const topProviders = [...providers]
          .sort((a, b) => b.completedJobs - a.completedJobs)
          .slice(0, 5);

        const recentUsers = [...users]
          .sort(
            (a, b) =>
              (b.createdAt?.toDate?.().getTime() ?? 0) -
              (a.createdAt?.toDate?.().getTime() ?? 0)
          )
          .slice(0, 6);

        setData({
          totalUsers: users.length,
          customers: users.filter((u) => u.role === "customer").length,
          providerAccounts: users.filter((u) => u.role === "provider").length,
          totalProviders: providers.length,
          verifiedProviders: providers.filter(
            (p) => p.verificationStatus === "verified"
          ).length,
          pendingProviders: providers.filter(
            (p) => p.verificationStatus === "pending"
          ).length,
          totalServices: serviceRows.length,
          activeServices: serviceRows.filter((s) => s.isActive).length,
          totalBookings: bookingRows.length,
          pendingBookings: statusCountsMap["pending"] ?? 0,
          completedBookings: statusCountsMap["completed"] ?? 0,
          totalReviews: reviewsSnap.size,
          estimatedRevenue: completedValue * 0.1,
          statusCounts,
          topProviders,
          recentUsers,
        });
      } catch {
        setError(true);
      }
    }
    load();
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
        Could not load analytics. Please refresh the page.
      </div>
    );
  }

  if (!data) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-56 rounded bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-100" />
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Users",
      value: data.totalUsers,
      sub: `${data.customers} customers · ${data.providerAccounts} providers`,
    },
    {
      label: "Providers",
      value: data.totalProviders,
      sub: `${data.verifiedProviders} verified`,
    },
    {
      label: "Pending Verifications",
      value: data.pendingProviders,
      sub: "awaiting review",
    },
    {
      label: "Services",
      value: data.totalServices,
      sub: `${data.activeServices} active`,
    },
    {
      label: "Total Bookings",
      value: data.totalBookings,
      sub: `${data.pendingBookings} pending`,
    },
    {
      label: "Completed Bookings",
      value: data.completedBookings,
      sub: "all time",
    },
    {
      label: "Total Reviews",
      value: data.totalReviews,
      sub: "customer feedback",
    },
    {
      label: "Est. Revenue (10%)",
      value: `$${data.estimatedRevenue.toFixed(2)}`,
      sub: "commission model",
    },
  ];

  const maxCount = Math.max(...data.statusCounts.map((s) => s.count), 1);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Platform Analytics
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Overview of SmartServe activity — users, providers, bookings and revenue.
      </p>

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {s.label}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Bookings by status */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Bookings by Status</h2>
          <div className="mt-4 space-y-3">
            {data.statusCounts.map((row) => (
              <div key={row.status} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-xs font-medium text-slate-500">
                  {STATUS_LABELS[row.status] ?? row.status}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${STATUS_COLORS[row.status] ?? "bg-slate-300"}`}
                    style={{ width: `${(row.count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right text-xs font-semibold text-slate-700">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top providers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Top Providers</h2>
          <div className="mt-4 space-y-3">
            {data.topProviders.map((p, i) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {p.businessName}
                      {p.verificationStatus === "verified" && " ✓"}
                    </p>
                    <p className="text-xs text-slate-400">{p.category}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-slate-900">{p.completedJobs} jobs</p>
                  <p className="text-xs text-slate-400">★ {p.rating.toFixed(1)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent users */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Recent Sign-ups</h2>
        <div className="mt-4 divide-y divide-slate-100">
          {data.recentUsers.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">{u.fullName}</p>
                <p className="text-xs text-slate-400">{u.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    u.role === "admin"
                      ? "bg-purple-50 text-purple-700"
                      : u.role === "provider"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {u.role}
                </span>
                <span className="text-xs text-slate-400">
                  {toDateLabel(u.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}