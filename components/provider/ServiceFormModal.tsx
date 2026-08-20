"use client";

import { useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

const CATEGORIES = [
  "Technology",
  "Home Services",
  "Design & Creative",
  "Education",
  "Beauty",
  "Automotive",
  "Events",
  "Business Services",
];

const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export type ServiceFormValues = {
  id?: string;
  name: string;
  category: string;
  description: string;
  priceMin: string;
  priceMax: string;
  locationType: string;
  keywordsText: string;
};

export default function ServiceFormModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: ServiceFormValues;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const isEdit = Boolean(initial?.id);

  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? CATEGORIES[0]);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [priceMin, setPriceMin] = useState(initial?.priceMin ?? "");
  const [priceMax, setPriceMax] = useState(initial?.priceMax ?? "");
  const [locationType, setLocationType] = useState(
    initial?.locationType ?? "provider"
  );
  const [keywordsText, setKeywordsText] = useState(initial?.keywordsText ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    // ---- Validation ----
    if (!name.trim()) {
      setError("Please enter a service name.");
      return;
    }
    const min = Number(priceMin);
    const max = Number(priceMax);
    if (priceMin === "" || isNaN(min) || min < 0) {
      setError("Please enter a valid minimum price.");
      return;
    }
    if (priceMax === "" || isNaN(max) || max < 0) {
      setError("Please enter a valid maximum price.");
      return;
    }
    if (max < min) {
      setError("Maximum price can't be lower than the minimum price.");
      return;
    }

    // Keywords: "laptop slow, computer problem" → ["laptop slow", "computer problem"]
    const keywords = keywordsText
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    setSaving(true);
    try {
      if (isEdit && initial?.id) {
        // ---- UPDATE existing service ----
        await updateDoc(doc(db, "services", initial.id), {
          name: name.trim(),
          category,
          description: description.trim(),
          priceMin: min,
          priceMax: max,
          locationType,
          keywords,
          updatedAt: serverTimestamp(),
        });
      } else {
        // ---- CREATE new service ----
        await addDoc(collection(db, "services"), {
          providerId: user?.uid,
          name: name.trim(),
          category,
          description: description.trim(),
          priceMin: min,
          priceMax: max,
          locationType,
          keywords,
          isActive: true,
          createdAt: serverTimestamp(),
        });
      }
      onSaved();
    } catch {
      setError("Could not save the service. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? "Edit service" : "Add a new service"}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            {isEdit ? "Edit service" : "Add a new service"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="svc-name" className={labelClass}>
              Service name
            </label>
            <input
              id="svc-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Phone Screen Repair"
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="svc-category" className={labelClass}>
                Category
              </label>
              <select
                id="svc-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="svc-location" className={labelClass}>
                Service location
              </label>
              <select
                id="svc-location"
                value={locationType}
                onChange={(e) => setLocationType(e.target.value)}
                className={inputClass}
              >
                <option value="provider">At my place</option>
                <option value="customer">At customer&apos;s place</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="svc-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="svc-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What exactly do you offer? What's included?"
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="svc-min" className={labelClass}>
                Minimum price ($)
              </label>
              <input
                id="svc-min"
                type="number"
                min="0"
                step="0.5"
                value={priceMin}
                onChange={(e) => setPriceMin(e.target.value)}
                placeholder="5"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="svc-max" className={labelClass}>
                Maximum price ($)
              </label>
              <input
                id="svc-max"
                type="number"
                min="0"
                step="0.5"
                value={priceMax}
                onChange={(e) => setPriceMax(e.target.value)}
                placeholder="20"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="svc-keywords" className={labelClass}>
              SmartMatch keywords
            </label>
            <input
              id="svc-keywords"
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="phone screen broken, phone repair, cracked screen"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-slate-400">
              Separate with commas. When customers describe their problem,
              SmartMatch uses these keywords to recommend your service. ✨
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Service"}
          </button>
        </form>
      </div>
    </div>
  );
}