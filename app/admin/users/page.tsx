"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  location?: string;
  status?: string;
  createdAt?: { toDate?: () => Date } | null;
};

const ROLES = ["all", "customer", "provider", "admin"];

function formatDate(ts: AdminUser["createdAt"]): string {
  if (!ts?.toDate) return "—";
  return ts.toDate().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [working, setWorking] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "users"),
      (snap) => {
        const rows: AdminUser[] = [];
        snap.forEach((d) =>
          rows.push({ id: d.id, ...(d.data() as Record<string, unknown>) } as AdminUser)
        );
        rows.sort((a, b) => (b.createdAt?.toDate?.().getTime() ?? 0) - (a.createdAt?.toDate?.().getTime() ?? 0));
        setUsers(rows);
      },
      () => setUsers([])
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    if (!users) return [];
    let rows = users;
    if (roleFilter !== "all") rows = rows.filter((u) => u.role === roleFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (u) =>
          u.fullName?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q)
      );
    }
    return rows;
  }, [users, search, roleFilter]);

  async function toggleStatus(u: AdminUser) {
    const suspending = u.status !== "suspended";
    if (
      suspending &&
      !window.confirm(`Suspend ${u.fullName}? They will be flagged in the system.`)
    )
      return;
    setWorking(u.id);
    try {
      await updateDoc(doc(db, "users", u.id), {
        status: suspending ? "suspended" : "active",
      });
    } catch {
      alert("Could not update the user. Please try again.");
    } finally {
      setWorking(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users</h1>
      <p className="mt-1 text-sm text-slate-500">
        Manage customers, providers and admins.
      </p>

      {/* Controls */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          aria-label="Search users"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r === "all" ? "All roles" : r}
            </option>
          ))}
        </select>
      </div>

      {/* Loading */}
      {users === null && (
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      )}

      {/* User list */}
      {users !== null && filtered.length > 0 && (
        <div className="mt-6 space-y-3">
          {filtered.map((u) => {
            const isSuspended = u.status === "suspended";
            const isMe = u.id === me?.uid;
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {u.fullName} {isMe && <span className="text-xs text-slate-400">(you)</span>}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        u.role === "admin"
                          ? "bg-purple-50 text-purple-700"
                          : u.role === "provider"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {u.role}
                    </span>
                    {isSuspended && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                        Suspended
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {u.email} · {u.location ?? "—"} · joined {formatDate(u.createdAt)}
                  </p>
                </div>

                {/* Admins can't be suspended from this UI */}
                {u.role !== "admin" && (
                  <button
                    type="button"
                    onClick={() => toggleStatus(u)}
                    disabled={working === u.id}
                    className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSuspended
                        ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        : "border-red-200 text-red-600 hover:bg-red-50"
                    }`}
                  >
                    {isSuspended ? "↺ Activate" : "⏸ Suspend"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty */}
      {users !== null && filtered.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          No users match your search.
        </div>
      )}
    </div>
  );
}