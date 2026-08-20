"use client";

import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import ServiceFormModal, {
  type ServiceFormValues,
} from "@/components/provider/ServiceFormModal";

type ProviderService = {
  id: string;
  name: string;
  category: string;
  description: string;
  priceMin: number;
  priceMax: number;
  locationType: string;
  keywords: string[];
  isActive: boolean;
};

const locationLabels: Record<string, string> = {
  provider: "At my place",
  customer: "At customer's place",
  online: "Online",
};

export default function ProviderServicesPage() {
  const { user } = useAuth();
  const [services, setServices] = useState<ProviderService[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ServiceFormValues | undefined>();

  // Live list of ONLY this provider's services
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "services"),
      where("providerId", "==", user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ProviderService[] = [];
        snap.forEach((d) =>
          rows.push({
            id: d.id,
            ...(d.data() as Record<string, unknown>),
          } as ProviderService)
        );
        rows.sort((a, b) => a.name.localeCompare(b.name));
        setServices(rows);
      },
      () => setServices([])
    );
    return () => unsub();
  }, [user]);

  function openAdd() {
    setEditing(undefined);
    setShowForm(true);
  }

  function openEdit(s: ProviderService) {
    setEditing({
      id: s.id,
      name: s.name,
      category: s.category,
      description: s.description,
      priceMin: String(s.priceMin),
      priceMax: String(s.priceMax),
      locationType: s.locationType,
      keywordsText: (s.keywords ?? []).join(", "),
    });
    setShowForm(true);
  }

  async function toggleActive(s: ProviderService) {
    try {
      await updateDoc(doc(db, "services", s.id), { isActive: !s.isActive });
    } catch {
      alert("Could not update the service. Please try again.");
    }
  }

  async function handleDelete(s: ProviderService) {
    if (!window.confirm(`Delete "${s.name}"? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, "services", s.id));
    } catch {
      alert("Could not delete the service. Please try again.");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Services
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage the services you offer.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
        >
          + Add Service
        </button>
      </div>

      {/* Loading skeletons */}
      {services === null && (
        <div className="mt-6 space-y-4">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-5 w-40 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-3/4 rounded bg-slate-100" />
              <div className="mt-4 h-8 w-48 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Service list */}
      {services !== null && services.length > 0 && (
        <div className="mt-6 space-y-4">
          {services.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {s.name}
                    </h3>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {s.category}
                    </span>
                    {s.isActive ? (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                        Inactive
                      </span>
                    )}
                  </div>

                  {s.description && (
                    <p className="mt-1.5 text-sm text-slate-500">{s.description}</p>
                  )}

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span>
                      💰 ${s.priceMin} – ${s.priceMax}
                    </span>
                    <span>📍 {locationLabels[s.locationType] ?? s.locationType}</span>
                  </div>

                  {(s.keywords ?? []).length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {s.keywords.map((k) => (
                        <span
                          key={k}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                        >
                          🔑 {k}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(s)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    {s.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {services !== null && services.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="text-4xl">🛠️</p>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            No services yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Add your first service so customers can find and book you on
            SmartServe.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            + Add Your First Service
          </button>
        </div>
      )}

      {/* Add / Edit modal */}
      {showForm && (
        <ServiceFormModal
          initial={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}